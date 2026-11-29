import { HTTPError } from 'ky'
import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { type NextRequest, NextResponse } from 'next/server'
import { env } from '@/env'
import {
  cancelOAuthAttempt,
  createOAuthAttempt,
} from '@/http/auth/oauth-attempts'
import { authCookieOptions, sessionCookieOptions } from './auth-cookies'
import {
  createPkce,
  type OAuthExchange,
  type OAuthProvider,
  oauthAttemptMaxAge,
  oauthCookieName,
  oauthRedirectUrl,
  resolveOAuthCallback,
} from './oauth-flow'

export async function redirectToOAuthProvider(
  provider: OAuthProvider,
  url: URL,
) {
  try {
    const options = authCookieOptions(env.NEXT_PUBLIC_WEB_URL, env.NODE_ENV)
    const { codeVerifier, codeChallenge } = createPkce()
    const { state } = await createOAuthAttempt(provider, codeChallenge)
    if (typeof state !== 'string' || !/^[A-Za-z0-9_-]{43}$/.test(state)) {
      throw new Error('Invalid OAuth state')
    }

    const cookieStore = await cookies()
    cookieStore.set(
      oauthCookieName(provider, state, options.secure),
      codeVerifier,
      {
        ...options,
        maxAge: oauthAttemptMaxAge,
      },
    )
    url.searchParams.set('state', state)
    url.searchParams.set('code_challenge', codeChallenge)
    url.searchParams.set('code_challenge_method', 'S256')
  } catch {
    redirect(oauthRedirectUrl(env.NEXT_PUBLIC_WEB_URL, 'sign-in-failed').href)
  }

  redirect(url.href)
}

export async function handleOAuthCallback(
  request: NextRequest,
  provider: OAuthProvider,
  authenticate: (body: OAuthExchange) => Promise<{ token: string }>,
) {
  const options = authCookieOptions(env.NEXT_PUBLIC_WEB_URL, env.NODE_ENV)
  const result = await resolveOAuthCallback(
    request.nextUrl.searchParams,
    provider,
    options.secure,
    {
      readVerifier: (name) => request.cookies.get(name)?.value,
      cancel: (proof) => cancelOAuthAttempt(provider, proof),
      exchange: async (proof) => {
        try {
          const { token } = await authenticate(proof)
          if (typeof token !== 'string' || !token)
            return { notice: 'sign-in-failed' }
          return { token }
        } catch (error) {
          if (error instanceof HTTPError && error.response.status === 409) {
            return { notice: 'use-original-sign-in' }
          }

          return { notice: 'sign-in-failed' }
        }
      },
    },
  )

  const location = oauthRedirectUrl(
    env.NEXT_PUBLIC_WEB_URL,
    'notice' in result ? result.notice : undefined,
  )
  const response = NextResponse.redirect(location, {
    status: 303,
    headers: { 'Cache-Control': 'no-store', 'Referrer-Policy': 'no-referrer' },
  })

  if (result.cookieName) {
    response.cookies.set(result.cookieName, '', { ...options, maxAge: 0 })
  }

  if ('token' in result) {
    response.cookies.set(
      'auth-token',
      result.token,
      sessionCookieOptions(env.NEXT_PUBLIC_WEB_URL, env.NODE_ENV),
    )
  }

  return response
}
