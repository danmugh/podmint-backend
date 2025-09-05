import { Response } from 'express';

import { AuthRequest } from '../middleware/auth';
import { db } from '../config/database';

export class ProjectController {
  async getUserProjects(req: AuthRequest, res: Response): Promise<void> {
    try {
      const userId = req.user!.id;
      const limit = Math.min(parseInt(req.query.limit as string) || 20, 50);
      const offset = parseInt(req.query.offset as string) || 0;

      const result = await db.query(`
        SELECT 
          id, name, description, script_content, voice_settings,
          status, audio_url, audio_metadata, created_at, updated_at
        FROM projects 
        WHERE user_id = $1 
        ORDER BY updated_at DESC 
        LIMIT $2 OFFSET $3
      `, [userId, limit, offset]);

      res.json({
        projects: result.rows,
        pagination: {
          limit,
          offset,
          total: result.rows.length,
        },
      });
    } catch (error) {
      console.error('Get projects error:', error);
      res.status(500).json({ error: 'Failed to fetch projects' });
    }
  }

  async getProject(req: AuthRequest, res: Response): Promise<void> {
    try {
      const { projectId } = req.params;
      const userId = req.user!.id;

      const result = await db.query(`
        SELECT * FROM projects 
        WHERE id = $1 AND user_id = $2
      `, [projectId, userId]);

      if (result.rows.length === 0) {
        res.status(404).json({ error: 'Project not found' });
        return;
      }

      res.json(result.rows[0]);
    } catch (error) {
      console.error('Get project error:', error);
      res.status(500).json({ error: 'Failed to fetch project' });
    }
  }

  async deleteProject(req: AuthRequest, res: Response): Promise<void> {
    try {
      const { projectId } = req.params;
      const userId = req.user!.id;

      const result = await db.query(`
        DELETE FROM projects 
        WHERE id = $1 AND user_id = $2
        RETURNING audio_url
      `, [projectId, userId]);

      if (result.rows.length === 0) {
        res.status(404).json({ error: 'Project not found' });
        return;
      }

      // TODO: Delete audio file from storage if needed

      res.json({ message: 'Project deleted successfully' });
    } catch (error) {
      console.error('Delete project error:', error);
      res.status(500).json({ error: 'Failed to delete project' });
    }
  }
}