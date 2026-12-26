const { createClient } = require('redis');
let ready;

function db() {
  if (!ready) {
    const client = createClient({ url: process.env.REDIS_URL || process.env.STORAGE_REDIS_URL, socket: { connectTimeout: 5000, reconnectStrategy: false } });
    client.on('error', () => { ready = null; });
    ready = client.connect().then(() => client).catch((e) => { ready = null; throw e; });
  }
  return ready;
}

module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  try {
    if (req.method === 'POST') {
      const { key, on, love } = req.body || {};
      if (love === 0 || love === 1) {
        const at = Date.now();
        await (await db()).hSet('75hard', 'love_' + love, String(at));
        return res.json({ at });
      }
      if (!/^[01]_([1-9]|[1-6]\d|7[0-5])_[0-4]$/.test(key)) return res.status(400).json({ error: 'bad key' });
      await (await db()).hSet('75hard', key, on ? '1' : '0');
      return res.json({ ok: true });
    }
    res.json(await (await db()).hGetAll('75hard'));
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'database not available' });
  }
};
