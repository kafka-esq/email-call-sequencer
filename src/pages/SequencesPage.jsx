import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Plus, GitBranch, Mail, Phone, Users, Trash2, ChevronRight, Edit3,
  Copy, Droplet, ArrowRight
} from 'lucide-react'
import { useStore } from '../store/index.js'
import Modal from '../components/Modal.jsx'
import ConfirmModal from '../components/ConfirmModal.jsx'

function CreateSequenceModal({ onClose }) {
  const addSequence = useStore(s => s.addSequence)
  const navigate = useNavigate()
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [type, setType] = useState('standard')

  const handleCreate = () => {
    if (!name.trim()) return
    const id = addSequence({ name: name.trim(), description: description.trim(), type })
    onClose()
    navigate(`/sequences/${id}`)
  }

  return (
    <Modal title="New Sequence" onClose={onClose}>
      <div className="space-y-4">
        <div>
          <label className="label">Sequence name *</label>
          <input
            className="input"
            placeholder="e.g. Cold outreach – SaaS prospects"
            value={name}
            onChange={e => setName(e.target.value)}
            autoFocus
            onKeyDown={e => e.key === 'Enter' && handleCreate()}
          />
        </div>
        <div>
          <label className="label">Description</label>
          <textarea
            className="input resize-none"
            rows={3}
            placeholder="Optional notes about this sequence…"
            value={description}
            onChange={e => setDescription(e.target.value)}
          />
        </div>
        <div>
          <label className="label">Sequence type</label>
          <div className="flex gap-3">
            <button
              className={`flex-1 card p-3 text-left transition-all ${type === 'standard' ? 'border-brand-500 bg-brand-900/20' : 'hover:border-gray-700'}`}
              onClick={() => setType('standard')}
            >
              <div className="flex items-center gap-2 mb-1">
                <GitBranch size={14} className={type === 'standard' ? 'text-brand-400' : 'text-gray-500'} />
                <span className={`text-sm font-medium ${type === 'standard' ? 'text-brand-300' : 'text-gray-300'}`}>Standard</span>
              </div>
              <p className="text-xs text-gray-500">Active prospecting with shorter intervals between steps</p>
            </button>
            <button
              className={`flex-1 card p-3 text-left transition-all ${type === 'drip' ? 'border-blue-500 bg-blue-900/20' : 'hover:border-gray-700'}`}
              onClick={() => setType('drip')}
            >
              <div className="flex items-center gap-2 mb-1">
                <Droplet size={14} className={type === 'drip' ? 'text-blue-400' : 'text-gray-500'} />
                <span className={`text-sm font-medium ${type === 'drip' ? 'text-blue-300' : 'text-gray-300'}`}>Drip</span>
              </div>
              <p className="text-xs text-gray-500">Long-horizon nurture with weeks or months between steps</p>
            </button>
          </div>
        </div>
        <div className="flex justify-end gap-3 pt-2">
          <button className="btn-secondary" onClick={onClose}>Cancel</button>
          <button className="btn-primary" onClick={handleCreate} disabled={!name.trim()}>
            <Plus size={14} /> Create Sequence
          </button>
        </div>
      </div>
    </Modal>
  )
}

function StepChips({ steps }) {
  if (steps.length === 0) return <span className="text-xs text-gray-600">No steps</span>
  return (
    <div className="flex items-center gap-0.5 overflow-x-auto py-1">
      {steps.map((step, i) => (
        <React.Fragment key={step.id}>
          {i > 0 && (
            <div className="flex items-center shrink-0 text-gray-600">
              <ArrowRight size={10} />
              {step.dayOffset > 0 && <span className="text-[9px] text-gray-600 mx-0.5">{step.dayOffset}d</span>}
            </div>
          )}
          <div className={`shrink-0 w-7 h-7 rounded-lg flex items-center justify-center ${
            step.type === 'email' ? 'bg-blue-900/40 text-blue-400' : 'bg-emerald-900/40 text-emerald-400'
          }`}>
            {step.type === 'email' ? <Mail size={11} /> : <Phone size={11} />}
          </div>
        </React.Fragment>
      ))}
    </div>
  )
}

