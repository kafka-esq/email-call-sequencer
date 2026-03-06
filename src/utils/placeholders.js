/**
 * Extract all {{placeholder}} tokens from a string.
 */
export function extractPlaceholders(text = '') {
  const matches = text.match(/\{\{([^}]+)\}\}/g) || []
  return [...new Set(matches.map(m => m.slice(2, -2).trim()))]
}

/**
 * Standard fields that map to known contact properties.
 */
export const STANDARD_FIELD_MAP = {
  first_name: 'firstName',
  firstname: 'firstName',
  last_name: 'lastName',
  lastname: 'lastName',
  email: 'email',
  phone: 'phone',
  business: 'business',
  company: 'business',
  name: 'firstName', // fallback: treat {{name}} as first name
}

/**
 * Given a sequence, return the set of placeholders used across all steps.
 * Returns { standard: Set<string>, custom: Set<string> }
 * where standard keys map to contact fields and custom are free-form.
 */
export function getSequencePlaceholders(sequence) {
  const all = new Set()
  for (const step of sequence.steps) {
    if (step.type === 'email') {
      extractPlaceholders(step.subject).forEach(p => all.add(p))
      extractPlaceholders(step.body).forEach(p => all.add(p))
    } else if (step.type === 'call') {
      extractPlaceholders(step.script).forEach(p => all.add(p))
    }
  }

  const standard = new Set()
  const custom = new Set()
  for (const p of all) {
    if (STANDARD_FIELD_MAP[p.toLowerCase()] !== undefined) {
      standard.add(p.toLowerCase())
    } else {
      custom.add(p)
    }
  }
  return { standard, custom, all }
}

/**
 * Determine which contact form fields are required for an enrollment.
 * Always offers first_name, last_name, email, phone, business as optional
 * unless the sequence uses them (makes them required).
 */
export function getRequiredContactFields(sequence) {
  const { standard, custom } = getSequencePlaceholders(sequence)
  const hasEmail = sequence.steps.some(s => s.type === 'email')
  const hasCall = sequence.steps.some(s => s.type === 'call')

  return {
    firstName: standard.has('first_name') || standard.has('firstname') || standard.has('name'),
    lastName: standard.has('last_name') || standard.has('lastname'),
    email: hasEmail || standard.has('email'),
    phone: hasCall || standard.has('phone'),
    business: standard.has('business') || standard.has('company'),
    customPlaceholders: [...custom],
  }
}

/**
 * Replace all {{placeholder}} tokens in a string with contact values.
 */
export function resolvePlaceholders(text = '', contact) {
  return text.replace(/\{\{([^}]+)\}\}/g, (match, key) => {
    const k = key.trim()
    const standardField = STANDARD_FIELD_MAP[k.toLowerCase()]
    if (standardField && contact[standardField]) return contact[standardField]
    if (contact.customFields?.[k]) return contact.customFields[k]
    return match // leave unreplaced if missing
  })
}
