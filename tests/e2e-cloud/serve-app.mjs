/** Builds the app in server mode (pointing at the mock Supabase) into dist-cloud/ and serves it. */
import { build, preview } from 'vite';

process.env.VITE_SUPABASE_URL = 'http://localhost:54329';
process.env.VITE_SUPABASE_ANON_KEY = 'test-anon-key';
await build({ build: { outDir: 'dist-cloud', emptyOutDir: true }, logLevel: 'warn' });
const server = await preview({ build: { outDir: 'dist-cloud' }, preview: { port: 4176, strictPort: true } });
server.printUrls();
