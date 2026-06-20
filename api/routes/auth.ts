import { Router, Request, Response } from 'express';
import db from '../db';
import type { User, LoginRequest, LoginResponse } from '../../shared/types';

const router = Router();

router.post('/login', (req: Request, res: Response) => {
  const { username, password }: LoginRequest = req.body;

  const user = db
    .prepare(
      `SELECT id, username, role, name, created_at FROM users 
       WHERE username = ? AND password_hash = ?`
    )
    .get(username, password) as (User & { created_at: string }) | undefined;

  if (!user) {
    return res.status(401).json({ error: '用户名或密码错误' });
  }

  const token = `mock-token-${user.id}-${Date.now()}`;

  const response: LoginResponse = {
    user: {
      id: user.id,
      username: user.username,
      role: user.role,
      name: user.name,
      createdAt: user.created_at,
    },
    token,
  };

  res.json(response);
});

export default router;
