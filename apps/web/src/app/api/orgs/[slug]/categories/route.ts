import { getCategories } from '@/http/categories/get-categories'

export async function GET(
  request: Request,
  { params }: { params: Promise<{ slug: string }> },
) {
  const { slug } = await params
  const headers = new Headers({ 'Cache-Control': 'private, no-store' })

  if (slug === '.' || slug === '..') {
    return Response.json({ message: 'Not found' }, { status: 404, headers })
  }

  const { searchParams } = new URL(request.url)
  try {
    const upstream = await getCategories({
      org: slug,
      signal: request.signal,
      filters: {
        name: searchParams.get('name') ?? undefined,
        page: searchParams.get('page') ?? undefined,
        perPage: searchParams.get('perPage') ?? undefined,
      },
    })

    for (const name of [
      'Content-Type',
      'Retry-After',
      'WWW-Authenticate',
      'X-RateLimit-Limit',
      'X-RateLimit-Remaining',
      'X-RateLimit-Reset',
    ]) {
      const value = upstream.headers.get(name)
      if (value !== null) headers.set(name, value)
    }

    return new Response(upstream.body, { status: upstream.status, headers })
  } catch {
    request.signal.throwIfAborted()
    return Response.json(
      { message: 'Unable to load categories' },
      { status: 502, headers },
    )
  }
}
