import { createBrowserRouter } from 'react-router-dom'
import { AppLayout } from '../components/layout/AppLayout'
import { AboutPage } from '../pages/AboutPage'
import { ActionableIssueDetailPage } from '../pages/ActionableIssueDetailPage'
import { ActionableIssuesPage } from '../pages/ActionableIssuesPage'
import { ClosableIssueDetailPage } from '../pages/ClosableIssueDetailPage'
import { ClosableIssuesPage } from '../pages/ClosableIssuesPage'
import { ContactPage } from '../pages/ContactPage'
import { DashboardPage } from '../pages/DashboardPage'
import { NotFoundPage } from '../pages/NotFoundPage'
import { RelatedSolvedIssuesPage } from '../pages/RelatedSolvedIssuesPage'

export const router = createBrowserRouter([
  {
    path: '/',
    element: <AppLayout />,
    children: [
      { index: true, element: <DashboardPage /> },
      { path: 'issues/attention', element: <ActionableIssuesPage /> },
      { path: 'issues/attention/:issueNumber', element: <ActionableIssueDetailPage /> },
      { path: 'issues/closable', element: <ClosableIssuesPage /> },
      { path: 'issues/closable/:issueNumber', element: <ClosableIssueDetailPage /> },
      { path: 'issues/:issueNumber/related-solved', element: <RelatedSolvedIssuesPage /> },
      { path: 'about', element: <AboutPage /> },
      { path: 'contact', element: <ContactPage /> },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
])
