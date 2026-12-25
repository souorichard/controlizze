import { HTTPError } from 'ky'

export async function readEditDetail<T>(read: () => Promise<T>) {
  try {
    return await read()
  } catch (error) {
    if (error instanceof HTTPError && error.response.status === 404) {
      return null
    }

    throw error
  }
}
