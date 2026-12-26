import {
  type InvalidateQueryFilters,
  isCancelledError,
  type QueryClient,
} from '@tanstack/react-query'

export async function invalidateAfterWrite(
  queryClient: QueryClient,
  filters: InvalidateQueryFilters,
) {
  await queryClient.cancelQueries({
    ...filters,
    fetchStatus: 'fetching',
    predicate: (query) =>
      query.state.data === undefined && (filters.predicate?.(query) ?? true),
  })

  try {
    await queryClient.invalidateQueries(filters, { throwOnError: true })
  } catch (error) {
    if (!isCancelledError(error)) throw error
  }
}
