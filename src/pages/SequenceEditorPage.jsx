import React, { useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import {
  ArrowLeft, Plus, Trash2, Mail, Phone, GripVertical,
  ChevronDown, ChevronUp, Users, UserPlus, Upload,
  AlertCircle, Save, Eye, EyeOff, Clock, Droplet,
  ToggleLeft, ToggleRight
} from 'lucide-react'
import { useStore } from '../store/index.js'
import { getSequencePlaceholders } from '../utils/placeholders.js'
import AddContactModal from '../components/AddContactModal.jsx'
import CSVImportModal from '../components/CSVImportModal.jsx'
import EnrollmentRow from '../components/EnrollmentRow.jsx'

// ── Step Editor ───────────────────────────────────────────────────────────────

function StepEditor({ step, index, total, sequenceId, onMoveUp, onMoveDown }) {
  const updateStep = useStore(s => s.updateStep)
  const deleteStep = useStore(s => s.deleteStep)
  const [collapsed, setCollapsed] = useState(false)

  const up = patch => updateStep(sequenceId, step.id, patch)

  const dayLabel = step.dayOffset === 0
    ? 'Same day as previous'
    : `${step.dayOffset} ${step.dayType} day${step.dayOffset !== 1 ? 's' : ''} after previous`

  return (
    <div className="card border-l-4 border-l-transparent hover:border-l-brand-600 transition-all">
      <div className="flex items-center gap-3 px-4 py-3">
        <div className="text-gray-600 cursor-grab active:cursor-grabbing shrink-0"><GripVertical size={16} /></div>
        <div className={`shrink-0 w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold ${
          step.type === 'email' ? 'bg-blue-900/50 text-blue-300' : 'bg-emerald-900/50 text-emerald-300'
        }`}>
          {step.type === 'email' ? <Mail size={11} /> : <Phone size={11} />}
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <span className="text-sm font-medium text-gray-200">Step {index + 1}</span>
            <span className={step.type === 'email' ? 'badge-email' : 'badge-call'}>{step.type}</span>
            {step.type === 'email' && step.isNewChain === false && (
              <span className="badge bg-gray-800 text-gray-400 text-xs">reply chain</span>
            )}
          </div>
          <p className="text-xs text-gray-500 truncate">{dayLabel}</p>
        </div>
        <div className="flex items-center gap-1 shrink-0">
          <button className="btn-ghost btn-icon text-gray-600 disabled:opacity-30" onClick={onMoveUp} disabled={index === 0} title="Move up"><ChevronUp size={15} /></button>
          <button className="btn-ghost btn-icon text-gray-600 disabled:opacity-30" onClick={onMoveDown} disabled={index === total - 1} title="Move down"><ChevronDown size={15} /></button>
          <button className="btn-ghost btn-icon text-gray-500" onClick={() => setCollapsed(c => !c)} title={collapsed ? 'Expand' : 'Collapse'}>
            {collapsed ? <Eye size={15} /> : <EyeOff size={15} />}
          </button>
          <button className="btn-danger btn-icon" onClick={() => deleteStep(sequenceId, step.id)} title="Remove step"><Trash2 size={14} /></button>
        </div>
      </div>

      {!collapsed && (
        <div className="px-4 pb-4 border-t border-gray-800 pt-4 space-y-4">
          <div className="flex items-end gap-3 flex-wrap">
            <div className="flex-1 min-w-[120px]">
              <label className="label flex items-center gap-1"><Clock size={11} /> Delay after previous step</label>
              <input type="number" min={0} className="input" value={step.dayOffset} onChange={e => up({ dayOffset: Math.max(0, parseInt(e.target.value) || 0) })} />
            </div>
            <div className="flex-1 min-w-[140px]">
              <label className="label">Day type</label>
              <select className="input" value={step.dayType} onChange={e => up({ dayType: e.target.value })}>
                <option value="business">Business days</option>
                <option value="calendar">Calendar days</option>
              </select>
            </div>
            <div className="flex-1 min-w-[120px]">
              <label className="label">Step type</label>
              <select className="input" value={step.type} onChange={e => up({ type: e.target.value })}>
                <option value="email">Email</option>
                <option value="call">Call</option>
              </select>
            </div>
          </div>

          {step.type === 'email' && (
            <>
              <div className="flex items-center justify-between p-3 bg-gray-800/30 rounded-lg">
                <div>
                  <label className="text-xs font-medium text-gray-300">New email chain?</label>
                  <p className="text-[10px] text-gray-500 mt-0.5">
                    {step.isNewChain !== false
                      ? 'Opens a new mailto with subject. Use for first emails.'
                      : 'Copy subject & body for pasting as a reply. Use for follow-ups in same thread.'}
                  </p>
                </div>
                <button onClick={() => up({ isNewChain: step.isNewChain === false ? true : false })}>
                  {step.isNewChain !== false
                    ? <ToggleRight size={24} className="text-brand-400" />
                    : <ToggleLeft size={24} className="text-gray-600" />}
                </button>
              </div>

              {(step.isNewChain !== false) && (
                <div>
                  <label className="label">Subject line</label>
                  <input className="input" placeholder="e.g. Following up, {{first_name}}" value={step.subject} onChange={e => up({ subject: e.target.value })} />
                </div>
              )}
              <div>
                <label className="label">Email body</label>
                <textarea className="input resize-y font-mono text-xs" rows={8}
                  placeholder={"Hi {{first_name}},\n\nI wanted to reach out about…\n\nBest,\n[Your name]"}
                  value={step.body} onChange={e => up({ body: e.target.value })} />
              </div>
            </>
          )}

          {step.type === 'call' && (
            <>
              <div>
                <label className="label">Call script / talking points (optional)</label>
                <textarea className="input resize-y font-mono text-xs" rows={6}
                  placeholder={"Hi, may I speak with {{first_name}}?\n\nI'm calling from [Company] about…"}
                  value={step.script} onChange={e => up({ script: e.target.value })} />
              </div>
              <div>
                <label className="label">Phone number placeholder (optional)</label>
                <input className="input" placeholder="e.g. direct_line" value={step.callNumberPlaceholder || ''} onChange={e => up({ callNumberPlaceholder: e.target.value })} />
                <p className="text-[10px] text-gray-600 mt-1">If set, the task will display this placeholder value as the number to call</p>
              </div>
            </>
          )}

          <PlaceholderHint step={step} />
        </div>
      )}
    </div>
  )
}

function PlaceholderHint({ step }) {
  const texts = [step.subject, step.body, step.script].filter(Boolean).join('\n')
  const matches = texts.match(/\{\{([^}]+)\}\}/g) || []
  const unique = [...new Set(matches)]
  if (unique.length === 0) return null
  return (
    <div className="flex items-start gap-2 p-3 bg-gray-800/50 rounded-lg text-xs text-gray-400">
      <AlertCircle size={13} className="shrink-0 mt-0.5 text-amber-400" />
      <div>
        <span className="font-medium text-gray-300">Placeholders used: </span>
        {unique.map(p => <code key={p} className="bg-gray-700 px-1.5 py-0.5 rounded text-amber-300 mr-1">{p}</code>)}
        <span className="ml-1">— these will be filled in per contact when enrolled.</span>
      </div>
    </div>
  )
}

