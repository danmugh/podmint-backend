import { Request, Response } from 'express';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { z } from 'zod';
import { db } from '../config/database';

const RegisterSchema = z.object({
  name: z.string().min(2).max(50),
  email: z.string().email(),
  password: z.string().min(6).max(100),
});

const LoginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

export class AuthController {
  async register(req: Request, res: Response): Promise<void> {
    try {
      const { name, email, password } = RegisterSchema.parse(req.body);

      // Check if user exists
      const existingUser = await db.query(
        'SELECT id FROM users WHERE email = $1',
        [email.toLowerCase()]
      );

      if (existingUser.rows.length > 0) {
        res.status(409).json({ error: 'User already exists' });
        return;
      }

      // Hash password
      const passwordHash = await bcrypt.hash(password, 12);

      // Create user with free plan limits
      const result = await db.query(`
        INSERT INTO users (name, email, password_hash, plan, usage)
        VALUES ($1, $2, $3, $4, $5)
        RETURNING id, name, email, plan, created_at
      `, [
        name,
        email.toLowerCase(),
        passwordHash,
        'free',
        JSON.stringify({
          current_month: {
            podcasts_generated: 0,
            characters_used: 0,
            total_duration_seconds: 0
          },
          limits: {
            monthly_podcasts: 5,
            max_characters_per_generation: 5000,
            max_duration_per_podcast: 300 // 5 minutes
          }
        })
      ]);

      const user = result.rows[0];

      // Generate JWT
      const token = jwt.sign(
        { userId: user.id },
        process.env.JWT_SECRET!,
        { expiresIn: '7d' }
      );

      res.status(201).json({
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          plan: user.plan,
        },
        token,
      });
    } catch (error) {
      console.error('Register error:', error);
      if (error instanceof z.ZodError) {
        res.status(400).json({ error: 'Invalid input', details: error.errors });
        return;
      }
      res.status(500).json({ error: 'Registration failed' });
    }
  }

  async login(req: Request, res: Response): Promise<void> {
    try {
      const { email, password } = LoginSchema.parse(req.body);

      // Find user
      const result = await db.query(
        'SELECT id, name, email, password_hash, plan FROM users WHERE email = $1',
        [email.toLowerCase()]
      );

      if (result.rows.length === 0) {
        res.status(401).json({ error: 'Invalid credentials' });
        return;
      }

      const user = result.rows[0];

      // Verify password
      const isValidPassword = await bcrypt.compare(password, user.password_hash);
      if (!isValidPassword) {
        res.status(401).json({ error: 'Invalid credentials' });
        return;
      }

      // Generate JWT
      const token = jwt.sign(
        { userId: user.id },
        process.env.JWT_SECRET!,
        { expiresIn: '7d' }
      );

      res.json({
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          plan: user.plan,
        },
        token,
      });
    } catch (error) {
      console.error('Login error:', error);
      if (error instanceof z.ZodError) {
        res.status(400).json({ error: 'Invalid input', details: error.errors });
        return;
      }
      res.status(500).json({ error: 'Login failed' });
    }
  }
}