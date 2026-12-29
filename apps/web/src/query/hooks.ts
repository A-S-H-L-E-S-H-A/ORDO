import { useMutation, useQuery, type UseQueryOptions } from '@tanstack/react-query'
import type { ContactFormInput, ContactSubmissionResponse } from '../types/contact'
import type { ActionableIssue, ClosableIssue, RelatedSolvedIssuesResponse } from '../types/issues'
import type { RepositoryDashboard } from '../types/repository'
import { getRepositoryDashboard } from '../services/repositoryService'
import {
  getActionableIssueByNumber,
  getActionableIssues,
  getClosableIssueByNumber,
  getClosableIssues,
  getRelatedSolvedIssues,
} from '../services/issuesService'
import { submitContactMessage } from '../services/contactService'
import { queryKeys } from './keys'

type QueryOpts<T> = Omit<UseQueryOptions<T, Error>, 'queryKey' | 'queryFn'>

export function useRepositoryDashboardQuery(options?: QueryOpts<RepositoryDashboard>) {
  return useQuery({
    queryKey: queryKeys.repository.dashboard(),
    queryFn: getRepositoryDashboard,
    ...options,
  })
}

export function useActionableIssuesQuery(options?: QueryOpts<ActionableIssue[]>) {
  return useQuery({
    queryKey: queryKeys.issues.actionable(),
    queryFn: getActionableIssues,
    ...options,
  })
}

export function useActionableIssueQuery(issueNumber: number, options?: QueryOpts<ActionableIssue | null>) {
  return useQuery({
    queryKey: queryKeys.issues.actionableDetail(issueNumber),
    queryFn: () => getActionableIssueByNumber(issueNumber),
    enabled: Number.isFinite(issueNumber) && issueNumber > 0,
    ...options,
  })
}

export function useClosableIssuesQuery(options?: QueryOpts<ClosableIssue[]>) {
  return useQuery({
    queryKey: queryKeys.issues.closable(),
    queryFn: getClosableIssues,
    ...options,
  })
}

export function useClosableIssueQuery(issueNumber: number, options?: QueryOpts<ClosableIssue | null>) {
  return useQuery({
    queryKey: queryKeys.issues.closableDetail(issueNumber),
    queryFn: () => getClosableIssueByNumber(issueNumber),
    enabled: Number.isFinite(issueNumber) && issueNumber > 0,
    ...options,
  })
}

export function useRelatedSolvedIssuesQuery(issueNumber: number, options?: QueryOpts<RelatedSolvedIssuesResponse>) {
  return useQuery({
    queryKey: queryKeys.issues.relatedSolved(issueNumber),
    queryFn: () => getRelatedSolvedIssues(issueNumber),
    enabled: Number.isFinite(issueNumber) && issueNumber > 0,
    ...options,
  })
}

export function useSubmitContactMutation() {
  return useMutation<ContactSubmissionResponse, Error, ContactFormInput>({
    mutationKey: [...queryKeys.contact.all, 'submit'],
    mutationFn: submitContactMessage,
  })
}
