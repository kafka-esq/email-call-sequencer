import React, { useState, useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  User, Users, Search, Plus, Filter, Mail, Phone, Building,
  ChevronRight, Trash2, AlertCircle, Ban, XCircle, GitBranch
} from 'lucide-react'
import { useStore } from '../store/index.js'
import Modal from '../components/Modal.jsx'
import ConfirmModal from '../components/ConfirmModal.jsx'

const STATUS_COLORS = {
  active: 'text-emerald-400 bg-emerald-900/30',
  drip: 'text-blue-400 bg-blue-900/30',
  DNC: 'text-red-400 bg-red-900/30',
  unsubscribed: 'text-gray-400 bg-gray-800',
}

function AddContactModal({ onClose }) {
  const addContact = useStore(s => s.addContact)
  const contacts = useStore(s => s.contacts)
  const [form, setForm] = useState({ email: '', firstName: '', lastName: '', company: '', phone: '' })
  const [error, setError] = useState('')

  const up = (k, v) => setForm(f => ({ ...f, [k]: v }))

  const handleAdd = () => {
    if (!form.email.trim()) { setError('Email is required.'); return }
    if (contacts.find(c => c.email === form.email.trim())) { setError('Contact with this email already exists.'); return }
    addContact({
      email: form.email.trim(),
      firstName: form.firstName.trim(),
      lastName: form.lastName.trim(),
      company: form.company.trim(),
      phone: form.phone.trim(),
    })
    onClose()
  }

  return (
    <Modal title="Add Contact" onClose={onClose}>
      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="label">First name</label>
            <input className="input" placeholder="Jane" value={form.firstName} onChange={e => up('firstName', e.target.value)} />
          </div>
          <div>
            <label className="label">Last name</label>
            <input className="input" placeholder="Smith" value={form.lastName} onChange={e => up('lastName', e.target.value)} />
          </div>
        </div>
        <div>
          <label className="label">Email *</label>
          <input className="input" type="email" placeholder="jane@company.com" value={form.email} onChange={e => up('email', e.target.value)} autoFocus />
        </div>
        <div>
          <label className="label">Phone</label>
          <input className="input" type="tel" placeholder="+1 555 000 0000" value={form.phone} onChange={e => up('phone', e.target.value)} />
        </div>
        <div>
          <label className="label">Company</label>
          <input className="input" placeholder="Acme Corp" value={form.company} onChange={e => up('company', e.target.value)} />
        </div>
        {error && <p className="text-sm text-red-400 flex items-center gap-1"><AlertCircle size={13} /> {error}</p>}
        <div className="flex justify-end gap-3 pt-2">
          <button className="btn-secondary" onClick={onClose}>Cancel</button>
          <button className="btn-primary" onClick={handleAdd}><Plus size={14} /> Add Contact</button>
        </div>
      </div>
    </Modal>
  )
}