// ── Enrollments panel ─────────────────────────────────────────────────────────

function EnrollmentsPanel({ sequence }) {
  const enrollments = useStore(s => s.enrollments.filter(e => e.sequenceId === sequence.id))
  const [showAdd, setShowAdd] = useState(false)
  const [showCSV, setShowCSV] = useState(false)

  return (
    <div>
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <Users size={15} className="text-gray-400" />
          <span className="text-sm font-medium text-gray-300">
            Enrolled contacts{enrollments.length > 0 && <span className="ml-2 text-xs text-gray-500">({enrollments.length})</span>}
          </span>
        </div>
        <div className="flex items-center gap-2">
          <button className="btn-secondary btn-sm" onClick={() => setShowCSV(true)}><Upload size={12} /> Import CSV</button>
          <button className="btn-primary btn-sm" onClick={() => setShowAdd(true)}><UserPlus size={12} /> Add Contact</button>
        </div>
      </div>

      {enrollments.length === 0 ? (
        <div className="card p-8 text-center text-sm text-gray-500">
          <Users size={28} className="mx-auto text-gray-700 mb-3" />
          No contacts enrolled yet. Click <strong className="text-gray-400">Add Contact</strong> or import a CSV to get started.
        </div>
      ) : (
        <div className="space-y-2">
          {enrollments.map(enrollment => <EnrollmentRow key={enrollment.id} enrollment={enrollment} sequence={sequence} />)}
        </div>
      )}

      {showAdd && <AddContactModal sequence={sequence} onClose={() => setShowAdd(false)} />}
      {showCSV && <CSVImportModal sequence={sequence} onClose={() => setShowCSV(false)} />}
    </div>
  )
}

// ── Main page ─────────────────────────────────────────────────────────────────

