import React, { useState, useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Mail, Phone, CheckCircle, SkipForward, RotateCcw,
  Filter, SortAsc, Clock, AlertCircle,
  Building, Layers, Calendar, Eye, EyeOff, Copy,
  X, MessageSquare, Target
} from 'lucide-react'
import { useStore } from '../store/index.js'
import { formatScheduledDate, isOverdue, isDueToday } from '../utils/scheduling.js'
import { buildMailtoLink, buildTelLink, displayPhone, previewSubject, previewBody, previewScript } from '../utils/links.js'
import { startOfDay, parseISO, isAfter, isBefore } from 'date-fns'
import Modal from '../components/Modal.jsx'

// ── Outcome Selector ──────────────────────────────────────────────────────────

function OutcomeSelector({ outcomes, selectedId, onSelect }) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {outcomes.map(o => (
        <button
          key={o.id}
          className={`badge text-xs px-2.5 py-1 cursor-pointer transition-all border ${
            selectedId === o.id
              ? 'ring-2 ring-offset-1 ring-offset-gray-900'
              : 'border-transparent hover:border-gray-600'
          }`}
          style={{
            backgroundColor: selectedId === o.id ? o.colorCode + '30' : o.colorCode + '15',
            color: o.colorCode,
            borderColor: selectedId === o.id ? o.colorCode : undefined,
          }}
          onClick={() => onSelect(o.id)}
        >
          {o.label}
        </button>
      ))}
    </div>
  )
}

// ── Complete Task Modal ───────────────────────────────────────────────────────

function CompleteTaskModal({ task, enrollment, sequence, onClose }) {
  const completeTask = useStore(s => s.completeTask)
  const outcomes = useStore(s => s.outcomes)
  const sequences = useStore(s => s.sequences)

  const typeOutcomes = outcomes.filter(o => o.type === task.type)
  const [selectedOutcome, setSelectedOutcome] = useState(null)
  const [note, setNote] = useState('')

  const outcome = selectedOutcome ? outcomes.find(o => o.id === selectedOutcome) : null
  const mappedSeq = outcome?.mappedSequenceId ? sequences.find(s => s.id === outcome.mappedSequenceId) : null

  const handleComplete = () => {
    completeTask(task.id, selectedOutcome, note)
    onClose()
  }

  return (
    <Modal title={`Complete ${task.type === 'email' ? 'Email' : 'Call'} Task`} onClose={onClose}>
      <div className="space-y-4">
        <div className="text-sm text-gray-400">
          <span className="font-medium text-gray-200">
            {[enrollment?.firstName, enrollment?.lastName].filter(Boolean).join(' ') || enrollment?.email}
          </span>
          {enrollment?.business && <span className="ml-2 text-gray-500">{enrollment.business}</span>}
        </div>

        <div>
          <label className="label">
            Outcome {task.type === 'call' ? <span className="text-red-400">*</span> : <span className="text-gray-600">(optional)</span>}
          </label>
          <OutcomeSelector outcomes={typeOutcomes} selectedId={selectedOutcome} onSelect={setSelectedOutcome} />
        </div>

        {mappedSeq && (
          <div className="flex items-start gap-2 p-3 bg-brand-900/20 rounded-lg text-xs text-brand-300 border border-brand-800/40">
            <Target size={12} className="shrink-0 mt-0.5" />
            <span>This outcome will move contact to <strong>{mappedSeq.name}</strong></span>
          </div>
        )}

        {outcome?.isDnc && (
          <div className="flex items-start gap-2 p-3 bg-red-900/20 rounded-lg text-xs text-red-300 border border-red-800/40">
            <AlertCircle size={12} className="shrink-0 mt-0.5" />
            <span>This outcome will mark the contact as Do Not Contact.</span>
          </div>
        )}

        <div>
          <label className="label">Note (optional)</label>
          <textarea className="input resize-none" rows={2} placeholder="Add any notes..." value={note} onChange={e => setNote(e.target.value)} />
        </div>

        <div className="flex justify-end gap-3 pt-2">
          <button className="btn-secondary" onClick={onClose}>Cancel</button>
          <button className="btn-success" onClick={handleComplete} disabled={task.type === 'call' && !selectedOutcome}>
            <CheckCircle size={14} /> Complete Task
          </button>
        </div>
      </div>
    </Modal>
  )
}

