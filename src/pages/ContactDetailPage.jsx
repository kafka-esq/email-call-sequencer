import React, { useState, useMemo } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import {
  ArrowLeft, User, Mail, Phone, Building, Edit3, Save, Plus,
  Ban, XCircle, GitBranch, Clock, CheckCircle, SkipForward,
  AlertCircle, Trash2, Tag
} from 'lucide-react'
import { useStore } from '../store/index.js'
import { formatScheduledDate, isOverdue, isDueToday } from '../utils/scheduling.js'
import JourneyMap from '../components/JourneyMap.jsx'
import ConfirmModal from '../components/ConfirmModal.jsx'

const STATUS_COLORS = {
  active: 'text-emerald-400 bg-emerald-900/30',
  drip: 'text-blue-400 bg-blue-900/30',
  DNC: 'text-red-400 bg-red-900/30',
  unsubscribed: 'text-gray-400 bg-gray-800',
}

export default function ContactDetailPage() {
  const { email } = useParams()
  const decodedEmail = decodeURIComponent(email)
  const navigate = useNavigate()

  const contact = useStore(s => s.contacts.find(c => c.email === decodedEmail))
  const sequences = useStore(s => s.sequences)
  const enrollments = useStore(s => s.enrollments.filter(e => e.email === decodedEmail))
  const tasks = useStore(s => s.tasks.filter(t => enrollments.some(e => e.id === t.enrollmentId)))
  const outcomes = useStore(s => s.outcomes)
  const updateContact = useStore(s => s.updateContact)
  const markContactDNC = useStore(s => s.markContactDNC)
  const markContactUnsubscribed = useStore(s => s.markContactUnsubscribed)

  const [editing, setEditing] = useState(false)
  const [form, setForm] = useState({})
  const [showAddPlaceholder, setShowAddPlaceholder] = useState(false)
  const [newPKey, setNewPKey] = useState('')
  const [newPVal, setNewPVal] = useState('')
  const [confirmDNC, setConfirmDNC] = useState(false)
  const [confirmUnsub, setConfirmUnsub] = useState(false)

  if (!contact) {
    return (
      <div className="text-center py-24 text-gray-500">
        <p className="mb-4">Contact not found.</p>
        <button className="btn-secondary" onClick={() => navigate('/contacts')}>
          <ArrowLeft size={14} /> Back to Contacts
        </button>
      </div>
    )
  }

  const displayName = [contact.firstName, contact.lastName].filter(Boolean).join(' ') || contact.email
  const currentSeq = contact.currentSequenceId ? sequences.find(s => s.id === contact.currentSequenceId) : null

  const startEdit = () => {
    setForm({
      firstName: contact.firstName,
      lastName: contact.lastName,
      company: contact.company,
      phone: contact.phone,
    })
    setEditing(true)
  }

  const saveEdit = () => {
    updateContact(contact.email, {
      firstName: form.firstName,
      lastName: form.lastName,
      company: form.company,
      phone: form.phone,
    })
    setEditing(false)
  }

  const addPlaceholder = () => {
    if (!newPKey.trim()) return
    updateContact(contact.email, {
      placeholders: { ...contact.placeholders, [newPKey.trim()]: newPVal.trim() },
    })
    setNewPKey('')
    setNewPVal('')
    setShowAddPlaceholder(false)
  }

  const removePlaceholder = (key) => {
    const p = { ...contact.placeholders }
    delete p[key]
    updateContact(contact.email, { placeholders: p })
  }

  const pendingTasks = tasks.filter(t => t.status === 'pending')
  const completedTasks = tasks.filter(t => t.status === 'completed')

  return (
    <div className="max-w-4xl mx-auto">
      <button className="btn-ghost btn-sm mb-5 text-gray-500 pl-0" onClick={() => navigate('/contacts')}>
        <ArrowLeft size={14} /> All Contacts
      </button>

      {/* Header */}
      <div className="card p-6 mb-6">
        <div className="flex items-start gap-4">
          <div className="shrink-0 w-14 h-14 rounded-full bg-gray-800 flex items-center justify-center text-gray-400">
            <User size={24} />
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-3 mb-1">
              <h1 className="text-xl font-bold text-gray-100">{displayName}</h1>
              <span className={`badge text-xs ${STATUS_COLORS[contact.status] || ''}`}>
                {contact.status}
              </span>
            </div>
            {editing ? (
              <div className="space-y-3 mt-3">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="label">First name</label>
                    <input className="input" value={form.firstName} onChange={e => setForm(f => ({ ...f, firstName: e.target.value }))} />
                  </div>
                  <div>
                    <label className="label">Last name</label>
                    <input className="input" value={form.lastName} onChange={e => setForm(f => ({ ...f, lastName: e.target.value }))} />
                  </div>
                </div>
                <div>
                  <label className="label">Company</label>
                  <input className="input" value={form.company} onChange={e => setForm(f => ({ ...f, company: e.target.value }))} />
                </div>
                <div>
                  <label className="label">Phone</label>
                  <input className="input" value={form.phone} onChange={e => setForm(f => ({ ...f, phone: e.target.value }))} />
                </div>
                <div className="flex gap-2">
                  <button className="btn-primary btn-sm" onClick={saveEdit}><Save size={13} /> Save</button>
                  <button className="btn-secondary btn-sm" onClick={() => setEditing(false)}>Cancel</button>
                </div>
              </div>
            ) : (
              <div className="space-y-1 text-sm text-gray-400">
                <div className="flex items-center gap-2"><Mail size={13} /> {contact.email}</div>
                {contact.phone && <div className="flex items-center gap-2"><Phone size={13} /> {contact.phone}</div>}
                {contact.company && <div className="flex items-center gap-2"><Building size={13} /> {contact.company}</div>}
              </div>
            )}
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {!editing && (
              <button className="btn-secondary btn-sm" onClick={startEdit}>
                <Edit3 size={13} /> Edit
              </button>
            )}
            {contact.status === 'active' && (
              <>
                <button className="btn-danger btn-sm" onClick={() => setConfirmDNC(true)}>
                  <Ban size={13} /> DNC
                </button>
                <button className="btn-ghost btn-sm text-gray-500" onClick={() => setConfirmUnsub(true)}>
                  <XCircle size={13} /> Unsubscribe
                </button>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Sequence Status */}
      <div className="card p-5 mb-6">
        <h2 className="text-sm font-semibold text-gray-300 uppercase tracking-wider mb-3">Sequence Status</h2>
        {currentSeq ? (
          <div className="flex items-center gap-3">
            <GitBranch size={15} className="text-brand-400" />
            <div>
              <span className="text-sm font-medium text-gray-200">{currentSeq.name}</span>
              <span className="text-xs text-gray-500 ml-2">Step {(contact.currentStepIndex || 0) + 1} of {currentSeq.steps.length}</span>
            </div>
            <div className="ml-auto text-xs text-gray-500">
              {pendingTasks.length} pending tasks
            </div>
          </div>
        ) : (
          <p className="text-sm text-gray-500">Not currently in any sequence</p>
        )}
      </div>

      {/* Placeholders / Tags */}
      <div className="card p-5 mb-6">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-sm font-semibold text-gray-300 uppercase tracking-wider">Placeholders & Tags</h2>
          <button className="btn-ghost btn-sm text-gray-400" onClick={() => setShowAddPlaceholder(true)}>
            <Plus size={13} /> Add
          </button>
        </div>
        {Object.keys(contact.placeholders || {}).length > 0 ? (
          <div className="flex flex-wrap gap-2">
            {Object.entries(contact.placeholders || {}).map(([k, v]) => (
              <div key={k} className="badge bg-gray-800 text-gray-300 flex items-center gap-1.5 px-3 py-1">
                <Tag size={10} className="text-brand-400" />
                <span className="font-medium">{k}:</span> {v || <span className="text-gray-600 italic">empty</span>}
                <button
                  className="ml-1 text-gray-600 hover:text-red-400 transition-colors"
                  onClick={() => removePlaceholder(k)}
                >
                  <Trash2 size={10} />
                </button>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-sm text-gray-600">No custom placeholders set</p>
        )}

        {showAddPlaceholder && (
          <div className="mt-3 flex items-end gap-2 p-3 bg-gray-800/50 rounded-lg">
            <div className="flex-1">
              <label className="label">Key</label>
              <input className="input" placeholder="e.g. role" value={newPKey} onChange={e => setNewPKey(e.target.value)} />
            </div>
            <div className="flex-1">
              <label className="label">Value</label>
              <input className="input" placeholder="e.g. CTO" value={newPVal} onChange={e => setNewPVal(e.target.value)} />
            </div>
            <button className="btn-primary btn-sm" onClick={addPlaceholder}>Add</button>
            <button className="btn-secondary btn-sm" onClick={() => setShowAddPlaceholder(false)}>Cancel</button>
          </div>
        )}
      </div>

      {/* Journey Map */}
      <div className="card p-5 mb-6">
        <h2 className="text-sm font-semibold text-gray-300 uppercase tracking-wider mb-3">Journey Map</h2>
        <JourneyMap contact={contact} enrollments={enrollments} tasks={tasks} sequences={sequences} outcomes={outcomes} />
      </div>

      {/* Task History */}
      <div className="card p-5">
        <h2 className="text-sm font-semibold text-gray-300 uppercase tracking-wider mb-3">
          Task History ({tasks.length})
        </h2>
        {tasks.length === 0 ? (
          <p className="text-sm text-gray-600">No tasks yet</p>
        ) : (
          <div className="space-y-1">
            {tasks.sort((a, b) => new Date(a.scheduledDate) - new Date(b.scheduledDate)).map(task => {
              const enrollment = enrollments.find(e => e.id === task.enrollmentId)
              const sequence = sequences.find(s => s.id === task.sequenceId)
              const step = sequence?.steps.find(st => st.id === task.stepId)
              const outcome = task.outcomeId ? outcomes.find(o => o.id === task.outcomeId) : null
              const overdue = task.status === 'pending' && isOverdue(task.scheduledDate)
              const today = task.status === 'pending' && isDueToday(task.scheduledDate)

              return (
                <div key={task.id} className={`flex items-center gap-3 text-xs py-2 px-3 rounded-lg ${
                  task.status === 'completed' ? 'text-gray-500' :
                  task.status === 'skipped' || task.status === 'cancelled' ? 'text-gray-600 line-through' :
                  overdue ? 'text-red-400 bg-red-900/10' :
                  today ? 'text-amber-300 bg-amber-900/10' :
                  'text-gray-400'
                }`}>
                  {task.status === 'completed' ? <CheckCircle size={12} className="text-emerald-500 shrink-0" /> :
                   task.status === 'skipped' || task.status === 'cancelled' ? <SkipForward size={12} className="shrink-0" /> :
                   <Clock size={12} className="shrink-0" />}
                  <span className={`w-12 font-medium ${task.type === 'email' ? 'text-blue-400' : 'text-emerald-400'}`}>
                    {task.type === 'email' ? 'Email' : 'Call'}
                  </span>
                  <span className="text-gray-500">{sequence?.name}</span>
                  <span>{formatScheduledDate(task.scheduledDate)}</span>
                  {outcome && (
                    <span className="badge px-2 py-0.5" style={{ backgroundColor: outcome.colorCode + '20', color: outcome.colorCode }}>
                      {outcome.label}
                    </span>
                  )}
                  {task.outcomeNote && <span className="text-gray-600 italic truncate max-w-xs">{task.outcomeNote}</span>}
                </div>
              )
            })}
          </div>
        )}
      </div>

      {confirmDNC && (
        <ConfirmModal
          title="Mark as Do Not Contact"
          message={`Mark ${contact.email} as DNC? They will be removed from all active sequences.`}
          confirmLabel="Mark DNC"
          danger
          onConfirm={() => markContactDNC(contact.email)}
          onClose={() => setConfirmDNC(false)}
        />
      )}
      {confirmUnsub && (
        <ConfirmModal
          title="Unsubscribe Contact"
          message={`Unsubscribe ${contact.email}? They will be removed from all sequences and prevented from future enrollment.`}
          confirmLabel="Unsubscribe"
          danger
          onConfirm={() => markContactUnsubscribed(contact.email)}
          onClose={() => setConfirmUnsub(false)}
        />
      )}
    </div>
  )
}
