import axios, { AxiosResponse } from 'axios';

import { Voice } from '../types';

export class ElevenLabsService {
  private baseURL = 'https://api.elevenlabs.io/v1';
  private apiKey: string;

  constructor() {
    this.apiKey = process.env.ELEVENLABS_API_KEY!;
    if (!this.apiKey) {
      throw new Error('ELEVENLABS_API_KEY is required');
    }
  }

  async generateSpeech(
    text: string,
    voiceId: string,
    voiceSettings: {
      stability: number;
      similarity_boost: number;
      style: number;
      use_speaker_boost: boolean;
    }
  ): Promise<{ audioBuffer: Buffer; requestId: string }> {
    try {
      console.log(`🎙️ Generating speech with voice ${voiceId}, ${text.length} characters`);

      const response: AxiosResponse<Buffer> = await axios.post(
        `${this.baseURL}/text-to-speech/${voiceId}`,
        {
          text,
          model_id: 'eleven_monolingual_v1',
          voice_settings: {
            stability: voiceSettings.stability,
            similarity_boost: voiceSettings.similarity_boost,
            style: voiceSettings.style,
            use_speaker_boost: voiceSettings.use_speaker_boost,
          },
        },
        {
          headers: {
            'Accept': 'audio/mpeg',
            'Content-Type': 'application/json',
            'xi-api-key': this.apiKey,
          },
          responseType: 'arraybuffer',
          timeout: 60000, // 60 second timeout
        }
      );

      return {
        audioBuffer: Buffer.from(response.data),
        requestId: response.headers['request-id'] || 'unknown',
      };
    } catch (error) {
      console.error('ElevenLabs generation error:', error);
      if (axios.isAxiosError(error)) {
        const status = error.response?.status;
        const message = error.response?.data || error.message;
        
        if (status === 401) {
          throw new Error('Invalid ElevenLabs API key');
        } else if (status === 429) {
          throw new Error('ElevenLabs rate limit exceeded');
        } else if (status === 422) {
          throw new Error('Invalid voice settings or text content');
        } else {
          throw new Error(`ElevenLabs API error: ${status} - ${message}`);
        }
      }
      throw new Error('Failed to generate speech');
    }
  }

  async getVoices(): Promise<Voice[]> {
    try {
      const response = await axios.get(`${this.baseURL}/voices`, {
        headers: {
          'xi-api-key': this.apiKey,
        },
        timeout: 10000,
      });

      return response.data.voices.map((voice: any) => ({
        id: voice.voice_id,
        name: voice.name,
        gender: voice.labels?.gender || 'Male',
        accent: voice.labels?.accent || 'American',
        description: voice.labels?.description || '',
        category: voice.category || 'Generated',
        preview_url: voice.preview_url,
        elevenlabs_voice_id: voice.voice_id,
        is_active: true,
        fine_tuning_available: voice.fine_tuning?.is_allowed || false,
      }));
    } catch (error) {
      console.error('Failed to fetch voices:', error);
      throw new Error('Unable to fetch available voices');
    }
  }
}