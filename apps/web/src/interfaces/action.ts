interface ActionSuccess {
  success: true
  message?: string | null
  savedUrl?: string | null
}

interface ActionError {
  success: false
  message: string
}

export type ActionResponse = ActionSuccess | ActionError
