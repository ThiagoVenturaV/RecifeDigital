import type { VercelRequest, VercelResponse } from '../types';
import { getDb } from '../db';
import { getUserFromRequest } from './jwt';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'GET') return res.status(405).json({ error: 'Método não permitido.' });
  const session = getUserFromRequest(req);
  if (!session) return res.status(401).json({ success: false, error: 'Sessão inválida ou expirada.' });

  try {
    const sql = getDb();
    if (!sql) return res.status(503).json({ error: 'Serviço temporariamente indisponível.' });
    const users = await sql`SELECT id, name, email FROM users WHERE id = ${session.userId} LIMIT 1`;
    if (users.length === 0) return res.status(401).json({ success: false, error: 'Sessão inválida ou expirada.' });
    return res.status(200).json({ success: true, user: users[0] });
  } catch (error) {
    console.error('Session lookup failed', { type: error instanceof Error ? error.name : 'Error' });
    return res.status(500).json({ success: false, error: 'Erro interno.' });
  }
}
