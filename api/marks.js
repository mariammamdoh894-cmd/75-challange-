const url = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
const token = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;

async function redis(command) {
  const r = await fetch(url, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
    body: JSON.stringify(command),
  });
  if (!r.ok) throw new Error('database error');
  return (await r.json()).result;
}

module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  try {
    if (req.method === 'POST') {
      const { key, on } = req.body || {};
      if (!/^[01]_([1-9]|[1-6]\d|7[0-5])_[0-4]$/.test(key)) return res.status(400).json({ error: 'bad key' });
      await redis(['HSET', '75hard', key, on ? '1' : '0']);
      return res.json({ ok: true });
    }
    const flat = (await redis(['HGETALL', '75hard'])) || [];
    const out = {};
    for (let i = 0; i < flat.length; i += 2) out[flat[i]] = flat[i + 1];
    res.json(out);
  } catch (e) {
    res.status(500).json({ error: 'database not available' });
  }
};
