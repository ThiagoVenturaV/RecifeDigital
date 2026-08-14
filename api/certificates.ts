import type { VercelRequest, VercelResponse } from './types';
import { getDb } from './db';
import { getUserFromRequest } from './auth/jwt';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  const user = getUserFromRequest(req);
  if (!user) return res.status(401).json({ error: 'Autenticação obrigatória.' });
  if (req.method === 'POST') {
    return res.status(501).json({
      error: 'Emissão indisponível até que a avaliação seja validada no servidor.',
    });
  }
  if (req.method !== 'GET') return res.status(405).json({ error: 'Método não permitido.' });

  try {
    const sql = getDb();
    if (!sql) return res.status(503).json({ error: 'Serviço temporariamente indisponível.' });
    const certificates = await sql`
      SELECT * FROM certificates WHERE user_id = ${user.userId} ORDER BY created_at DESC
    `;
    return res.status(200).json({ success: true, certificates });
  } catch (error) {
    console.error('Certificate lookup failed', { type: error instanceof Error ? error.name : 'Error' });
    return res.status(500).json({ error: 'Erro ao processar certificados.' });
  }
}
