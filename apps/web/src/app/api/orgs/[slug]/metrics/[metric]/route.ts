import { getMonthlyBalanceMetrics } from '@/http/metrics/get-monthly-balance-metrics'
import type { OverviewMetricResponses } from '@/http/metrics/get-overview-metric'
import { getPendingTransactionsMetrics } from '@/http/metrics/get-pending-transactions-metrics'
import { getRecentTransactionsMetrics } from '@/http/metrics/get-recent-transactions-metrics'
import { getTopExpenseCategoriesMetrics } from '@/http/metrics/get-top-expense-categories-metrics'
import { getTransactionsAmountMetrics } from '@/http/metrics/get-transactions-amount-metrics'
import { getTransactionsBalanceAmountMetrics } from '@/http/metrics/get-transactions-balance-amount-metrics'
import { getTransactionsPerMonthMetrics } from '@/http/metrics/get-transactions-per-month-metrics'

const metrics = {
  'monthly-balance': ({ org, signal, searchParams }) =>
    getMonthlyBalanceMetrics({
      org,
      signal,
      months: searchParams.get('months') ?? undefined,
    }),
  'pending-transactions': getPendingTransactionsMetrics,
  'recent-transactions': ({ org, signal, searchParams }) =>
    getRecentTransactionsMetrics({
      org,
      signal,
      limit: searchParams.get('limit') ?? undefined,
    }),
  'top-expense-categories': getTopExpenseCategoriesMetrics,
  'transactions-amount': ({ org, signal, searchParams }) =>
    getTransactionsAmountMetrics({
      org,
      signal,
      type: searchParams.get('type') ?? undefined,
      accumulated: searchParams.get('accumulated') ?? undefined,
    }),
  'transactions-balance': getTransactionsBalanceAmountMetrics,
  'transactions-per-month': ({ org, signal, searchParams }) =>
    getTransactionsPerMonthMetrics({
      org,
      signal,
      months: searchParams.get('months') ?? undefined,
    }),
} satisfies {
  [Metric in keyof OverviewMetricResponses]: (input: {
    org: string
    signal: AbortSignal
    searchParams: URLSearchParams
  }) => Promise<Response>
}

function isOverviewMetric(metric: string): metric is keyof typeof metrics {
  return Object.hasOwn(metrics, metric)
}

export async function GET(
  request: Request,
  { params }: { params: Promise<{ slug: string; metric: string }> },
) {
  const { slug, metric } = await params
  const headers = new Headers({ 'Cache-Control': 'private, no-store' })

  if (!isOverviewMetric(metric) || slug === '.' || slug === '..') {
    return Response.json({ message: 'Not found' }, { status: 404, headers })
  }

  try {
    const upstream = await metrics[metric]({
      org: encodeURIComponent(slug),
      signal: request.signal,
      searchParams: new URL(request.url).searchParams,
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
      { message: 'Unable to load metric' },
      { status: 502, headers },
    )
  }
}
