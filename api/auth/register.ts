import { randomUUID } from 'node:crypto';
import type { VercelRequest, VercelResponse } from '../types';
import bcrypt from 'bcryptjs';
import { getDb } from '../db';
import { setAuthCookie, signToken } from './jwt';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Método não permitido.' });

  const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
  const email = typeof req.body?.email === 'string' ? req.body.email.toLowerCase().trim() : '';
  const password = typeof req.body?.password === 'string' ? req.body.password : '';
  if (
    name.length < 2 || name.length > 120 ||
    email.length > 254 || !EMAIL_PATTERN.test(email) ||
    password.length < 8 || password.length > 128
  ) {
    return res.status(400).json({ error: 'Dados de cadastro inválidos.' });
  }

  try {
    const sql = getDb();
    if (!sql) return res.status(503).json({ error: 'Serviço temporariamente indisponível.' });
    const existing = await sql`SELECT id FROM users WHERE email = ${email} LIMIT 1`;
    if (existing.length > 0) return res.status(409).json({ error: 'Não foi possível criar a conta.' });

    const userId = `usr-${randomUUID()}`;
    const passwordHash = await bcrypt.hash(password, 12);
    await sql`INSERT INTO users (id, name, email, password_hash) VALUES (${userId}, ${name}, ${email}, ${passwordHash})`;

    setAuthCookie(res, signToken({ userId, email, name }));
    return res.status(201).json({
      success: true,
      message: 'Cadastro realizado com sucesso!',
      user: { id: userId, name, email },
    });
  } catch (error) {
    console.error('Registration failed', { type: error instanceof Error ? error.name : 'Error' });
    return res.status(500).json({ error: 'Erro interno ao cadastrar.' });
  }
}
