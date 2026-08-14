import type { VercelRequest, VercelResponse } from '../types';
import bcrypt from 'bcryptjs';
import { getDb } from '../db';
import { setAuthCookie, signToken } from './jwt';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Método não permitido.' });

  const email = typeof req.body?.email === 'string' ? req.body.email.toLowerCase().trim() : '';
  const password = typeof req.body?.password === 'string' ? req.body.password : '';
  if (email.length < 3 || email.length > 254 || password.length < 8 || password.length > 128) {
    return res.status(400).json({ error: 'Credenciais inválidas.' });
  }

  try {
    const sql = getDb();
    if (!sql) return res.status(503).json({ error: 'Serviço temporariamente indisponível.' });
    const users = await sql`SELECT id, name, email, password_hash FROM users WHERE email = ${email} LIMIT 1`;
    const user = users[0];
    if (!user || !(await bcrypt.compare(password, String(user.password_hash)))) {
      return res.status(401).json({ error: 'Credenciais inválidas.' });
    }

    const token = signToken({ userId: String(user.id), email: String(user.email), name: String(user.name) });
    setAuthCookie(res, token);
    return res.status(200).json({
      success: true,
      message: 'Login realizado com sucesso!',
      user: { id: user.id, name: user.name, email: user.email },
    });
  } catch (error) {
    console.error('Login failed', { type: error instanceof Error ? error.name : 'Error' });
    return res.status(500).json({ error: 'Erro interno ao fazer login.' });
  }
}
