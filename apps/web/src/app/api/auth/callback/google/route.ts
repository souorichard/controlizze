import type { NextRequest } from 'next/server'
import { authenticateWithGoogle } from '@/http/auth/authenticate-with-google'
import { handleOAuthCallback } from '@/lib/oauth'

export async function GET(request: NextRequest) {
  return handleOAuthCallback(request, 'GOOGLE', authenticateWithGoogle)
}