// ── Prior Contact Confirmation ────────────────────────────────────────────────

function PriorContactPrompt({ task, enrollment, onProceed, onDismiss }) {
  const outcomes = useStore(s => s.outcomes)
  const [hadContact, setHadContact] = useState(null)
  const [selectedOutcome, setSelectedOutcome] = useState(null)
  const [note, setNote] = useState('')

  const lastType = enrollment?.lastContactType || task.type
  const typeOutcomes = outcomes.filter(o => o.type === lastType)

  if (hadContact === null) {
    return (
      <div className="p-3 bg-amber-900/10 border border-amber-800/30 rounded-lg mb-2">
        <p className="text-xs text-amber-300 mb-2">
          Has any contact occurred since the last recorded activity?
        </p>
        <div className="flex gap-2">
          <button className="btn-secondary btn-sm" onClick={() => { setHadContact(false); onProceed() }}>No — proceed</button>
          <button className="btn-primary btn-sm" onClick={() => setHadContact(true)}>Yes</button>
        </div>
      </div>
    )
  }

  if (hadContact) {
    return (
      <div className="p-3 bg-amber-900/10 border border-amber-800/30 rounded-lg mb-2 space-y-3">
        <p className="text-xs text-amber-300">Record the interim contact:</p>
        <OutcomeSelector outcomes={typeOutcomes} selectedId={selectedOutcome} onSelect={setSelectedOutcome} />
        <textarea className="input resize-none text-xs" rows={2} placeholder="Notes..." value={note} onChange={e => setNote(e.target.value)} />
        <div className="flex gap-2">
          <button className="btn-primary btn-sm" onClick={() => onProceed()}>Proceed with task</button>
          <button className="btn-secondary btn-sm" onClick={() => { setHadContact(null); onDismiss() }}>Cancel</button>
        </div>
      </div>
    )
  }

  return null
}

// ── Task Card ─────────────────────────────────────────────────────────────────

