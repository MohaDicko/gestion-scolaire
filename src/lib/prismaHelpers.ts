const isSqlite = () => Boolean(process.env.DATABASE_URL?.startsWith('file:'));

export function ciContains(value: string) {
  return isSqlite()
    ? { contains: value }
    : { contains: value, mode: 'insensitive' as const };
}

export function ciEquals(value: string) {
  return isSqlite()
    ? { equals: value }
    : { equals: value, mode: 'insensitive' as const };
}