export default function ContactsPage() {
  const contacts = useStore(s => s.contacts)
  const sequences = useStore(s => s.sequences)
  const enrollments = useStore(s => s.enrollments)
  const deleteContact = useStore(s => s.deleteContact)
  const markContactDNC = useStore(s => s.markContactDNC)
  const markContactUnsubscribed = useStore(s => s.markContactUnsubscribed)
  const navigate = useNavigate()

  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [showAdd, setShowAdd] = useState(false)
  const [toDelete, setToDelete] = useState(null)
  const [toDNC, setToDNC] = useState(null)

  const filtered = useMemo(() => {
    let list = contacts
    if (statusFilter !== 'all') list = list.filter(c => c.status === statusFilter)
    if (search.trim()) {
      const q = search.toLowerCase()
      list = list.filter(c =>
        c.email?.toLowerCase().includes(q) ||
        c.firstName?.toLowerCase().includes(q) ||
        c.lastName?.toLowerCase().includes(q) ||
        c.company?.toLowerCase().includes(q)
      )
    }
    return list.sort((a, b) => (a.lastName || a.email).localeCompare(b.lastName || b.email))
  }, [contacts, search, statusFilter])

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-xl font-bold text-gray-100">Contacts</h1>
          <p className="text-sm text-gray-500 mt-0.5">{contacts.length} total contacts</p>
        </div>
        <button className="btn-primary" onClick={() => setShowAdd(true)}>
          <Plus size={15} /> Add Contact
        </button>
      </div>

      {/* Filters */}
      <div className="card p-3 mb-4 flex flex-wrap items-center gap-3">
        <Search size={14} className="text-gray-500 shrink-0" />
        <input
          className="input max-w-xs text-sm py-1.5"
          placeholder="Search contacts..."
          value={search}
          onChange={e => setSearch(e.target.value)}
        />
        <div className="w-px h-5 bg-gray-700 shrink-0" />
        <div className="flex items-center gap-1">
          {['all', 'active', 'drip', 'DNC', 'unsubscribed'].map(s => (
            <button
              key={s}
              className={`btn-sm rounded-md text-xs px-2.5 py-1 capitalize ${statusFilter === s ? 'bg-brand-700 text-brand-100' : 'btn-ghost text-gray-400'}`}
              onClick={() => setStatusFilter(s)}
            >
              {s === 'all' ? 'All' : s}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="card p-16 text-center">
          <Users size={40} className="mx-auto text-gray-700 mb-4" />
          <h3 className="text-base font-medium text-gray-400 mb-2">
            {contacts.length === 0 ? 'No contacts yet' : 'No contacts match'}
          </h3>
          <p className="text-sm text-gray-600 mb-6 max-w-sm mx-auto">
            {contacts.length === 0
              ? 'Add contacts manually or enroll them through a sequence.'
              : 'Try adjusting your search or filters.'}
          </p>
          {contacts.length === 0 && (
            <button className="btn-primary mx-auto" onClick={() => setShowAdd(true)}>
              <Plus size={14} /> Add your first contact
            </button>
          )}
        </div>
      ) : (
        <div className="card overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-gray-800/50 text-gray-400 text-xs uppercase tracking-wider">
              <tr>
                <th className="px-4 py-3 text-left font-medium">Name</th>
                <th className="px-4 py-3 text-left font-medium">Email</th>
                <th className="px-4 py-3 text-left font-medium">Company</th>
                <th className="px-4 py-3 text-left font-medium">Sequence</th>
                <th className="px-4 py-3 text-left font-medium">Status</th>
                <th className="px-4 py-3 text-right font-medium">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-800">
              {filtered.map(contact => {
                const seq = contact.currentSequenceId
                  ? sequences.find(s => s.id === contact.currentSequenceId)
                  : null
                const displayName = [contact.firstName, contact.lastName].filter(Boolean).join(' ') || '—'
                return (
                  <tr
                    key={contact.email}
                    className="hover:bg-gray-800/30 cursor-pointer transition-colors"
                    onClick={() => navigate(`/contacts/${encodeURIComponent(contact.email)}`)}
                  >
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <div className="shrink-0 w-7 h-7 rounded-full bg-gray-800 flex items-center justify-center text-gray-400">
                          <User size={12} />
                        </div>
                        <span className="font-medium text-gray-200">{displayName}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-gray-400">{contact.email}</td>
                    <td className="px-4 py-3 text-gray-400">
                      {contact.company && (
                        <span className="flex items-center gap-1"><Building size={11} /> {contact.company}</span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      {seq ? (
                        <span className="text-xs text-brand-400 flex items-center gap-1">
                          <GitBranch size={11} /> {seq.name}
                        </span>
                      ) : (
                        <span className="text-xs text-gray-600">—</span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <span className={`badge text-xs ${STATUS_COLORS[contact.status] || ''}`}>
                        {contact.status}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-1 justify-end" onClick={e => e.stopPropagation()}>
                        {contact.status === 'active' && (
                          <button
                            className="btn-ghost btn-icon text-red-500"
                            title="Mark DNC"
                            onClick={() => setToDNC(contact)}
                          >
                            <Ban size={13} />
                          </button>
                        )}
                        <button
                          className="btn-danger btn-icon"
                          title="Delete contact"
                          onClick={() => setToDelete(contact)}
                        >
                          <Trash2 size={13} />
                        </button>
                        <button
                          className="btn-ghost btn-icon text-gray-500"
                          onClick={() => navigate(`/contacts/${encodeURIComponent(contact.email)}`)}
                        >
                          <ChevronRight size={13} />
                        </button>
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}

      {showAdd && <AddContactModal onClose={() => setShowAdd(false)} />}

      {toDelete && (
        <ConfirmModal
          title="Delete Contact"
          message={`Delete ${toDelete.email}? This will remove them from all sequences.`}
          confirmLabel="Delete"
          danger
          onConfirm={() => deleteContact(toDelete.email)}
          onClose={() => setToDelete(null)}
        />
      )}

      {toDNC && (
        <ConfirmModal
          title="Mark as Do Not Contact"
          message={`Mark ${toDNC.email} as DNC? They will be removed from all active sequences and cannot be enrolled again without manual override.`}
          confirmLabel="Mark DNC"
          danger
          onConfirm={() => markContactDNC(toDNC.email)}
          onClose={() => setToDNC(null)}
        />
      )}
    </div>
  )
}
