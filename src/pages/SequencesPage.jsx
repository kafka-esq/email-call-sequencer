import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Plus, GitBranch, Mail, Phone, Users, Trash2, ChevronRight, Edit3 } from 'lucide-react'
import { useStore } from '../store/index.js'
import Modal from '../components/Modal.jsx'
import ConfirmModal from '../components/ConfirmModal.jsx'

function CreateSequenceModal({ onClose }) {
  const addSequence = useStore(s => s.addSequence)
  const navigate = useNavigate()
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')

  const handleCreate = () => {
    if (!name.trim()) return
    const id = addSequence({ name: name.trim(), description: description.trim() })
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

function SequenceCard({ sequence, onDelete }) {
  const navigate = useNavigate()
  const enrollments = useStore(s => s.enrollments.filter(e => e.sequenceId === sequence.id))
  const tasks = useStore(s => s.tasks.filter(t => t.sequenceId === sequence.id))

  const emailSteps = sequence.steps.filter(s => s.type === 'email').length
  const callSteps  = sequence.steps.filter(s => s.type === 'call').length
  const activeCount = enrollments.filter(e => e.status === 'active').length
  const pendingTasks = tasks.filter(t => t.status === 'pending').length

  return (
    <div className="card p-5 hover:border-gray-700 transition-colors group">
      <div className="flex items-start justify-between gap-3">
        <div className="flex-1 min-w-0">
          <button
            className="text-left w-full"
            onClick={() => navigate(`/sequences/${sequence.id}`)}
          >
            <h3 className="font-semibold text-gray-100 group-hover:text-brand-300 transition-colors truncate">
              {sequence.name}
            </h3>
          </button>
          {sequence.description && (
            <p className="text-sm text-gray-500 mt-1 line-clamp-2">{sequence.description}</p>
          )}
          <div className="flex items-center gap-3 mt-3 flex-wrap">
            <span className="text-xs text-gray-500 flex items-center gap-1">
              <GitBranch size={12} /> {sequence.steps.length} steps
            </span>
            {emailSteps > 0 && (
              <span className="badge-email text-xs">
                <Mail size={11} /> {emailSteps} email{emailSteps !== 1 ? 's' : ''}
              </span>
            )}
            {callSteps > 0 && (
              <span className="badge-call text-xs">
                <Phone size={11} /> {callSteps} call{callSteps !== 1 ? 's' : ''}
              </span>
            )}
            <span className="text-xs text-gray-500 flex items-center gap-1">
              <Users size={12} /> {activeCount} active
            </span>
            {pendingTasks > 0 && (
              <span className="badge-pending text-xs">{pendingTasks} pending task{pendingTasks !== 1 ? 's' : ''}</span>
            )}
          </div>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            className="btn-ghost btn-icon"
            title="Edit sequence"
            onClick={() => navigate(`/sequences/${sequence.id}`)}
          >
            <Edit3 size={15} />
          </button>
          <button
            className="btn-danger btn-icon"
            title="Delete sequence"
            onClick={(e) => { e.stopPropagation(); onDelete(sequence) }}
          >
            <Trash2 size={15} />
          </button>
          <button
            className="btn-ghost btn-icon text-gray-500"
            onClick={() => navigate(`/sequences/${sequence.id}`)}
          >
            <ChevronRight size={15} />
          </button>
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

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-xl font-bold text-gray-100">Sequences</h1>
          <p className="text-sm text-gray-500 mt-0.5">
            Build multi-step email & call outreach flows
          </p>
        </div>
        <button className="btn-primary" onClick={() => setShowCreate(true)}>
          <Plus size={15} /> New Sequence
        </button>
      </div>

      {sequences.length === 0 ? (
        <div className="card p-16 text-center">
          <GitBranch size={40} className="mx-auto text-gray-700 mb-4" />
          <h3 className="text-base font-medium text-gray-400 mb-2">No sequences yet</h3>
          <p className="text-sm text-gray-600 mb-6 max-w-sm mx-auto">
            Create a sequence to start building your email and call outreach flow.
          </p>
          <button className="btn-primary mx-auto" onClick={() => setShowCreate(true)}>
            <Plus size={14} /> Create your first sequence
          </button>
        </div>
      ) : (
        <div className="grid gap-3">
          {sequences.map(seq => (
            <SequenceCard key={seq.id} sequence={seq} onDelete={setToDelete} />
          ))}
        </div>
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
