export function assertTestDatabase(
  nodeEnv: string | undefined,
  databaseUrl: string | undefined,
) {
  const url =
    databaseUrl && URL.canParse(databaseUrl) ? new URL(databaseUrl) : null

  if (
    nodeEnv !== 'test' ||
    url?.protocol !== 'postgresql:' ||
    !['localhost', '127.0.0.1', '[::1]'].includes(url.hostname) ||
    url.port !== '5433' ||
    url.pathname !== '/controlizze-db-test' ||
    url.search ||
    url.hash
  ) {
    throw new Error(
      'Database cleanup requires the local postgres_test database (controlizze-db-test on port 5433) and NODE_ENV=test.',
    )
  }
}
