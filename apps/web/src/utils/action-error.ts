import { HTTPError } from 'ky'
import { z } from 'zod'
import type { ActionError } from '@/interfaces/action'

const errorBodySchema = z.object({
  message: z.string().optional().catch(undefined),
  errors: z
    .array(z.object({ path: z.array(z.string()), message: z.string() }))
    .optional()
    .catch(undefined),
})

export async function actionError(error: unknown): Promise<ActionError> {
  const defaultMessage =
    'An unexpected error occurred. Please try again later or contact support if the problem persists.'

  if (error instanceof HTTPError) {
    const { data } = errorBodySchema.safeParse(error.data)
    const retryAfter = error.response.headers.get('Retry-After')

    return {
      success: false,
      message: data?.message ?? defaultMessage,
      status: error.response.status,
      ...(data?.errors && { errors: data.errors }),
      ...(retryAfter !== null && { retryAfter }),
    }
  }

  return {
    success: false,
    message: defaultMessage,
  }
}
