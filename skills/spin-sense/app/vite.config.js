// Dev server for Spin Sense. POST /api/round appends one finished round to results/rounds.jsonl,
// so Claude can read the session with `npm run report` and coach from real numbers.
import { defineConfig } from 'vite';
import fs from 'node:fs';
import path from 'node:path';

const LOG = path.resolve('results/rounds.jsonl');
const logger = {
  name: 'spin-sense-log',
  configureServer(server) {
    server.middlewares.use('/api/round', (req, res) => {
      if (req.method !== 'POST') { res.statusCode = 405; return res.end(); }
      let body = ''; req.on('data', c => { body += c; if (body.length > 1e5) req.destroy(); });
      req.on('end', () => {
        try { const r = JSON.parse(body); fs.mkdirSync(path.dirname(LOG), { recursive: true }); fs.appendFileSync(LOG, JSON.stringify(r) + '\n'); res.statusCode = 204; }
        catch { res.statusCode = 400; }
        res.end();
      });
    });
  },
};
export default defineConfig({ plugins: [logger], server: { host: '127.0.0.1', port: 5199 } });