export default function SequenceEditorPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const sequence = useStore(s => s.sequences.find(seq => seq.id === id))
  const updateSequence = useStore(s => s.updateSequence)
  const addStep = useStore(s => s.addStep)
  const reorderSteps = useStore(s => s.reorderSteps)

  const [editingName, setEditingName] = useState(false)
  const [nameVal, setNameVal] = useState('')
  const [editingDesc, setEditingDesc] = useState(false)
  const [descVal, setDescVal] = useState('')

  if (!sequence) {
    return (
      <div className="text-center py-24 text-gray-500">
        <p className="mb-4">Sequence not found.</p>
        <button className="btn-secondary" onClick={() => navigate('/sequences')}><ArrowLeft size={14} /> Back to Sequences</button>
      </div>
    )
  }

  const handleMoveUp = (index) => {
    const ids = sequence.steps.map(s => s.id)
    const tmp = ids[index]; ids[index] = ids[index - 1]; ids[index - 1] = tmp
    reorderSteps(id, ids)
  }
  const handleMoveDown = (index) => {
    const ids = sequence.steps.map(s => s.id)
    const tmp = ids[index]; ids[index] = ids[index + 1]; ids[index + 1] = tmp
    reorderSteps(id, ids)
  }

  const startEditName = () => { setNameVal(sequence.name); setEditingName(true) }
  const saveName = () => { if (nameVal.trim()) updateSequence(id, { name: nameVal.trim() }); setEditingName(false) }
  const startEditDesc = () => { setDescVal(sequence.description); setEditingDesc(true) }
  const saveDesc = () => { updateSequence(id, { description: descVal }); setEditingDesc(false) }

  return (
    <div className="max-w-3xl mx-auto">
      <button className="btn-ghost btn-sm mb-5 text-gray-500 pl-0" onClick={() => navigate('/sequences')}>
        <ArrowLeft size={14} /> All Sequences
      </button>

      <div className="mb-6">
        {editingName ? (
          <div className="flex items-center gap-2 mb-1">
            <input className="input text-lg font-bold flex-1" value={nameVal} onChange={e => setNameVal(e.target.value)} autoFocus onBlur={saveName} onKeyDown={e => { if (e.key === 'Enter') saveName(); if (e.key === 'Escape') setEditingName(false) }} />
            <button className="btn-primary btn-sm" onClick={saveName}><Save size={13} /></button>
          </div>
        ) : (
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-bold text-gray-100 cursor-pointer hover:text-brand-300 transition-colors inline-block" onClick={startEditName} title="Click to rename">{sequence.name}</h1>
            {sequence.type === 'drip' && <span className="badge bg-blue-900/40 text-blue-300 text-xs"><Droplet size={10} /> Drip</span>}
          </div>
        )}

        {editingDesc ? (
          <div className="flex items-start gap-2 mt-2">
            <textarea className="input text-sm flex-1 resize-none" rows={2} value={descVal} onChange={e => setDescVal(e.target.value)} autoFocus onBlur={saveDesc} onKeyDown={e => { if (e.key === 'Escape') setEditingDesc(false) }} />
            <button className="btn-primary btn-sm mt-1" onClick={saveDesc}><Save size={13} /></button>
          </div>
        ) : (
          <p className="text-sm text-gray-500 mt-1 cursor-pointer hover:text-gray-300 transition-colors" onClick={startEditDesc} title="Click to edit description">
            {sequence.description || <span className="italic text-gray-700">Add a description…</span>}
          </p>
        )}

        <div className="mt-3 flex items-center gap-4">
          <div className="flex items-center gap-2">
            <label className="text-xs text-gray-500">Include unsubscribe link:</label>
            <button onClick={() => updateSequence(id, { includeUnsubscribeLink: !sequence.includeUnsubscribeLink })}>
              {sequence.includeUnsubscribeLink ? <ToggleRight size={20} className="text-brand-400" /> : <ToggleLeft size={20} className="text-gray-600" />}
            </button>
          </div>
          {sequence.includeUnsubscribeLink && (
            <span className="text-[10px] text-amber-400 flex items-center gap-1"><AlertCircle size={10} /> First-in-chain emails will use .eml download instead of mailto</span>
          )}
        </div>
      </div>

      <section className="mb-8">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-sm font-semibold text-gray-300 uppercase tracking-wider">Steps ({sequence.steps.length})</h2>
          <div className="flex items-center gap-2">
            <button className="btn-secondary btn-sm" onClick={() => addStep(id, 'call')}><Phone size={12} /> Add Call</button>
            <button className="btn-primary btn-sm" onClick={() => addStep(id, 'email')}><Mail size={12} /> Add Email</button>
          </div>
        </div>

        {sequence.steps.length === 0 ? (
          <div className="card p-10 text-center text-gray-500 text-sm border-dashed">
            <GitBranchPlaceholder />
            <p className="mb-4">No steps yet. Add an email or call step to get started.</p>
            <div className="flex justify-center gap-3">
              <button className="btn-secondary btn-sm" onClick={() => addStep(id, 'call')}><Phone size={12} /> Add Call Step</button>
              <button className="btn-primary btn-sm" onClick={() => addStep(id, 'email')}><Mail size={12} /> Add Email Step</button>
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            {sequence.steps.map((step, index) => (
              <StepEditor key={step.id} step={step} index={index} total={sequence.steps.length} sequenceId={id} onMoveUp={() => handleMoveUp(index)} onMoveDown={() => handleMoveDown(index)} />
            ))}
          </div>
        )}
      </section>

      <hr className="border-gray-800 mb-8" />

      <section><EnrollmentsPanel sequence={sequence} /></section>
    </div>
  )
}

function GitBranchPlaceholder() {
  return (
    <div className="flex justify-center mb-4">
      <div className="flex flex-col items-center gap-1 opacity-20">
        <div className="w-4 h-4 rounded-full border-2 border-current" />
        <div className="w-px h-6 bg-current" />
        <div className="w-4 h-4 rounded-full border-2 border-current" />
        <div className="w-px h-6 bg-current" />
        <div className="w-4 h-4 rounded-full border-2 border-current" />
      </div>
    </div>
  )
}
