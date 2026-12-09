import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';

const rootDir = process.cwd();
const standaloneDir = path.join(rootDir, '.next', 'standalone');
const staticSrc = path.join(rootDir, '.next', 'static');
const staticDest = path.join(standaloneDir, '.next', 'static');
const publicSrc = path.join(rootDir, 'public');
const publicDest = path.join(standaloneDir, 'public');

const env = {
  ...process.env,
  DESKTOP_BUILD: '1',
  DATABASE_URL: `file:${path.join(rootDir, 'prisma', 'desktop-template.db').replace(/\\/g, '/')}`,
  DIRECT_URL: `file:${path.join(rootDir, 'prisma', 'desktop-template.db').replace(/\\/g, '/')}`,
  JWT_SECRET: process.env.JWT_SECRET || 'desktop-build-placeholder-secret-32-chars-minimum-ok',
};

try {
  console.log('1/4 Preparing SQLite desktop schema and seeded template DB...');
  execSync('node scripts/prepare-desktop-db.mjs', { stdio: 'inherit', env });

  console.log('2/4 Building Next.js standalone bundle (DESKTOP_BUILD=1)...');
  execSync('npx next build', { stdio: 'inherit', env });

  console.log('3/4 Copying .next/static and public/ into .next/standalone...');
  if (fs.existsSync(staticSrc)) {
    fs.cpSync(staticSrc, staticDest, { recursive: true, force: true });
  }
  if (fs.existsSync(publicSrc)) {
    fs.cpSync(publicSrc, publicDest, { recursive: true, force: true });
  }

  console.log('4/4 Desktop standalone bundle ready at .next/standalone');
} catch (err) {
  console.error('Desktop build failed:', err);
  process.exit(1);
}
