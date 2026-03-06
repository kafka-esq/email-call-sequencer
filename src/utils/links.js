import { resolvePlaceholders } from './placeholders.js'

/**
 * Build a mailto: URL for an email step + contact.
 */
export function buildMailtoLink(step, contact) {
  const email = contact.email || ''
  const subject = encodeURIComponent(resolvePlaceholders(step.subject || '', contact))
  const body = encodeURIComponent(resolvePlaceholders(step.body || '', contact))
  return `mailto:${email}?subject=${subject}&body=${body}`
}

/**
 * Build a tel: URL for a call step + contact.
 */
export function buildTelLink(contact) {
  const raw = (contact.phone || '').replace(/[^+\d]/g, '')
  return `tel:${raw}`
}

/**
 * Display-friendly phone number (unmodified from stored value).
 */
export function displayPhone(contact) {
  return contact.phone || ''
}

/**
 * Preview the resolved subject for display in the task list.
 */
export function previewSubject(step, contact) {
  return resolvePlaceholders(step.subject || '', contact)
}

/**
 * Preview the resolved body (truncated) for display.
 */
export function previewBody(step, contact, maxLen = 200) {
  const full = resolvePlaceholders(step.body || '', contact)
  return full.length > maxLen ? full.slice(0, maxLen) + '…' : full
}

/**
 * Preview the resolved call script for display.
 */
export function previewScript(step, contact) {
  return resolvePlaceholders(step.script || '', contact)
}