function TaskCard({ task, enrollment, sequence, isFocusMode = false }) {
  const skipTask = useStore(s => s.skipTask)
  const resetTask = useStore(s => s.resetTask)
  const settings = useStore(s => s.settings)
  const outcomes = useStore(s => s.outcomes)
  const navigate = useNavigate()

  const step = sequence?.steps.find(s => s.id === task.stepId)
  const [showScript, setShowScript] = useState(false)
  const [showComplete, setShowComplete] = useState(false)
  const [inProgress, setInProgress] = useState(false)
  const [priorConfirmDone, setPriorConfirmDone] = useState(false)

  if (!step || !enrollment) return null

  const overdue = task.status === 'pending' && isOverdue(task.scheduledDate)
  const today = task.status === 'pending' && isDueToday(task.scheduledDate)
  const isDone = task.status === 'completed'
  const isSkipped = task.status === 'skipped'
  const isCancelled = task.status === 'cancelled'

  const displayName = [enrollment.firstName, enrollment.lastName].filter(Boolean).join(' ')
    || enrollment.email || enrollment.phone || 'Unknown'

  const resolvedSubject = step.type === 'email' ? previewSubject(step, enrollment) : null
  const resolvedBody = step.type === 'email' ? previewBody(step, enrollment) : null
  const resolvedScript = step.type === 'call' ? previewScript(step, enrollment) : null
  const mailtoHref = step.type === 'email' ? buildMailtoLink(step, enrollment) : null
  const telHref = step.type === 'call' ? buildTelLink(enrollment) : null

  const taskOutcome = task.outcomeId ? outcomes.find(o => o.id === task.outcomeId) : null

  const isFirstTask = task.stepIndex === 0
  const showPriorConfirm = settings?.priorContactConfirmation && !isFirstTask && !priorConfirmDone && !inProgress && !isDone && !isSkipped && !isCancelled
  const isNewChain = step.isNewChain !== false

  const copyToClipboard = (text) => { navigator.clipboard?.writeText(text) }
  const handleActionClick = () => { setInProgress(true) }

  return (
    <div className={`card transition-all ${isFocusMode ? 'border-brand-700 shadow-lg shadow-brand-900/20' : ''} ${isDone || isSkipped || isCancelled ? 'opacity-50' : ''} ${
      overdue ? 'border-l-4 border-l-red-700 bg-red-900/5' : today ? 'border-l-4 border-l-amber-600' : ''
    }`}>
      <div className="p-4">
        {showPriorConfirm && (
          <PriorContactPrompt task={task} enrollment={enrollment} onProceed={() => setPriorConfirmDone(true)} onDismiss={() => setPriorConfirmDone(false)} />
        )}

        <div className="flex items-start gap-3">
          <div className={`shrink-0 mt-0.5 w-8 h-8 rounded-full flex items-center justify-center ${
            step.type === 'email' ? 'bg-blue-900/40 text-blue-400' : 'bg-emerald-900/40 text-emerald-400'
          }`}>
            {step.type === 'email' ? <Mail size={14} /> : <Phone size={14} />}
          </div>

          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap mb-1">
              {overdue && (
                <span className="badge-overdue">
                  <AlertCircle size={10} /> {Math.ceil((new Date() - new Date(task.scheduledDate)) / 86400000)}d overdue
                </span>
              )}
              {today && <span className="badge-pending"><Clock size={10} /> Due today</span>}
              {isDone && <span className="badge-completed"><CheckCircle size={10} /> Completed</span>}
              {isSkipped && <span className="badge-skipped">Skipped</span>}
              {isCancelled && <span className="badge bg-gray-800 text-gray-500 text-xs">Cancelled</span>}
              {!overdue && !today && !isDone && !isSkipped && !isCancelled && (
                <span className="badge bg-gray-800/60 text-gray-400 text-xs"><Calendar size={10} /> {formatScheduledDate(task.scheduledDate)}</span>
              )}
              {taskOutcome && (
                <span className="badge text-xs" style={{ backgroundColor: taskOutcome.colorCode + '20', color: taskOutcome.colorCode }}>{taskOutcome.label}</span>
              )}
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-sm font-semibold text-gray-100 cursor-pointer hover:text-brand-300 transition-colors"
                onClick={() => enrollment.email && navigate(`/contacts/${encodeURIComponent(enrollment.email)}`)}>{displayName}</span>
              {enrollment.business && <span className="text-xs text-gray-500 flex items-center gap-0.5"><Building size={10} /> {enrollment.business}</span>}
              <span className="text-xs text-brand-400 cursor-pointer hover:underline" onClick={() => navigate(`/sequences/${sequence.id}`)}>
                <Layers size={10} className="inline mr-0.5" />{sequence.name}
              </span>
            </div>

            {step.type === 'email' && resolvedSubject && (
              <div className="mt-2">
                <p className="text-xs font-medium text-gray-300 truncate">{resolvedSubject}</p>
                {resolvedBody && <p className="text-xs text-gray-500 mt-0.5 line-clamp-2">{resolvedBody}</p>}
              </div>
            )}

            {step.type === 'call' && (
              <div className="mt-2 flex items-center gap-2">
                <span className="text-sm font-mono text-emerald-300">{displayPhone(enrollment)}</span>
                {resolvedScript && (
                  <button className="btn-ghost btn-sm text-xs text-gray-500 py-0.5 px-1.5" onClick={() => setShowScript(v => !v)}>
                    {showScript ? <EyeOff size={11} /> : <Eye size={11} />} {showScript ? 'Hide' : 'Script'}
                  </button>
                )}
              </div>
            )}

            {step.type === 'call' && showScript && resolvedScript && (
              <div className="mt-2 p-3 bg-gray-800/60 rounded-lg text-xs text-gray-300 font-mono whitespace-pre-wrap border border-gray-700">{resolvedScript}</div>
            )}

            {task.outcomeNote && (
              <div className="mt-2 text-xs text-gray-500 flex items-center gap-1"><MessageSquare size={10} /> {task.outcomeNote}</div>
            )}
          </div>

          <div className="flex flex-col gap-1.5 shrink-0 items-end">
            {inProgress ? (
              <div className="space-y-1.5">
                <button className="btn-success btn-sm w-full" onClick={() => setShowComplete(true)}><CheckCircle size={12} /> Complete</button>
                <button className="btn-secondary btn-sm w-full" onClick={() => setInProgress(false)}><X size={12} /> Cancel</button>
              </div>
            ) : !isDone && !isSkipped && !isCancelled && (priorConfirmDone || !showPriorConfirm) ? (
              <>
                {step.type === 'email' && (
                  isNewChain && mailtoHref ? (
                    <a href={mailtoHref} className="btn-primary btn-sm" target="_blank" rel="noopener noreferrer" onClick={handleActionClick}>
                      <Mail size={12} /> Send Email
                    </a>
                  ) : (
                    <div className="flex gap-1">
                      <button className="btn-secondary btn-sm" onClick={() => { copyToClipboard(resolvedSubject || ''); handleActionClick() }}><Copy size={12} /> Subject</button>
                      <button className="btn-primary btn-sm" onClick={() => { copyToClipboard(resolvedBody || ''); handleActionClick() }}><Copy size={12} /> Body</button>
                    </div>
                  )
                )}
                {step.type === 'call' && (
                  settings?.telLinkEnabled !== false && telHref ? (
                    <a href={telHref} className="btn-success btn-sm" onClick={handleActionClick}><Phone size={12} /> Call</a>
                  ) : (
                    <button className="btn-success btn-sm" onClick={() => { copyToClipboard(enrollment.phone || ''); handleActionClick() }}><Phone size={12} /> {displayPhone(enrollment) || 'Call'}</button>
                  )
                )}
                <div className="flex items-center gap-1">
                  <button className="btn-success btn-sm" title="Mark complete" onClick={() => setShowComplete(true)}><CheckCircle size={12} /> Done</button>
                  <button className="btn-ghost btn-sm text-gray-500" title="Skip task" onClick={() => skipTask(task.id)}><SkipForward size={12} /></button>
                </div>
              </>
            ) : (isDone || isSkipped) ? (
              <button className="btn-ghost btn-sm text-gray-600" title="Reset to pending" onClick={() => resetTask(task.id)}><RotateCcw size={12} /></button>
            ) : null}
          </div>
        </div>
      </div>

      {showComplete && (
        <CompleteTaskModal task={task} enrollment={enrollment} sequence={sequence} onClose={() => { setShowComplete(false); setInProgress(false) }} />
      )}
    </div>
  )
}

