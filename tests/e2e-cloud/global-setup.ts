import { execFileSync } from 'node:child_process';

export const TEACHER_LOGIN = 'saltanat';
export const TEACHER_PW = 'Мұғалім-2026!';

/** Creates the teacher account with the real setup script, as the README instructs. */
export default function globalSetup() {
  execFileSync(process.execPath, ['scripts/create-teacher.mjs', TEACHER_LOGIN], {
    env: { ...process.env, SUPABASE_URL: 'http://localhost:54329', SUPABASE_SERVICE_ROLE_KEY: 'test-service-role-key', TEACHER_PASSWORD: TEACHER_PW },
    stdio: 'inherit',
  });
}
