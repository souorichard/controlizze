import z from 'zod'
import { env } from '../../env.ts'
import { BadRequestError } from '../../http/errors/bad-request-error.ts'

interface GetGoogleOAuthProfileOptions {
  code: string
  codeVerifier: string
  signal: AbortSignal
}

export async function getGoogleOAuthProfile({
  code,
  codeVerifier,
  signal,
}: GetGoogleOAuthProfileOptions) {
  const tokenResponse = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { Accept: 'application/json' },
    body: new URLSearchParams({
      client_id: env.GOOGLE_CLIENT_ID,
      client_secret: env.GOOGLE_CLIENT_SECRET,
      redirect_uri: new URL('/api/auth/callback/google', env.WEB_URL).href,
      code,
      code_verifier: codeVerifier,
      grant_type: 'authorization_code',
    }),
    redirect: 'error',
    signal,
  }).catch(() => null)
  const tokenData: unknown = await tokenResponse?.json().catch(() => null)
  const rejection = z
    .object({ error: z.enum(['invalid_grant', 'access_denied']) })
    .safeParse(tokenData)

  if (
    rejection.success &&
    (tokenResponse?.ok || tokenResponse?.status === 400)
  ) {
    throw new BadRequestError('Invalid or expired OAuth code')
  }

  const tokenResult = z
    .object({
      access_token: z.string().min(1),
      token_type: z.string().toLowerCase().pipe(z.literal('bearer')),
      error: z.never().optional(),
    })
    .safeParse(tokenData)

  if (!tokenResponse?.ok || !tokenResult.success) {
    throw new Error('Google OAuth token exchange failed')
  }

  const profileResponse = await fetch(
    'https://www.googleapis.com/oauth2/v2/userinfo',
    {
      headers: { Authorization: `Bearer ${tokenResult.data.access_token}` },
      redirect: 'error',
      signal,
    },
  ).catch(() => null)
  const profile = z
    .object({
      id: z.string().min(1),
      name: z.string().nullish().catch(null),
      email: z.email().nullish().catch(null),
      verified_email: z.boolean().optional().catch(false),
      picture: z.url().nullish().catch(null),
    })
    .safeParse(await profileResponse?.json().catch(() => null))

  if (!profileResponse?.ok || !profile.success) {
    throw new Error('Google OAuth profile request failed')
  }

  const { id: providerAccountId, name, picture: avatarUrl } = profile.data

  return {
    providerAccountId,
    name,
    avatarUrl,
    email: profile.data.email,
    emailVerified: profile.data.verified_email,
  }
}
