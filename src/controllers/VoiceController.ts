import { Request, Response } from 'express';

import { ElevenLabsService } from '../services/ElevenLabsService';

export class VoiceController {
  private elevenLabsService = new ElevenLabsService();

  async getVoices(req: Request, res: Response): Promise<void> {
    try {
      // In production, you might want to cache this
      const voices = await this.elevenLabsService.getVoices();
      res.json(voices);
    } catch (error) {
      console.error('Get voices error:', error);
      res.status(500).json({ error: 'Failed to fetch voices' });
    }
  }
}