import { useEffect, useRef, useState, type FormEvent } from 'react'
import { PageHeader } from '../components/layout/PageHeader'
import { Badge, Button, Card, ErrorState, Input } from '../components/common'
import { env } from '../config/env'
import { submitContactMessage } from '../services/contactService'
import type { ContactFormInput, ContactSubmissionResponse } from '../types/contact'
import '../styles/contact.css'

type ContactFieldErrors = {
  name?: string
  email?: string
  message?: string
}

type SubmissionStatus = 'idle' | 'submitting' | 'success' | 'error'

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const MESSAGE_MAX_LENGTH = 4000

function validateContactForm(values: ContactFormInput): ContactFieldErrors {
  const errors: ContactFieldErrors = {}

  if (!values.name) {
    errors.name = 'Please enter your name.'
  }

  if (!values.email) {
    errors.email = 'Please enter your email address.'
  } else if (!EMAIL_PATTERN.test(values.email)) {
    errors.email = 'Please enter a valid email address (for example, you@example.com).'
  }

  if (!values.message) {
    errors.message = 'Please enter a message.'
  }

  return errors
}

export function ContactPage() {
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [message, setMessage] = useState('')
  const [fieldErrors, setFieldErrors] = useState<ContactFieldErrors>({})
  const [status, setStatus] = useState<SubmissionStatus>('idle')
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [responseMessage, setResponseMessage] = useState<string | null>(null)

  const feedbackRef = useRef<HTMLDivElement>(null)
  const submitting = status === 'submitting'
  const isDemoMode = env.useMockData

  useEffect(() => {
    if (status === 'success' || status === 'error') {
      feedbackRef.current?.focus()
    }
  }, [status])

  const clearFieldError = (field: keyof ContactFieldErrors) => {
    setFieldErrors((current) => {
      if (!current[field]) return current
      const next = { ...current }
      delete next[field]
      return next
    })
  }

  const resetForm = () => {
    setName('')
    setEmail('')
    setMessage('')
    setFieldErrors({})
    setErrorMessage(null)
    setResponseMessage(null)
    setStatus('idle')
  }

  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()

    if (submitting) return

    const values: ContactFormInput = {
      name: name.trim(),
      email: email.trim(),
      subject: 'Contact ORDO',
      message: message.trim(),
    }

    const errors = validateContactForm(values)
    setFieldErrors(errors)

    if (errors.name || errors.email || errors.message) {
      const firstInvalidId = errors.name
        ? 'contact-name'
        : errors.email
          ? 'contact-email'
          : 'contact-message'
      document.getElementById(firstInvalidId)?.focus()
      return
    }

    setStatus('submitting')
    setErrorMessage(null)
    setResponseMessage(null)

    try {
      const response: ContactSubmissionResponse = await submitContactMessage(values)

      if (response.success) {
        setResponseMessage(response.message ?? null)
        setStatus('success')
      } else {
        setErrorMessage(response.message || 'The message could not be sent. Please try again.')
        setStatus('error')
      }
    } catch (error) {
      setErrorMessage(
        error instanceof Error && error.message
          ? error.message
          : 'The message could not be sent. Please try again.',
      )
      setStatus('error')
    }
  }

  return (
    <section className="page contact-page" aria-label="Contact ORDO">
      <PageHeader
        eyebrow="Contact"
        title="Contact Us"
        description="Questions, bug reports, or ideas for ORDO? Send the team a message and we will review it."
      />

      {status === 'success' ? (
        <div
          className="contact-feedback"
          ref={feedbackRef}
          tabIndex={-1}
          role="status"
          aria-live="polite"
        >
          <Card className="contact-feedback__card">
            <div className="contact-feedback__icon" aria-hidden="true">
              ✓
            </div>
            <h2 className="contact-feedback__title">Message sent</h2>
            <p className="contact-feedback__text">
              Thank you, {name ? name : 'there'}. Your message has been received. We aim to respond
              within 3–5 business days.
            </p>
            {responseMessage ? (
              <p className="contact-feedback__note">
                <strong>{isDemoMode ? 'Demo mode: ' : 'Submission note: '}</strong>
                {responseMessage}
              </p>
            ) : null}
            <div className="contact-feedback__actions">
              <Button type="button" onClick={resetForm}>
                Send another message
              </Button>
            </div>
          </Card>
        </div>
      ) : status === 'error' ? (
        <div
          className="contact-feedback"
          ref={feedbackRef}
          tabIndex={-1}
          aria-live="assertive"
        >
          <ErrorState
            title="Message not sent"
            message={`${errorMessage ?? 'The message could not be sent.'} Your message was not delivered. Check your connection and try again.`}
            action={
              <Button type="button" onClick={() => setStatus('idle')}>
                Back to form
              </Button>
            }
          />
        </div>
      ) : (
        <div className="contact-layout">
          <Card className="contact-card">
            <div className="contact-form__header">
              <h2 className="contact-form__title">Send a message</h2>
              <p className="contact-form__intro">
                All fields are required. We use your details only to respond to this message.
              </p>
            </div>

            {isDemoMode ? (
              <div className="contact-demo-notice" role="note">
                <Badge tone="info">Demo mode</Badge>
                <p>
                  Mock data mode is enabled. Submitting this form is simulated locally and no real
                  backend request is made.
                </p>
              </div>
            ) : null}

            <form className="contact-form" onSubmit={onSubmit} noValidate>
              <Input
                id="contact-name"
                name="name"
                label="Name"
                type="text"
                value={name}
                onChange={(event) => {
                  setName(event.target.value)
                  clearFieldError('name')
                }}
                placeholder="Ada Lovelace"
                autoComplete="name"
                maxLength={120}
                required
                disabled={submitting}
                hint="How should we address you?"
                error={fieldErrors.name}
                containerClassName="contact-field"
              />

              <Input
                id="contact-email"
                name="email"
                label="Email"
                type="email"
                inputMode="email"
                value={email}
                onChange={(event) => {
                  setEmail(event.target.value)
                  clearFieldError('email')
                }}
                placeholder="you@example.com"
                autoComplete="email"
                required
                disabled={submitting}
                hint="We will only use this address to reply to your message."
                error={fieldErrors.email}
                containerClassName="contact-field"
              />

              <div className="ui-field contact-field">
                <label className="ui-field__label" htmlFor="contact-message">
                  Message
                  <span className="ui-field__required" aria-hidden="true"> *</span>
                </label>
                <textarea
                  id="contact-message"
                  name="message"
                  className={[
                    'contact-textarea',
                    fieldErrors.message ? 'contact-textarea--error' : '',
                  ]
                    .filter(Boolean)
                    .join(' ')}
                  value={message}
                  onChange={(event) => {
                    setMessage(event.target.value)
                    clearFieldError('message')
                  }}
                  placeholder="Share the details of your question, bug report, or idea."
                  rows={7}
                  maxLength={MESSAGE_MAX_LENGTH}
                  required
                  disabled={submitting}
                  aria-invalid={fieldErrors.message ? true : undefined}
                  aria-describedby={
                    fieldErrors.message
                      ? 'contact-message-hint contact-message-error'
                      : 'contact-message-hint'
                  }
                />
                <p id="contact-message-hint" className="ui-field__hint">
                  Include steps to reproduce if you are reporting a bug.
                  <span className="contact-textarea__count">
                    {message.length}/{MESSAGE_MAX_LENGTH}
                  </span>
                </p>
                {fieldErrors.message ? (
                  <p id="contact-message-error" className="ui-field__error" role="status">
                    {fieldErrors.message}
                  </p>
                ) : null}
              </div>

              <div className="contact-form__footer">
                <p className="contact-form__required-note">
                  <span aria-hidden="true">*</span> Required field
                </p>
                <Button type="submit" isLoading={submitting}>
                  {submitting ? 'Sending…' : 'Send message'}
                </Button>
              </div>
            </form>
          </Card>

          <aside className="contact-aside" aria-label="Contact guidance">
            <Card className="contact-card">
              <h2 className="contact-aside__title">Before you send</h2>
              <ul className="contact-aside__list">
                <li className="contact-aside__item">
                  Describe the issue or question in a sentence or two.
                </li>
                <li className="contact-aside__item">
                  For bug reports, include the page and what you expected to happen.
                </li>
                <li className="contact-aside__item">
                  Do not include GitHub tokens, passwords, or other secrets.
                </li>
              </ul>
            </Card>

            <Card className="contact-card contact-aside__meta">
              <h2 className="contact-aside__title">What happens next</h2>
              <dl className="contact-aside__details">
                <div className="contact-aside__detail">
                  <dt>Review</dt>
                  <dd>The ORDO team reviews each message.</dd>
                </div>
                <div className="contact-aside__detail">
                  <dt>Response</dt>
                  <dd>We aim to reply within 3–5 business days.</dd>
                </div>
                <div className="contact-aside__detail">
                  <dt>Your data</dt>
                  <dd>Your details are used only to respond to this message.</dd>
                </div>
              </dl>
            </Card>
          </aside>
        </div>
      )}
    </section>
  )
}
