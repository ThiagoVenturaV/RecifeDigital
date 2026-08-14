import type { VercelRequest, VercelResponse } from './types';
import { getDb } from './db';
import { getUserFromRequest } from './auth/jwt';

function boundedId(value: unknown): value is string {
  return typeof value === 'string' && value.length > 0 && value.length <= 100;
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'GET' && req.method !== 'POST') {
    return res.status(405).json({ error: 'Método não permitido.' });
  }
  const user = getUserFromRequest(req);
  if (!user) return res.status(401).json({ error: 'Autenticação obrigatória.' });
  const sql = getDb();
  if (!sql) return res.status(503).json({ error: 'Serviço temporariamente indisponível.' });

  try {
    if (req.method === 'GET') {
      const progress = await sql`SELECT * FROM user_progress WHERE user_id = ${user.userId}`;
      return res.status(200).json({ success: true, progress });
    }

    const { courseId, lessonId } = req.body || {};
    const progressPercent = req.body?.progressPercent;
    if (
      !boundedId(courseId) ||
      (lessonId !== undefined && !boundedId(lessonId)) ||
      typeof progressPercent !== 'number' ||
      !Number.isInteger(progressPercent) || progressPercent < 0 || progressPercent > 100
    ) {
      return res.status(400).json({ error: 'Progresso inválido.' });
    }

    const existing = await sql`
      SELECT completed_lessons FROM user_progress WHERE user_id = ${user.userId} AND course_id = ${courseId}
    `;
    const stored = existing[0]?.completed_lessons;
    const completed = Array.isArray(stored) ? stored.filter(boundedId).slice(0, 500) : [];
    if (lessonId && !completed.includes(lessonId)) completed.push(lessonId);

    await sql`
      INSERT INTO user_progress (id, user_id, course_id, progress_percent, completed_lessons, is_enrolled, updated_at)
      VALUES (${`${user.userId}_${courseId}`}, ${user.userId}, ${courseId}, ${progressPercent}, ${JSON.stringify(completed)}, true, CURRENT_TIMESTAMP)
      ON CONFLICT (user_id, course_id) DO UPDATE
      SET progress_percent = EXCLUDED.progress_percent,
          completed_lessons = EXCLUDED.completed_lessons,
          updated_at = CURRENT_TIMESTAMP
    `;
    return res.status(200).json({ success: true, message: 'Progresso atualizado!' });
  } catch (error) {
    console.error('Progress request failed', { type: error instanceof Error ? error.name : 'Error' });
    return res.status(500).json({ error: 'Erro ao salvar progresso.' });
  }
}