function SequenceCard({ sequence, onDelete }) {
  const navigate = useNavigate()
  const duplicateSequence = useStore(s => s.duplicateSequence)
  const enrollments = useStore(s => s.enrollments.filter(e => e.sequenceId === sequence.id))
  const tasks = useStore(s => s.tasks.filter(t => t.sequenceId === sequence.id))

  const activeCount = enrollments.filter(e => e.status === 'active').length
  const pendingTasks = tasks.filter(t => t.status === 'pending').length

  const handleDuplicate = (e) => {
    e.stopPropagation()
    const newId = duplicateSequence(sequence.id)
    if (newId) navigate(`/sequences/${newId}`)
  }

  return (
    <div className="card p-5 hover:border-gray-700 transition-colors group">
      <div className="flex items-start justify-between gap-3">
        <div className="flex-1 min-w-0">
          <button className="text-left w-full" onClick={() => navigate(`/sequences/${sequence.id}`)}>
            <div className="flex items-center gap-2">
              <h3 className="font-semibold text-gray-100 group-hover:text-brand-300 transition-colors truncate">
                {sequence.name}
              </h3>
              {sequence.type === 'drip' && (
                <span className="badge bg-blue-900/40 text-blue-300 text-xs"><Droplet size={10} /> Drip</span>
              )}
            </div>
          </button>
          {sequence.description && (
            <p className="text-sm text-gray-500 mt-1 line-clamp-2">{sequence.description}</p>
          )}
          <div className="mt-2"><StepChips steps={sequence.steps} /></div>
          <div className="flex items-center gap-3 mt-2 flex-wrap">
            <span className="text-xs text-gray-500 flex items-center gap-1"><GitBranch size={12} /> {sequence.steps.length} steps</span>
            <span className="text-xs text-gray-500 flex items-center gap-1"><Users size={12} /> {activeCount} active</span>
            {pendingTasks > 0 && <span className="badge-pending text-xs">{pendingTasks} pending task{pendingTasks !== 1 ? 's' : ''}</span>}
          </div>
        </div>
        <div className="flex items-center gap-1 shrink-0">
          <button className="btn-ghost btn-icon" title="Edit" onClick={() => navigate(`/sequences/${sequence.id}`)}><Edit3 size={15} /></button>
          <button className="btn-ghost btn-icon text-gray-500" title="Duplicate" onClick={handleDuplicate}><Copy size={15} /></button>
          <button className="btn-danger btn-icon" title="Delete" onClick={(e) => { e.stopPropagation(); onDelete(sequence) }}><Trash2 size={15} /></button>
          <button className="btn-ghost btn-icon text-gray-500" onClick={() => navigate(`/sequences/${sequence.id}`)}><ChevronRight size={15} /></button>
        </div>
      </div>
    </div>
  )
}

export default function SequencesPage() {
  const sequences = useStore(s => s.sequences)
  const deleteSequence = useStore(s => s.deleteSequence)
  const [showCreate, setShowCreate] = useState(false)
  const [toDelete, setToDelete] = useState(null)

  const standardSequences = sequences.filter(s => s.type !== 'drip' && s.isMaster !== false)
  const dripSequences = sequences.filter(s => s.type === 'drip')

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-xl font-bold text-gray-100">Sequences</h1>
          <p className="text-sm text-gray-500 mt-0.5">Build multi-step email & call outreach flows</p>
        </div>
        <button className="btn-primary" onClick={() => setShowCreate(true)}><Plus size={15} /> New Sequence</button>
      </div>

      {sequences.length === 0 ? (
        <div className="card p-16 text-center">
          <GitBranch size={40} className="mx-auto text-gray-700 mb-4" />
          <h3 className="text-base font-medium text-gray-400 mb-2">No sequences yet</h3>
          <p className="text-sm text-gray-600 mb-6 max-w-sm mx-auto">Create a sequence to start building your email and call outreach flow.</p>
          <button className="btn-primary mx-auto" onClick={() => setShowCreate(true)}><Plus size={14} /> Create your first sequence</button>
        </div>
      ) : (
        <>
          {standardSequences.length > 0 && (
            <div className="mb-6">
              {dripSequences.length > 0 && <h2 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-3">Standard Sequences</h2>}
              <div className="grid gap-3">{standardSequences.map(seq => <SequenceCard key={seq.id} sequence={seq} onDelete={setToDelete} />)}</div>
            </div>
          )}
          {dripSequences.length > 0 && (
            <div>
              <h2 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-3 flex items-center gap-1.5">
                <Droplet size={12} className="text-blue-400" /> Drip Sequences
              </h2>
              <div className="grid gap-3">{dripSequences.map(seq => <SequenceCard key={seq.id} sequence={seq} onDelete={setToDelete} />)}</div>
            </div>
          )}
        </>
      )}

      {showCreate && <CreateSequenceModal onClose={() => setShowCreate(false)} />}
      {toDelete && (
        <ConfirmModal
          title="Delete Sequence"
          message={`Delete "${toDelete.name}"? This will also remove all enrollments and tasks associated with it.`}
          confirmLabel="Delete"
          danger
          onConfirm={() => deleteSequence(toDelete.id)}
          onClose={() => setToDelete(null)}
        />
      )}
    </div>
  )
}
