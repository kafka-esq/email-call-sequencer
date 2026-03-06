import React, { useState } from 'react'
import { User, Pause, Play, X, ChevronDown, ChevronUp, CheckCircle, Clock, SkipForward } from 'lucide-react'
import { useStore } from '../store/index.js'
import { formatScheduledDate, isOverdue, isDueToday } from '../utils/scheduling.js'
import ConfirmModal from './ConfirmModal.jsx'

export default function EnrollmentRow({ enrollment, sequence }) {
  const tasks              = useStore(s => s.tasks.filter(t => t.enrollmentId === enrollment.id))
  const removeEnrollment   = useStore(s => s.removeEnrollment)
  const pauseEnrollment    = useStore(s => s.pauseEnrollment)
  const resumeEnrollment   = useStore(s => s.resumeEnrollment)
  const [expanded, setExpanded]   = useState(false)
  const [confirmRemove, setConfirmRemove] = useState(false)

  const displayName = [enrollment.firstName, enrollment.lastName].filter(Boolean).join(' ') || enrollment.email || enrollment.phone || 'Unknown'
  const pending  = tasks.filter(t => t.status === 'pending').length
  const done     = tasks.filter(t => t.status === 'completed').length
  const skipped  = tasks.filter(t => t.status === 'skipped').length
  const total    = tasks.length

  const statusColor = enrollment.status === 'active'
    ? 'text-emerald-400' : enrollment.status === 'completed'
    ? 'text-gray-500'    : enrollment.status === 'paused'
    ? 'text-amber-400'   : 'text-red-400'

  return (
    <div className="card">
      <div className="flex items-center gap-3 px-4 py-3">
        <div className="shrink-0 w-8 h-8 rounded-full bg-gray-800 flex items-center justify-center text-gray-400">
          <User size={14} />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-sm font-medium text-gray-200 truncate">{displayName}</span>
            {enrollment.business && (
              <span className="text-xs text-gray-500">{enrollment.business}</span>
            )}
            <span className={`text-xs font-medium ${statusColor}`}>
              {enrollment.status}
            </span>
          </div>
          <div className="text-xs text-gray-500 mt-0.5">
            {pending > 0 && <span>{pending} pending</span>}
            {done > 0 && <span className="ml-2">{done} done</span>}
            {skipped > 0 && <span className="ml-2">{skipped} skipped</span>}
            {total === 0 && <span>No tasks</span>}
          </div>
        </div>
        <div className="flex items-center gap-1 shrink-0">
          {enrollment.status === 'active' && (
            <button className="btn-ghost btn-icon text-amber-500" title="Pause" onClick={() => pauseEnrollment(enrollment.id)}>
              <Pause size={13} />
            </button>
          )}
          {enrollment.status === 'paused' && (
            <button className="btn-ghost btn-icon text-emerald-500" title="Resume" onClick={() => resumeEnrollment(enrollment.id)}>
              <Play size={13} />
            </button>
          )}
          <button className="btn-danger btn-icon" title="Remove" onClick={() => setConfirmRemove(true)}>
            <X size={13} />
          </button>
          <button className="btn-ghost btn-icon text-gray-600" onClick={() => setExpanded(v => !v)}>
            {expanded ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
          </button>
        </div>
      </div>

      {expanded && (
        <div className="border-t border-gray-800 px-4 py-3 space-y-2">
          {/* Contact details */}
          <div className="grid grid-cols-2 gap-2 text-xs text-gray-400 mb-3">
            {enrollment.email && <div><span className="text-gray-600">Email: </span>{enrollment.email}</div>}
            {enrollment.phone && <div><span className="text-gray-600">Phone: </span>{enrollment.phone}</div>}
            {Object.entries(enrollment.customFields || {}).map(([k, v]) => v && (
              <div key={k}><span className="text-gray-600">{k}: </span>{v}</div>
            ))}
            {enrollment.notes && (
              <div className="col-span-2"><span className="text-gray-600">Notes: </span>{enrollment.notes}</div>
            )}
          </div>
          {/* Task mini list */}
          <p className="text-xs text-gray-600 uppercase font-medium tracking-wider mb-1">Tasks</p>
          {tasks.map(task => {
            const step = sequence.steps.find(s => s.id === task.stepId)
            const overdue = task.status === 'pending' && isOverdue(task.scheduledDate)
            const today   = task.status === 'pending' && isDueToday(task.scheduledDate)
            return (
              <div key={task.id} className={`flex items-center gap-2 text-xs py-1 ${
                task.status === 'completed' ? 'text-gray-600' :
                task.status === 'skipped'   ? 'text-gray-700 line-through' :
                overdue                      ? 'text-red-400' :
                today                        ? 'text-amber-300' :
                                              'text-gray-400'
              }`}>
                {task.status === 'completed'
                  ? <CheckCircle size={11} className="text-emerald-500 shrink-0" />
                  : task.status === 'skipped'
                  ? <SkipForward size={11} className="shrink-0" />
                  : <Clock size={11} className="shrink-0" />}
                <span className="font-medium">{step?.type === 'email' ? 'Email' : 'Call'}</span>
                <span>{formatScheduledDate(task.scheduledDate)}</span>
                {overdue && <span className="badge-overdue">overdue</span>}
                {today   && <span className="badge-pending">today</span>}
              </div>
            )
          })}
        </div>
      )}

      {confirmRemove && (
        <ConfirmModal
          title="Remove Contact"
          message={`Remove ${displayName} from this sequence? All their pending tasks will be deleted.`}
          confirmLabel="Remove"
          danger
          onConfirm={() => removeEnrollment(enrollment.id)}
          onClose={() => setConfirmRemove(false)}
        />
      )}
    </div>
  )
}
