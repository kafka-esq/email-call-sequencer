import React from 'react'
import { Mail, Phone, ArrowRight, GitBranch } from 'lucide-react'

export default function JourneyMap({ contact, enrollments, tasks, sequences, outcomes }) {
  if (!contact?.journeyLog || contact.journeyLog.length === 0) {
    if (enrollments.length === 0) {
      return <p className="text-sm text-gray-600">No journey history yet</p>
    }
  }

  // Group tasks by sequence
  const sequenceGroups = {}
  for (const enrollment of enrollments) {
    const seq = sequences.find(s => s.id === enrollment.sequenceId)
    if (!seq) continue
    const key = enrollment.sequenceId
    if (!sequenceGroups[key]) {
      sequenceGroups[key] = { sequence: seq, enrollments: [], tasks: [] }
    }
    sequenceGroups[key].enrollments.push(enrollment)
    const enrollTasks = tasks.filter(t => t.enrollmentId === enrollment.id)
    sequenceGroups[key].tasks.push(...enrollTasks)
  }

  const groups = Object.values(sequenceGroups)

  if (groups.length === 0) {
    return <p className="text-sm text-gray-600">No journey history yet</p>
  }

  return (
    <div className="space-y-4 overflow-x-auto">
      {groups.map(({ sequence, tasks: seqTasks }) => {
        const sortedTasks = [...seqTasks].sort((a, b) => {
          const stepA = sequence.steps.findIndex(s => s.id === a.stepId)
          const stepB = sequence.steps.findIndex(s => s.id === b.stepId)
          return stepA - stepB
        })

        return (
          <div key={sequence.id} className="min-w-0">
            <div className="flex items-center gap-2 mb-2">
              <GitBranch size={13} className="text-brand-400 shrink-0" />
              <span className="text-xs font-medium text-gray-300">{sequence.name}</span>
              <span className="text-xs text-gray-600">({sequence.type})</span>
            </div>

            <div className="flex items-center gap-1 overflow-x-auto pb-2">
              {sequence.steps.map((step, idx) => {
                const task = sortedTasks.find(t => t.stepId === step.id)
                const outcome = task?.outcomeId ? outcomes.find(o => o.id === task.outcomeId) : null
                const isCompleted = task?.status === 'completed'
                const isCancelled = task?.status === 'cancelled'
                const isSkipped = task?.status === 'skipped'
                const isPending = task?.status === 'pending'
                const isActive = isPending && idx === sortedTasks.filter(t => t.status === 'completed').length

                return (
                  <React.Fragment key={step.id}>
                    {idx > 0 && (
                      <div className="flex items-center shrink-0">
                        <div className={`h-px w-4 ${isCancelled || isSkipped ? 'bg-gray-700' : isCompleted ? 'bg-gray-600' : 'bg-gray-700'}`} />
                        {step.dayOffset > 0 && (
                          <span className="text-[9px] text-gray-600 mx-0.5 whitespace-nowrap">{step.dayOffset}d</span>
                        )}
                        <div className={`h-px w-4 ${isCancelled || isSkipped ? 'bg-gray-700' : isCompleted ? 'bg-gray-600' : 'bg-gray-700'}`} />
                      </div>
                    )}
                    <div
                      className={`shrink-0 w-9 h-9 rounded-full flex items-center justify-center border-2 transition-all relative group ${
                        isCancelled || isSkipped
                          ? 'border-gray-700 bg-gray-800/30 text-gray-600 opacity-40'
                          : isCompleted
                          ? 'border-gray-600 bg-gray-800 text-gray-400'
                          : isActive
                          ? 'border-brand-500 bg-brand-900/30 text-brand-300 ring-2 ring-brand-500/30 animate-pulse'
                          : 'border-gray-700 bg-gray-800/50 text-gray-500'
                      }`}
                      style={isCompleted && outcome ? { borderColor: outcome.colorCode } : undefined}
                      title={`Step ${idx + 1}: ${step.type}${outcome ? ` — ${outcome.label}` : ''}${task?.outcomeNote ? `: ${task.outcomeNote}` : ''}`}
                    >
                      {step.type === 'email'
                        ? <Mail size={13} />
                        : <Phone size={13} />}

                      {/* Outcome tooltip */}
                      {outcome && (
                        <div className="absolute -bottom-5 left-1/2 -translate-x-1/2 opacity-0 group-hover:opacity-100 transition-opacity">
                          <span className="text-[9px] whitespace-nowrap px-1 rounded" style={{ color: outcome.colorCode }}>
                            {outcome.label}
                          </span>
                        </div>
                      )}
                    </div>
                  </React.Fragment>
                )
              })}
            </div>
          </div>
        )
      })}

      {/* Sequence transitions from journey log */}
      {contact.journeyLog?.filter(e => e.type === 'sequence_switch').length > 0 && (
        <div className="pt-2 border-t border-gray-800 space-y-1">
          <p className="text-[10px] text-gray-600 uppercase tracking-wider mb-1">Transitions</p>
          {contact.journeyLog.filter(e => e.type === 'sequence_switch').map((event, i) => (
            <div key={i} className="flex items-center gap-2 text-xs text-gray-500">
              <ArrowRight size={10} className="text-brand-400" />
              <span>Moved to <strong className="text-gray-300">{event.toSequenceName}</strong></span>
              {event.triggeredByOutcomeLabel && (
                <span className="text-gray-600">via "{event.triggeredByOutcomeLabel}"</span>
              )}
              <span className="text-gray-700">{new Date(event.timestamp).toLocaleDateString()}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
