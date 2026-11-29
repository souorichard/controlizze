import type { NextRequest } from 'next/server'
import { authenticateWithGithub } from '@/http/auth/authenticate-with-github'
import { handleOAuthCallback } from '@/lib/oauth'

export async function GET(request: NextRequest) {
  return handleOAuthCallback(request, 'GITHUB', authenticateWithGithub)
}
