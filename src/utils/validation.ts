import { Request, Response, NextFunction } from 'express';
import { z } from 'zod';

export const validateRequest = (schema: z.ZodSchema) => {
  return (req: Request, res: Response, next: NextFunction) => {
    try {
      schema.parse({
        body: req.body,
        query: req.query,
        params: req.params,
      });
      next();
    } catch (error) {
      if (error instanceof z.ZodError) {
        res.status(400).json({
          error: 'Validation failed',
          details: error.errors.map(err => ({
            field: err.path.join('.'),
            message: err.message,
          })),
        });
        return;
      }
      next(error);
    }
  };
};

// Common validation schemas
export const schemas = {
  generateSpeech: z.object({
    body: z.object({
      text: z.string().min(1).max(10000),
      voice_id: z.string().min(1),
      voice_settings: z.object({
        stability: z.number().min(0).max(1),
        similarity_boost: z.number().min(0).max(1),
        style: z.number().min(0).max(1),
        use_speaker_boost: z.boolean(),
      }),
      project_name: z.string().min(1).max(100).optional(),
    }),
  }),
  
  voicePreview: z.object({
    body: z.object({
      voice_id: z.string().min(1),
      sample_text: z.string().max(200).optional(),
    }),
  }),
  
  getProjects: z.object({
    query: z.object({
      limit: z.string().regex(/^\d+$/).optional(),
      offset: z.string().regex(/^\d+$/).optional(),
    }),
  }),
};