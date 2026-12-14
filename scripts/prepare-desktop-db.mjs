import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const rootDir = process.cwd();
const sourceSchemaPath = path.join(rootDir, 'prisma', 'schema.prisma');
const desktopSchemaPath = path.join(rootDir, 'prisma', 'schema.desktop.prisma');
const templateDbPath = path.join(rootDir, 'prisma', 'desktop-template.db');

let schema = fs.readFileSync(sourceSchemaPath, 'utf8');

// 1. Collect all enum names & remove enum blocks
const enumNames = [];
schema = schema.replace(/^enum\s+(\w+)\s*\{[\s\S]*?\}\r?\n*/gm, (_, name) => {
  enumNames.push(name);
  return '';
});

// 2. Replace datasource db with SQLite
schema = schema.replace(
  /datasource\s+db\s*\{[\s\S]*?\}/m,
  `datasource db {\n  provider = "sqlite"\n  url      = env("DATABASE_URL")\n}`
);

// 3. Replace enum field types & quote their @default(...) values, and convert Json to String
for (const enumName of enumNames) {
  const fieldRegex = new RegExp(`(\\s+)${enumName}(\\??)(\\b[^\\r\\n]*)`, 'g');
  schema = schema.replace(fieldRegex, (_, ws, opt, rest) => {
    const quotedRest = rest.replace(/@default\(([A-Za-z0-9_]+)\)/g, '@default("$1")');
    return `${ws}String${opt}${quotedRest}`;
  });
}
schema = schema.replace(/(\s+)Json(\??)/g, '$1String$2');

fs.writeFileSync(desktopSchemaPath, schema.trim() + '\n', 'utf8');
console.log(`Generated ${desktopSchemaPath} (converted ${enumNames.length} enums to String for SQLite)`);

const dbUrl = `file:${templateDbPath.replace(/\\/g, '/')}`;
const env = { ...process.env, DATABASE_URL: dbUrl };

execSync(`npx prisma generate --schema="${desktopSchemaPath}"`, { stdio: 'inherit', env });
execSync(`npx prisma db push --schema="${desktopSchemaPath}" --force-reset --accept-data-loss`, { stdio: 'inherit', env });

// 4. Seed CFP-PAS Gao offline starter data into desktop-template.db
const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');
const prisma = new PrismaClient({ datasources: { db: { url: dbUrl } } });

async function seedDesktopTemplate() {
  const cfppas = await prisma.school.upsert({
    where: { code: 'CFPPAS' },
    update: { isSetupComplete: true, isActive: true, type: 'AGRO', gradingScale: 100 },
    create: {
      name: 'CFP-PAS Gao',
      code: 'CFPPAS',
      address: 'Quartier Château, Gao',
      city: 'Gao',
      country: 'Mali',
      phoneNumber: '+223 21 82 00 00',
      email: 'contact@cfppas-gao.ml',
      type: 'AGRO',
      gradingScale: 100,
      motto: 'Agriculture au Sahel • Excellence Agro-Pastorale',
      isSetupComplete: true,
      isActive: true,
    },
  });

  await prisma.campus.upsert({
    where: { id: 'CFPPAS-CAMPUS-MAIN' },
    update: {},
    create: {
      id: 'CFPPAS-CAMPUS-MAIN',
      tenantId: cfppas.id,
      name: 'Campus Principal Gao',
      address: 'Quartier Château',
      city: 'Gao',
      region: 'Gao',
      phoneNumber: '+223 21 82 00 00',
    },
  });

  await prisma.academicYear.upsert({
    where: { id: 'CFPPAS-AY-2025-2026' },
    update: { isActive: true },
    create: {
      id: 'CFPPAS-AY-2025-2026',
      tenantId: cfppas.id,
      name: '2025-2026',
      startDate: new Date('2025-10-01T00:00:00.000Z'),
      endDate: new Date('2026-07-31T00:00:00.000Z'),
      isActive: true,
    },
  });

  const adminHash = await bcrypt.hash('admin123', 10);
  await prisma.user.upsert({
    where: { email: 'admin@cfppas-gao.ml' },
    update: { password: adminHash, tenantId: cfppas.id, role: 'SCHOOL_ADMIN', isActive: true },
    create: {
      email: 'admin@cfppas-gao.ml',
      password: adminHash,
      firstName: 'Ousmane',
      lastName: 'Maïga',
      role: 'SCHOOL_ADMIN',
      tenantId: cfppas.id,
      isActive: true,
    },
  });

  console.log('Seeded offline desktop-template.db with CFP-PAS Gao (admin@cfppas-gao.ml / admin123)');
  await prisma.$disconnect();
}

seedDesktopTemplate().catch((err) => {
  console.error(err);
  process.exit(1);
});
