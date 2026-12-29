import { ApiError, type ApiErrorPayload } from '../types/api'

export function toApiError(error: unknown, fallbackMessage = 'Request failed'): ApiError {
  if (error instanceof ApiError) return error

  if (error instanceof DOMException && error.name === 'AbortError') {
    return new ApiError('The request timed out. Please try again.', { code: 'TIMEOUT', cause: error })
  }

  if (error instanceof TypeError) {
    return new ApiError('Network error. Please check your connection and try again.', { code: 'NETWORK_ERROR', cause: error })
  }

  if (error instanceof Error) {
    return new ApiError(error.message || fallbackMessage, { cause: error })
  }

  return new ApiError(fallbackMessage)
}

export async function parseErrorPayload(response: Response): Promise<{ message: string; requestId?: string; details?: unknown }> {
  const contentType = response.headers.get('content-type') || ''
  let details: unknown = undefined
  let message = `Request failed with status ${response.status}`
  let requestId: string | undefined

  if (contentType.includes('application/json')) {
    try {
      details = (await response.json()) as ApiErrorPayload
      const payload = details as ApiErrorPayload
      requestId = payload.requestId
      if (typeof payload.message === 'string' && payload.message.trim()) message = payload.message
      else if (typeof payload.error === 'string' && payload.error.trim()) message = payload.error
      else if (typeof payload.detail === 'string' && payload.detail.trim()) message = payload.detail
      else if (Array.isArray(payload.detail) && payload.detail.length > 0) message = String(payload.detail[0])
    } catch {
      // ignore JSON parse errors and keep fallback message
    }
  } else {
    try {
      const text = await response.text()
      if (text.trim()) {
        details = text
        message = text.slice(0, 200)
      }
    } catch {
      // ignore
    }
  }

  return { message, requestId, details }
}
