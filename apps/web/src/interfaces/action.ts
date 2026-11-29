interface ActionSuccess {
  success: true
  message?: string | null
  savedUrl?: string | null
}

export interface ActionError {
  success: false
  message: string
  status?: number
  errors?: { path: string[]; message: string }[]
  retryAfter?: string
}

export type ActionResponse = ActionSuccess | ActionError
