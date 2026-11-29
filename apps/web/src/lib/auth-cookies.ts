export function authCookieOptions(webUrl: string, environment: string) {
  const origin = new URL(webUrl)
  const secure = origin.protocol === 'https:'
  const loopback = ['localhost', '127.0.0.1', '[::1]'].includes(origin.hostname)

  if (
    !secure &&
    (environment === 'production' || origin.protocol !== 'http:' || !loopback)
  ) {
    throw new Error('Authentication requires HTTPS outside local development')
  }

  return { httpOnly: true, secure, sameSite: 'lax' as const, path: '/' }
}

export function sessionCookieOptions(webUrl: string, environment: string) {
  return { ...authCookieOptions(webUrl, environment), maxAge: 7 * 24 * 60 * 60 }
}
