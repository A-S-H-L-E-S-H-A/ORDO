export type ApiErrorPayload = {
  message?: string
  detail?: string | string[]
  error?: string
  requestId?: string
}

export type ApiResult<T> = {
  data: T
}

export type PaginatedResponse<T> = {
  items: T[]
  total: number
  page: number
  pageSize: number
}

export type LoadingState = 'idle' | 'loading' | 'success' | 'empty' | 'error'

export class ApiError extends Error {
  status?: number
  code?: string
  requestId?: string
  details?: unknown

  constructor(message: string, options?: { status?: number; code?: string; requestId?: string; details?: unknown; cause?: unknown }) {
    super(message)
    this.name = 'ApiError'
    this.status = options?.status
    this.code = options?.code
    this.requestId = options?.requestId
    this.details = options?.details
    if (options?.cause !== undefined) {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      ;(this as any).cause = options.cause
    }
  }
}