// ── Focus Mode ────────────────────────────────────────────────────────────────

function FocusMode({ tasks, enrollments, sequences, onExit }) {
  const [currentIndex, setCurrentIndex] = useState(0)
  const task = tasks[currentIndex]

  if (!task) {
    return (
      <div className="card p-16 text-center">
        <CheckCircle size={48} className="mx-auto text-emerald-400 mb-4" />
        <h3 className="text-lg font-medium text-gray-200 mb-2">All caught up!</h3>
        <p className="text-sm text-gray-500 mb-6">No more tasks in the queue.</p>
        <button className="btn-secondary" onClick={onExit}>Exit Focus Mode</button>
      </div>
    )
  }

  const enrollment = enrollments.find(e => e.id === task.enrollmentId)
  const sequence = sequences.find(s => s.id === task.sequenceId)

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-3">
          <Target size={16} className="text-brand-400" />
          <span className="text-sm font-medium text-gray-300">Focus Mode — Task {currentIndex + 1} of {tasks.length}</span>
        </div>
        <div className="flex items-center gap-2">
          <button className="btn-ghost btn-sm" onClick={() => setCurrentIndex(i => Math.min(i + 1, tasks.length - 1))} disabled={currentIndex >= tasks.length - 1}>
            Skip <SkipForward size={12} />
          </button>
          <button className="btn-secondary btn-sm" onClick={onExit}><X size={12} /> Exit Focus</button>
        </div>
      </div>
      <div className="max-w-2xl mx-auto">
        <TaskCard key={task.id} task={task} enrollment={enrollment} sequence={sequence} isFocusMode />
      </div>
      <div className="flex justify-center mt-4">
        <div className="flex gap-1">
          {tasks.slice(0, Math.min(20, tasks.length)).map((t, i) => (
            <div key={t.id} className={`w-2 h-2 rounded-full transition-all ${i === currentIndex ? 'bg-brand-400 w-4' : i < currentIndex ? 'bg-gray-600' : 'bg-gray-800'}`} />
          ))}
          {tasks.length > 20 && <span className="text-xs text-gray-600 ml-1">+{tasks.length - 20}</span>}
        </div>
      </div>
    </div>
  )
}

