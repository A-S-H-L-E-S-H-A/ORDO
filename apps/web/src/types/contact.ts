export type ContactFormInput = {
  name: string
  email: string
  subject: string
  message: string
}

export type ContactSubmissionResponse = {
  success: boolean
  message?: string | null
  requestId?: string | null
}
