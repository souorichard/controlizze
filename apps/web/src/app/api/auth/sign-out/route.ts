import { type NextRequest, NextResponse } from 'next/server'

export async function GET(request: NextRequest) {
  const redirectUrl = new URL('/auth/sign-in', request.url)

  const response = NextResponse.redirect(redirectUrl)

  response.cookies.delete('auth-token')
  response.cookies.delete('org')

  return response
}