// ── Filters & Sort bar ────────────────────────────────────────────────────────

const TYPE_OPTIONS = ['all', 'email', 'call']
const STATUS_OPTIONS = ['all', 'pending', 'overdue', 'today', 'upcoming', 'completed', 'skipped']
const SORT_OPTIONS = [
  { value: 'date_asc', label: 'Date (earliest first)' },
  { value: 'date_desc', label: 'Date (latest first)' },
  { value: 'name_asc', label: 'Contact name A–Z' },
  { value: 'sequence', label: 'Sequence' },
]

function FilterBar({ filters, setFilters, sequences }) {
  return (
    <div className="card p-3 mb-4 flex flex-wrap items-center gap-3">
      <Filter size={14} className="text-gray-500 shrink-0" />
      <div className="flex items-center gap-1">
        {TYPE_OPTIONS.map(t => (
          <button key={t} className={`btn-sm rounded-md text-xs px-2.5 py-1 ${filters.type === t ? 'bg-brand-700 text-brand-100' : 'btn-ghost text-gray-400'}`} onClick={() => setFilters(f => ({ ...f, type: t }))}>
            {t === 'all' ? 'All types' : t === 'email' ? <><Mail size={10} className="inline mr-1" />Email</> : <><Phone size={10} className="inline mr-1" />Call</>}
          </button>
        ))}
      </div>
      <div className="w-px h-5 bg-gray-700 shrink-0" />
      <div className="flex flex-wrap items-center gap-1">
        {STATUS_OPTIONS.map(s => (
          <button key={s} className={`btn-sm rounded-md text-xs px-2.5 py-1 capitalize ${filters.status === s ? 'bg-brand-700 text-brand-100' : 'btn-ghost text-gray-400'}`} onClick={() => setFilters(f => ({ ...f, status: s }))}>
            {s === 'all' ? 'All status' : s}
          </button>
        ))}
      </div>
      <div className="w-px h-5 bg-gray-700 shrink-0" />
      <select className="input max-w-[200px] text-xs py-1" value={filters.sequenceId} onChange={e => setFilters(f => ({ ...f, sequenceId: e.target.value }))}>
        <option value="">All sequences</option>
        {sequences.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
      </select>
      <div className="ml-auto flex items-center gap-2">
        <SortAsc size={13} className="text-gray-500" />
        <select className="input max-w-[200px] text-xs py-1" value={filters.sort} onChange={e => setFilters(f => ({ ...f, sort: e.target.value }))}>
          {SORT_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
        </select>
      </div>
    </div>
  )
}

// ── Main page ─────────────────────────────────────────────────────────────────

export default function TasksPage() {
  const tasks = useStore(s => s.tasks)
  const enrollments = useStore(s => s.enrollments)
  const sequences = useStore(s => s.sequences)

  const [filters, setFilters] = useState({ type: 'all', status: 'pending', sequenceId: '', sort: 'date_asc' })
  const [focusMode, setFocusMode] = useState(false)

  const today = startOfDay(new Date())

  const filtered = useMemo(() => {
    let list = tasks.filter(t => t.status !== 'cancelled')
    if (filters.type !== 'all') list = list.filter(t => t.type === filters.type)
    if (filters.status !== 'all') {
      list = list.filter(t => {
        const d = startOfDay(parseISO(t.scheduledDate))
        if (filters.status === 'pending') return t.status === 'pending'
        if (filters.status === 'overdue') return t.status === 'pending' && isBefore(d, today)
        if (filters.status === 'today') return t.status === 'pending' && d.getTime() === today.getTime()
        if (filters.status === 'upcoming') return t.status === 'pending' && isAfter(d, today)
        if (filters.status === 'completed') return t.status === 'completed'
        if (filters.status === 'skipped') return t.status === 'skipped'
        return true
      })
    }
    if (filters.sequenceId) list = list.filter(t => t.sequenceId === filters.sequenceId)
    list = [...list].sort((a, b) => {
      if (filters.sort === 'date_asc') return new Date(a.scheduledDate) - new Date(b.scheduledDate)
      if (filters.sort === 'date_desc') return new Date(b.scheduledDate) - new Date(a.scheduledDate)
      if (filters.sort === 'name_asc') {
        const ea = enrollments.find(e => e.id === a.enrollmentId)
        const eb = enrollments.find(e => e.id === b.enrollmentId)
        return ([ea?.firstName, ea?.lastName].filter(Boolean).join(' ') || '').localeCompare([eb?.firstName, eb?.lastName].filter(Boolean).join(' ') || '')
      }
      if (filters.sort === 'sequence') return a.sequenceId.localeCompare(b.sequenceId)
      return 0
    })
    return list
  }, [tasks, enrollments, filters, today])

  const focusTasks = useMemo(() => tasks.filter(t => t.status === 'pending').sort((a, b) => new Date(a.scheduledDate) - new Date(b.scheduledDate)), [tasks])

  const pendingCount = tasks.filter(t => t.status === 'pending').length
  const overdueCount = tasks.filter(t => t.status === 'pending' && isOverdue(t.scheduledDate)).length
  const todayCount = tasks.filter(t => t.status === 'pending' && isDueToday(t.scheduledDate)).length

  if (focusMode) {
    return <FocusMode tasks={focusTasks} enrollments={enrollments} sequences={sequences} onExit={() => setFocusMode(false)} />
  }

  return (
    <div>
      <div className="flex items-start justify-between mb-5">
        <div>
          <h1 className="text-xl font-bold text-gray-100">Tasks</h1>
          <div className="flex items-center gap-4 mt-1">
            <span className="text-sm text-gray-500">{pendingCount} pending</span>
            {overdueCount > 0 && <span className="text-sm text-red-400 font-medium">{overdueCount} overdue</span>}
            {todayCount > 0 && <span className="text-sm text-amber-400 font-medium">{todayCount} due today</span>}
          </div>
        </div>
        {pendingCount > 0 && (
          <button className="btn-primary" onClick={() => setFocusMode(true)}><Target size={15} /> Focus Mode</button>
        )}
      </div>

      <FilterBar filters={filters} setFilters={setFilters} sequences={sequences} />

      {filtered.length === 0 ? (
        <div className="card p-16 text-center">
          <CheckCircle size={40} className="mx-auto text-gray-700 mb-4" />
          <h3 className="text-base font-medium text-gray-400 mb-2">No tasks match</h3>
          <p className="text-sm text-gray-600">{tasks.length === 0 ? 'Enroll contacts in a sequence to generate tasks.' : 'Try adjusting your filters.'}</p>
        </div>
      ) : (
        <div className="space-y-2">
          {filtered.map(task => {
            const enrollment = enrollments.find(e => e.id === task.enrollmentId)
            const sequence = sequences.find(s => s.id === task.sequenceId)
            return <TaskCard key={task.id} task={task} enrollment={enrollment} sequence={sequence} />
          })}
        </div>
      )}
    </div>
  )
}
