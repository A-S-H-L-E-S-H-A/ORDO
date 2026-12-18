import { env } from '../config/env'
import { ApiError } from '../types/api'
import { parseErrorPayload, toApiError } from './errors'

type RequestOptions = {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'
  body?: unknown
  headers?: HeadersInit
  timeoutMs?: number
  signal?: AbortSignal
}

type RequestConfig = RequestOptions & {
  path: string
}

function buildUrl(path: string): string {
  if (/^https?:\/\//i.test(path)) return path
  const normalizedPath = path.startsWith('/') ? path : `/${path}`
  return `${env.apiBaseUrl}${normalizedPath}`
}

async function parseJsonSafely<T>(response: Response): Promise<T> {
  if (response.status === 204) return undefined as T
  const contentType = response.headers.get('content-type') || ''
  if (!contentType.includes('application/json')) {
    const text = await response.text()
    return (text ? (text as unknown as T) : (undefined as T))
  }
  return (await response.json()) as T
}

export async function apiRequest<T>({ path, method = 'GET', body, headers, timeoutMs = env.apiTimeoutMs, signal }: RequestConfig): Promise<T> {
  const controller = new AbortController()
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs)
  const onAbort = () => controller.abort()
  if (signal) {
    if (signal.aborted) controller.abort()
    else signal.addEventListener('abort', onAbort, { once: true })
  }

  try {
    const response = await fetch(buildUrl(path), {
      method,
      headers: {
        Accept: 'application/json',
        ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
        ...(headers ?? {}),
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
      signal: controller.signal,
    })

    if (!response.ok) {
      const { message, requestId, details } = await parseErrorPayload(response)
      throw new ApiError(message, {
        status: response.status,
        code: `HTTP_${response.status}`,
        requestId,
        details,
      })
    }

    return await parseJsonSafely<T>(response)
  } catch (error) {
    throw toApiError(error)
  } finally {
    clearTimeout(timeoutId)
    if (signal) signal.removeEventListener('abort', onAbort)
  }
}

export const apiClient = {
  get<T>(path: string, options?: Omit<RequestOptions, 'method' | 'body'>): Promise<T> {
    return apiRequest<T>({ path, method: 'GET', ...options })
  },
  post<T>(path: string, body?: unknown, options?: Omit<RequestOptions, 'method' | 'body'>): Promise<T> {
    return apiRequest<T>({ path, method: 'POST', body, ...options })
  },
  put<T>(path: string, body?: unknown, options?: Omit<RequestOptions, 'method' | 'body'>): Promise<T> {
    return apiRequest<T>({ path, method: 'PUT', body, ...options })
  },
  patch<T>(path: string, body?: unknown, options?: Omit<RequestOptions, 'method' | 'body'>): Promise<T> {
    return apiRequest<T>({ path, method: 'PATCH', body, ...options })
  },
  delete<T>(path: string, options?: Omit<RequestOptions, 'method' | 'body'>): Promise<T> {
    return apiRequest<T>({ path, method: 'DELETE', ...options })
  },
}
