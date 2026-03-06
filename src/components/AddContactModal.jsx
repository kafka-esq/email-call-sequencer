import React, { useState } from 'react'
import { UserPlus, Calendar, Info } from 'lucide-react'
import Modal from './Modal.jsx'
import { useStore } from '../store/index.js'
import { getRequiredContactFields } from '../utils/placeholders.js'
import { format, addDays } from 'date-fns'

function FieldRow({ label, required, children }) {
  return (
    <div>
      <label className="label">
        {label}
        {required
          ? <span className="ml-1 text-red-400 text-xs">(required by sequence)</span>
          : <span className="ml-1 text-gray-600 text-xs">(optional)</span>
        }
      </label>
      {children}
    </div>
  )
}

export default function AddContactModal({ sequence, onClose }) {
  const enrollContact = useStore(s => s.enrollContact)
  const required = getRequiredContactFields(sequence)

  const [form, setForm] = useState({
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    business: '',
    notes: '',
    customFields: Object.fromEntries(required.customPlaceholders.map(p => [p, ''])),
    startDate: format(new Date(), 'yyyy-MM-dd'),
  })
  const [error, setError] = useState('')

  const up = (field, val) => setForm(f => ({ ...f, [field]: val }))
  const upCustom = (key, val) =>
    setForm(f => ({ ...f, customFields: { ...f.customFields, [key]: val } }))

  const validate = () => {
    if (required.email && !form.email.trim()) return 'Email is required for this sequence.'
    if (required.phone && !form.phone.trim()) return 'Phone number is required for this sequence.'
    if (required.firstName && !form.firstName.trim()) return 'First name is required.'
    if (required.lastName && !form.lastName.trim()) return 'Last name is required.'
    if (required.business && !form.business.trim()) return 'Business/company is required.'
    for (const p of required.customPlaceholders) {
      if (!form.customFields[p]?.trim()) return `"${p}" placeholder value is required.`
    }
    if (!form.email.trim() && !form.phone.trim()) {
      return 'Please provide at least an email or phone number.'
    }
    return ''
  }

  const handleAdd = () => {
    const err = validate()
    if (err) { setError(err); return }
    enrollContact(sequence.id, {
      firstName: form.firstName.trim(),
      lastName: form.lastName.trim(),
      email: form.email.trim(),
      phone: form.phone.trim(),
      business: form.business.trim(),
      notes: form.notes.trim(),
      customFields: form.customFields,
    }, form.startDate)
    onClose()
  }

  return (
    <Modal title="Add Contact to Sequence" onClose={onClose} size="lg">
      <div className="space-y-4">
        {/* Sequence context hint */}
        <div className="flex items-start gap-2 p-3 bg-brand-900/20 rounded-lg text-xs text-brand-300 border border-brand-800/40">
          <Info size={13} className="shrink-0 mt-0.5" />
          <div>
            <strong>{sequence.name}</strong> — fields marked{' '}
            <span className="text-red-400">"required by sequence"</span> are used in a placeholder
            or step and must be filled in.
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <FieldRow label="First name" required={required.firstName}>
            <input className="input" placeholder="Jane" value={form.firstName} onChange={e => up('firstName', e.target.value)} />
          </FieldRow>
          <FieldRow label="Last name" required={required.lastName}>
            <input className="input" placeholder="Smith" value={form.lastName} onChange={e => up('lastName', e.target.value)} />
          </FieldRow>
        </div>

        <FieldRow label="Email address" required={required.email}>
          <input className="input" type="email" placeholder="jane@company.com" value={form.email} onChange={e => up('email', e.target.value)} />
        </FieldRow>

        <FieldRow label="Phone number" required={required.phone}>
          <input className="input" type="tel" placeholder="+1 555 000 0000" value={form.phone} onChange={e => up('phone', e.target.value)} />
        </FieldRow>

        <FieldRow label="Business / Company" required={required.business}>
          <input className="input" placeholder="Acme Corp" value={form.business} onChange={e => up('business', e.target.value)} />
        </FieldRow>

        {/* Custom placeholders */}
        {required.customPlaceholders.length > 0 && (
          <div className="space-y-3 pt-2 border-t border-gray-800">
            <p className="text-xs text-gray-500 font-medium uppercase tracking-wider">Custom Placeholders</p>
            {required.customPlaceholders.map(p => (
              <FieldRow key={p} label={`{{${p}}}`} required>
                <input
                  className="input"
                  placeholder={`Value for {{${p}}}`}
                  value={form.customFields[p] || ''}
                  onChange={e => upCustom(p, e.target.value)}
                />
              </FieldRow>
            ))}
          </div>
        )}

        {/* Start date */}
        <div className="pt-2 border-t border-gray-800">
          <label className="label flex items-center gap-1">
            <Calendar size={11} /> Sequence start date
            <span className="text-gray-600 ml-1">(first step timing is relative to this)</span>
          </label>
          <input
            className="input"
            type="date"
            value={form.startDate}
            onChange={e => up('startDate', e.target.value)}
          />
        </div>

        <FieldRow label="Notes" required={false}>
          <textarea
            className="input resize-none"
            rows={2}
            placeholder="Internal notes about this contact…"
            value={form.notes}
            onChange={e => up('notes', e.target.value)}
          />
        </FieldRow>

        {error && (
          <p className="text-sm text-red-400 flex items-center gap-1.5">
            <Info size={13} /> {error}
          </p>
        )}

        <div className="flex justify-end gap-3 pt-2">
          <button className="btn-secondary" onClick={onClose}>Cancel</button>
          <button className="btn-primary" onClick={handleAdd}>
            <UserPlus size={14} /> Enroll Contact
          </button>
        </div>
      </div>
    </Modal>
  )
}
