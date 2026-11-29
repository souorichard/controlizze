import { type NextRequest, NextResponse } from 'next/server'

import { emailVerificationPath } from './utils/email-verification'
import { getUrl } from './utils/get-url'

export function middleware(request: NextRequest) {
  const token = request.cookies.get('auth-token')
  const { pathname } = request.nextUrl

  if (
    pathname !== emailVerificationPath &&
    pathname.includes('/auth') &&
    token
  ) {
    return NextResponse.redirect(new URL(getUrl('/')))
  }

  if ((pathname === '/' || pathname.includes('/orgs')) && !token) {
    return NextResponse.redirect(new URL(getUrl('/auth/sign-in')))
  }

  const response = NextResponse.next()

  if (pathname.startsWith('/orgs')) {
    const [, , slug] = pathname.split('/')

    response.cookies.set('org', slug)
  } else {
    response.cookies.delete('org')
  }

  return response
}

export const config = {
  matcher: ['/((?!api|_next/static|_next/image|favicon.ico).*)'],
}
