import { Response } from 'express';
import { AuthRequest } from '../middleware/auth';
import { db } from '../config/database';

export class UserController {
  async getProfile(req: AuthRequest, res: Response): Promise<void> {
    try {
      const userId = req.user!.id;

      const result = await db.query(`
        SELECT id, name, email, plan, usage, created_at 
        FROM users 
        WHERE id = $1
      `, [userId]);

      if (result.rows.length === 0) {
        res.status(404).json({ error: 'User not found' });
        return;
      }

      res.json(result.rows[0]);
    } catch (error) {
      console.error('Get profile error:', error);
      res.status(500).json({ error: 'Failed to fetch profile' });
    }
  }

  async getUsage(req: AuthRequest, res: Response): Promise<void> {
    try {
      const userId = req.user!.id;

      const result = await db.query(`
        SELECT usage FROM users WHERE id = $1
      `, [userId]);

      if (result.rows.length === 0) {
        res.status(404).json({ error: 'User not found' });
        return;
      }

      res.json(result.rows[0].usage);
    } catch (error) {
      console.error('Get usage error:', error);
      res.status(500).json({ error: 'Failed to fetch usage data' });
    }
  }
}