/**
 * Builds the app in server mode (pointing at the mock Supabase) into dist-cloud/ and serves it,
 * with /api/teachers served by the real Vercel function (api/teachers.js), as on Vercel.
 */
import { build, preview } from 'vite';
import { handle } from '../../api/teachers.js';

process.env.VITE_SUPABASE_URL = 'http://localhost:54329';
process.env.VITE_SUPABASE_ANON_KEY = 'test-anon-key';
const FUNCTION_ENV = { SUPABASE_URL: 'http://localhost:54329', SUPABASE_SERVICE_ROLE_KEY: 'test-service-role-key' };

const apiPlugin = {
  name: 'vercel-api-teachers',
  configurePreviewServer(server) {
    server.middlewares.use('/api/teachers', async (req, res) => {
      const chunks = [];
      for await (const c of req) chunks.push(c);
      const headers = new Headers();
      for (const [k, v] of Object.entries(req.headers)) if (typeof v === 'string') headers.set(k, v);
      const request = new Request('http://localhost/api/teachers', {
        method: req.method,
        headers,
        body: req.method === 'GET' || req.method === 'HEAD' ? undefined : Buffer.concat(chunks),
      });
      const response = await handle(request, FUNCTION_ENV);
      res.statusCode = response.status;
      response.headers.forEach((v, k) => res.setHeader(k, v));
      res.end(Buffer.from(await response.arrayBuffer()));
    });
  },
};

await build({ build: { outDir: 'dist-cloud', emptyOutDir: true }, logLevel: 'warn' });
const server = await preview({ build: { outDir: 'dist-cloud' }, preview: { port: 4176, strictPort: true }, plugins: [apiPlugin] });
server.printUrls();
