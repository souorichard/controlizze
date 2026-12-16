import z from 'zod'
import { env } from '../../env.ts'
import { BadRequestError } from '../../http/errors/bad-request-error.ts'

interface GetGithubOAuthProfileOptions {
  code: string
  codeVerifier: string
  signal: AbortSignal
}

export async function getGithubOAuthProfile({
  code,
  codeVerifier,
  signal,
}: GetGithubOAuthProfileOptions) {
  const tokenResponse = await fetch(
    'https://github.com/login/oauth/access_token',
    {
      method: 'POST',
      headers: { Accept: 'application/json' },
      body: new URLSearchParams({
        client_id: env.GITHUB_CLIENT_ID,
        client_secret: env.GITHUB_CLIENT_SECRET,
        redirect_uri: new URL('/api/auth/callback/github', env.WEB_URL).href,
        code,
        code_verifier: codeVerifier,
      }),
      redirect: 'error',
      signal,
    },
  ).catch(() => null)
  const tokenData: unknown = await tokenResponse?.json().catch(() => null)
  const rejection = z
    .object({
      error: z.enum([
        'bad_verification_code',
        'access_denied',
        'unverified_user_email',
      ]),
    })
    .safeParse(tokenData)

  if (
    rejection.success &&
    (tokenResponse?.ok ||
      tokenResponse?.status === 400 ||
      tokenResponse?.status === 403)
  ) {
    if (rejection.data.error === 'unverified_user_email') {
      throw new BadRequestError('A verified email is required')
    }

    throw new BadRequestError('Invalid or expired OAuth code')
  }

  const tokenResult = z
    .object({
      access_token: z.string().min(1),
      token_type: z.string().toLowerCase().pipe(z.literal('bearer')),
      scope: z.string(),
      error: z.never().optional(),
    })
    .safeParse(tokenData)

  if (!tokenResponse?.ok || !tokenResult.success) {
    throw new Error('GitHub OAuth token exchange failed')
  }

  const headers = {
    Accept: 'application/vnd.github+json',
    Authorization: `Bearer ${tokenResult.data.access_token}`,
  }
  const profileResponse = await fetch('https://api.github.com/user', {
    headers,
    redirect: 'error',
    signal,
  }).catch(() => null)
  const profile = z
    .object({
      id: z.number().int().positive().transform(String),
      name: z.string().nullish().catch(null),
      avatar_url: z.url().nullish().catch(null),
    })
    .safeParse(await profileResponse?.json().catch(() => null))

  if (!profileResponse?.ok || !profile.success) {
    throw new Error('GitHub OAuth profile request failed')
  }

  const { id: providerAccountId, name, avatar_url: avatarUrl } = profile.data

  return {
    providerAccountId,
    name,
    avatarUrl,
    scope: tokenResult.data.scope,
    getPrimaryVerifiedEmail: () => getPrimaryVerifiedEmail(headers, signal),
  }
}

async function getPrimaryVerifiedEmail(
  headers: { Accept: string; Authorization: string },
  signal: AbortSignal,
) {
  let email: string | undefined

  for (let page = 1; ; page++) {
    const emailsResponse = await fetch(
      `https://api.github.com/user/emails?per_page=100&page=${page}`,
      { headers, redirect: 'error', signal },
    ).catch(() => null)
    const emails = z
      .array(
        z.object({
          email: z.email().catch(''),
          primary: z.boolean(),
          verified: z.boolean(),
        }),
      )
      .safeParse(await emailsResponse?.json().catch(() => null))

    if (!emailsResponse?.ok || !emails.success) {
      throw new Error('GitHub OAuth email request failed')
    }

    const primary = emails.data.find((address) => address.primary)

    if (primary) {
      email = primary.verified ? primary.email : undefined
      break
    }

    if (!emailsResponse.headers.get('link')?.includes('rel="next"')) break
  }
  return email
}
