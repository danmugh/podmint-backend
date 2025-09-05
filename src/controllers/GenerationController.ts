import { Response } from 'express';
import { z } from 'zod';

import { AuthRequest } from '../middleware/auth';
import { ElevenLabsService } from '../services/ElevenLabsService';
import { StorageService } from '../services/StorageService';
import { db } from '../config/database';

const GenerationSchema = z.object({
  text: z.string().min(1).max(10000),
  voice_id: z.string(),
  voice_settings: z.object({
    stability: z.number().min(0).max(1).default(0.5),
    similarity_boost: z.number().min(0).max(1).default(0.5),
    style: z.number().min(0).max(1).default(0.0),
    use_speaker_boost: z.boolean().default(true),
  }),
  project_name: z.string().min(1).max(100).optional(),
});

export class GenerationController {
  private elevenLabsService = new ElevenLabsService();
  private storageService = new StorageService();

  async generateSpeech(req: AuthRequest, res: Response): Promise<void> {
    try {
      const validatedData = GenerationSchema.parse(req.body);
      const userId = req.user!.id;

      // Check user usage limits
      const userResult = await db.query(
        'SELECT usage, plan FROM users WHERE id = $1',
        [userId]
      );
      
      const user = userResult.rows[0];
      const usage = user.usage;
      const limits = usage.limits;

      // Check monthly podcast limit
      if (limits.monthly_podcasts && usage.current_month.podcasts_generated >= limits.monthly_podcasts) {
        res.status(429).json({
          error: 'Monthly podcast generation limit reached',
          current: usage.current_month.podcasts_generated,
          limit: limits.monthly_podcasts,
        });
        return;
      }

      // Check character limit per generation
      if (validatedData.text.length > limits.max_characters_per_generation) {
        res.status(413).json({
          error: 'Text too long for your plan',
          current: validatedData.text.length,
          limit: limits.max_characters_per_generation,
        });
        return;
      }

      // Create project record
      const projectResult = await db.query(`
        INSERT INTO projects (user_id, name, script_content, voice_settings, status)
        VALUES ($1, $2, $3, $4, $5)
        RETURNING id
      `, [
        userId,
        validatedData.project_name || `Podcast ${new Date().toLocaleDateString()}`,
        validatedData.text,
        JSON.stringify(validatedData.voice_settings),
        'generating'
      ]);

      const projectId = projectResult.rows[0].id;

      try {
        // Generate speech with ElevenLabs
        console.log(`🎙️ Starting generation for user ${userId}, project ${projectId}`);
        
        const { audioBuffer } = await this.elevenLabsService.generateSpeech(
          validatedData.text,
          validatedData.voice_id,
          validatedData.voice_settings
        );

        // Upload to storage
        const { url: audioUrl } = await this.storageService.uploadAudio(
          audioBuffer,
          userId,
          projectId
        );

        // Calculate metadata
        const audioMetadata = {
          duration_seconds: Math.ceil(validatedData.text.length / 2.5), // Rough estimate
          file_size_bytes: audioBuffer.length,
          format: 'mp3',
        };

        // Update project with success
        await db.query(`
          UPDATE projects 
          SET status = $1, audio_url = $2, audio_metadata = $3, updated_at = NOW()
          WHERE id = $4
        `, ['completed', audioUrl, JSON.stringify(audioMetadata), projectId]);

        // Update user usage
        await db.query(`
          UPDATE users 
          SET usage = jsonb_set(
            jsonb_set(
              jsonb_set(
                usage,
                '{current_month,podcasts_generated}',
                to_jsonb((usage->'current_month'->>'podcasts_generated')::int + 1)
              ),
              '{current_month,characters_used}',
              to_jsonb((usage->'current_month'->>'characters_used')::int + $2)
            ),
            '{current_month,total_duration_seconds}',
            to_jsonb((usage->'current_month'->>'total_duration_seconds')::int + $3)
          ),
          updated_at = NOW()
          WHERE id = $1
        `, [userId, validatedData.text.length, audioMetadata.duration_seconds]);

        console.log(`✅ Generation completed for project ${projectId}`);

        // Return the audio file directly
        res.setHeader('Content-Type', 'audio/mpeg');
        res.setHeader('Content-Disposition', `attachment; filename="podcast_${projectId}.mp3"`);
        res.setHeader('X-Project-ID', projectId);
        res.setHeader('X-Audio-URL', audioUrl);
        res.send(audioBuffer);

      } catch (generationError) {
        // Update project with failure
        await db.query(`
          UPDATE projects 
          SET status = $1, updated_at = NOW()
          WHERE id = $2
        `, ['failed', projectId]);

        throw generationError;
      }

    } catch (error) {
      console.error('Generation error:', error);
      
      if (error instanceof z.ZodError) {
        res.status(400).json({ error: 'Invalid request', details: error.errors });
        return;
      }

      if (error instanceof Error) {
        if (error.message.includes('rate limit')) {
          res.status(429).json({ error: 'Rate limit exceeded. Please try again later.' });
          return;
        }
        if (error.message.includes('API key')) {
          res.status(502).json({ error: 'Voice generation service unavailable' });
          return;
        }
      }

      res.status(500).json({ error: 'Generation failed. Please try again.' });
    }
  }

  async generateVoicePreview(req: AuthRequest, res: Response): Promise<void> {
    try {
      const { voice_id } = req.body;
      
      if (!voice_id) {
        res.status(400).json({ error: 'voice_id is required' });
        return;
      }

      const sampleText = "Hello! This is a preview of my voice. I can help you create amazing podcasts.";
      const defaultSettings = {
        stability: 0.5,
        similarity_boost: 0.5,
        style: 0.0,
        use_speaker_boost: true,
      };

      const { audioBuffer } = await this.elevenLabsService.generateSpeech(
        sampleText,
        voice_id,
        defaultSettings
      );

      res.setHeader('Content-Type', 'audio/mpeg');
      res.send(audioBuffer);

    } catch (error) {
      console.error('Voice preview error:', error);
      res.status(500).json({ error: 'Failed to generate voice preview' });
    }
  }
}