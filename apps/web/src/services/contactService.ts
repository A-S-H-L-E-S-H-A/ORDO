import { apiClient } from '../api/client'
import { endpoints } from '../api/endpoints'
import { env } from '../config/env'
import { mockApi } from '../mocks/mockApi'
import type { ContactFormInput, ContactSubmissionResponse } from '../types/contact'

export async function submitContactMessage(input: ContactFormInput): Promise<ContactSubmissionResponse> {
  if (env.useMockData) return mockApi.submitContact(input)
  return apiClient.post<ContactSubmissionResponse>(endpoints.contact, input)
}
