import type { VercelRequest, VercelResponse } from '../types';
import { clearAuthCookie } from './jwt';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Método não permitido.' });
  clearAuthCookie(res);
  return res.status(200).json({ success: true, message: 'Logout realizado com sucesso.' });
}
