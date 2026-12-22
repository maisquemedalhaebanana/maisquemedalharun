// Mais Que Medalha Run — API do ranking (Vercel Serverless Function)
// Banco: Upstash Redis (gratuito, via Marketplace da Vercel).
// Variáveis de ambiente esperadas (criadas automaticamente ao conectar o Upstash):
//   KV_REST_API_URL / KV_REST_API_TOKEN
//   ou UPSTASH_REDIS_REST_URL / UPSTASH_REDIS_REST_TOKEN
//
// GET  /api/scores?level=1        -> { level, top: [{name, score, date}] }  (Top 5)
// POST /api/scores {level,name,score,email?,phone?,instagram?}
//                                  -> grava e devolve o Top 5 atualizado

const REDIS_URL = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
const REDIS_TOKEN = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;

async function redis(command) {
  const res = await fetch(REDIS_URL, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${REDIS_TOKEN}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(command),
  });
  if (!res.ok) throw new Error(`Redis ${res.status}`);
  const data = await res.json();
  return data.result;
}

function cleanName(value) {
  return String(value || '').replace(/\s+/g, ' ').trim().slice(0, 40);
}

async function top5(level) {
  // Sorted set por cenário: membro = JSON {name, date, id}; score = pontos.
  const raw = await redis(['ZREVRANGE', `scores:level:${level}`, '0', '4', 'WITHSCORES']);
  const top = [];
  for (let i = 0; i < raw.length; i += 2) {
    try {
      const member = JSON.parse(raw[i]);
      top.push({ name: member.name, score: Number(raw[i + 1]), date: member.date });
    } catch {
      top.push({ name: String(raw[i]), score: Number(raw[i + 1]) });
    }
  }
  return top;
}

export default async function handler(req, res) {
  if (!REDIS_URL || !REDIS_TOKEN) {
    return res.status(503).json({ error: 'Ranking ainda não conectado ao banco.' });
  }

  try {
    if (req.method === 'GET') {
      const level = Number(req.query.level);
      if (!Number.isInteger(level) || level < 1 || level > 8) {
        return res.status(400).json({ error: 'Cenário inválido.' });
      }
      return res.status(200).json({ level, top: await top5(level) });
    }

    if (req.method === 'POST') {
      const body = typeof req.body === 'string' ? JSON.parse(req.body) : (req.body || {});
      const level = Number(body.level);
      const score = Number(body.score);
      const name = cleanName(body.name);

      if (!Number.isInteger(level) || level < 1 || level > 8) {
        return res.status(400).json({ error: 'Cenário inválido.' });
      }
      if (!name) return res.status(400).json({ error: 'Nome é obrigatório.' });
      // Teto de sanidade contra pontuação inventada (ajustar se o jogo mudar).
      if (!Number.isFinite(score) || score < 0 || score > 100000) {
        return res.status(400).json({ error: 'Pontuação inválida.' });
      }

      const now = new Date().toISOString();
      const member = JSON.stringify({
        name,
        date: now,
        id: Math.random().toString(36).slice(2, 10),
      });
      await redis(['ZADD', `scores:level:${level}`, String(Math.round(score)), member]);

      // Log completo (inclui contato, se informado) para exportação posterior.
      const logEntry = JSON.stringify({
        level,
        name,
        score: Math.round(score),
        email: cleanName(body.email).slice(0, 80) || null,
        phone: cleanName(body.phone).slice(0, 30) || null,
        instagram: cleanName(body.instagram).slice(0, 40) || null,
        date: now,
      });
      await redis(['RPUSH', 'scores:log', logEntry]);

      return res.status(200).json({ level, top: await top5(level) });
    }

    return res.status(405).json({ error: 'Método não permitido.' });
  } catch (err) {
    return res.status(500).json({ error: 'Erro ao acessar o ranking.' });
  }
}
