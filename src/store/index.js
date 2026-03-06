import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { v4 as uuidv4 } from 'uuid'
import { computeScheduledDates } from '../utils/scheduling.js'

// ─── helpers ──────────────────────────────────────────────────────────────────

function newStep(type = 'email') {
  return {
    id: uuidv4(),
    type,
    dayOffset: 1,
    dayType: 'business',
    // email fields
    subject: '',
    body: '',
    // call fields
    script: '',
  }
}

function generateTasks(enrollment, sequence) {
  const scheduled = computeScheduledDates(sequence, enrollment.startDate)
  return scheduled.map(({ stepId, scheduledDate }) => {
    const step = sequence.steps.find(s => s.id === stepId)
    return {
      id: uuidv4(),
      enrollmentId: enrollment.id,
      sequenceId: sequence.id,
      stepId,
      scheduledDate: scheduledDate.toISOString(),
      status: 'pending',
      completedAt: null,
      type: step?.type ?? 'email',
    }
  })
}

// ─── store ────────────────────────────────────────────────────────────────────

export const useStore = create(
  persist(
    (set, get) => ({
      // ── sequences ──────────────────────────────────────────────────────────
      sequences: [],

      addSequence: (data) => {
        const seq = {
          id: uuidv4(),
          name: data.name || 'Untitled Sequence',
          description: data.description || '',
          steps: [],
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        }
        set(s => ({ sequences: [...s.sequences, seq] }))
        return seq.id
      },

      updateSequence: (id, patch) => {
        set(s => ({
          sequences: s.sequences.map(seq =>
            seq.id === id
              ? { ...seq, ...patch, updatedAt: new Date().toISOString() }
              : seq
          ),
        }))
        // Regenerate pending tasks for all active enrollments in this sequence
        const { enrollments, tasks } = get()
        const affected = enrollments.filter(e => e.sequenceId === id && e.status === 'active')
        if (affected.length === 0) return

        const updatedSeq = get().sequences.find(s => s.id === id)
        set(s => {
          // Remove pending tasks for affected enrollments
          const filteredTasks = s.tasks.filter(
            t => !(affected.some(e => e.id === t.enrollmentId) && t.status === 'pending')
          )
          // Add fresh pending tasks
          const newTasks = affected.flatMap(e => generateTasks(e, updatedSeq))
          return { tasks: [...filteredTasks, ...newTasks] }
        })
      },

      deleteSequence: (id) => {
        set(s => ({
          sequences: s.sequences.filter(seq => seq.id !== id),
          enrollments: s.enrollments.filter(e => e.sequenceId !== id),
          tasks: s.tasks.filter(t => t.sequenceId !== id),
        }))
      },

      // ── steps (within sequences) ────────────────────────────────────────────
      addStep: (sequenceId, type = 'email') => {
        const step = newStep(type)
        set(s => ({
          sequences: s.sequences.map(seq =>
            seq.id === sequenceId
              ? { ...seq, steps: [...seq.steps, step], updatedAt: new Date().toISOString() }
              : seq
          ),
        }))
        return step.id
      },

      updateStep: (sequenceId, stepId, patch) => {
        set(s => ({
          sequences: s.sequences.map(seq =>
            seq.id === sequenceId
              ? {
                  ...seq,
                  steps: seq.steps.map(st => (st.id === stepId ? { ...st, ...patch } : st)),
                  updatedAt: new Date().toISOString(),
                }
              : seq
          ),
        }))
      },

      deleteStep: (sequenceId, stepId) => {
        set(s => ({
          sequences: s.sequences.map(seq =>
            seq.id === sequenceId
              ? {
                  ...seq,
                  steps: seq.steps.filter(st => st.id !== stepId),
                  updatedAt: new Date().toISOString(),
                }
              : seq
          ),
        }))
      },

      reorderSteps: (sequenceId, orderedIds) => {
        set(s => ({
          sequences: s.sequences.map(seq => {
            if (seq.id !== sequenceId) return seq
            const stepMap = Object.fromEntries(seq.steps.map(st => [st.id, st]))
            return {
              ...seq,
              steps: orderedIds.map(id => stepMap[id]).filter(Boolean),
              updatedAt: new Date().toISOString(),
            }
          }),
        }))
      },

      // ── enrollments ─────────────────────────────────────────────────────────
      enrollments: [],

      enrollContact: (sequenceId, contact, startDate) => {
        const sequence = get().sequences.find(s => s.id === sequenceId)
        if (!sequence) return null

        const enrollment = {
          id: uuidv4(),
          sequenceId,
          startDate: startDate ?? new Date().toISOString(),
          status: 'active', // active | paused | completed | removed
          enrolledAt: new Date().toISOString(),
          // contact info
          firstName: contact.firstName || '',
          lastName: contact.lastName || '',
          email: contact.email || '',
          phone: contact.phone || '',
          business: contact.business || '',
          customFields: contact.customFields || {},
          notes: contact.notes || '',
        }

        const tasks = generateTasks(enrollment, sequence)

        set(s => ({
          enrollments: [...s.enrollments, enrollment],
          tasks: [...s.tasks, ...tasks],
        }))

        return enrollment.id
      },

      bulkEnrollContacts: (sequenceId, contacts, startDate) => {
        const sequence = get().sequences.find(s => s.id === sequenceId)
        if (!sequence) return []

        const newEnrollments = []
        const newTasks = []

        for (const contact of contacts) {
          const enrollment = {
            id: uuidv4(),
            sequenceId,
            startDate: startDate ?? new Date().toISOString(),
            status: 'active',
            enrolledAt: new Date().toISOString(),
            firstName: contact.firstName || '',
            lastName: contact.lastName || '',
            email: contact.email || '',
            phone: contact.phone || '',
            business: contact.business || '',
            customFields: contact.customFields || {},
            notes: contact.notes || '',
          }
          newEnrollments.push(enrollment)
          newTasks.push(...generateTasks(enrollment, sequence))
        }

        set(s => ({
          enrollments: [...s.enrollments, ...newEnrollments],
          tasks: [...s.tasks, ...newTasks],
        }))

        return newEnrollments.map(e => e.id)
      },

      updateEnrollment: (id, patch) => {
        set(s => ({
          enrollments: s.enrollments.map(e => (e.id === id ? { ...e, ...patch } : e)),
        }))
      },

      removeEnrollment: (id) => {
        set(s => ({
          enrollments: s.enrollments.filter(e => e.id !== id),
          tasks: s.tasks.filter(t => t.enrollmentId !== id),
        }))
      },

      pauseEnrollment: (id) => {
        set(s => ({
          enrollments: s.enrollments.map(e =>
            e.id === id ? { ...e, status: 'paused' } : e
          ),
        }))
      },

      resumeEnrollment: (id) => {
        set(s => ({
          enrollments: s.enrollments.map(e =>
            e.id === id ? { ...e, status: 'active' } : e
          ),
        }))
      },

      // ── tasks ────────────────────────────────────────────────────────────────
      tasks: [],

      completeTask: (id) => {
        set(s => ({
          tasks: s.tasks.map(t =>
            t.id === id
              ? { ...t, status: 'completed', completedAt: new Date().toISOString() }
              : t
          ),
        }))
        // Check if enrollment is fully complete
        const { tasks, enrollments } = get()
        const task = tasks.find(t => t.id === id)
        if (!task) return
        const remaining = tasks.filter(
          t => t.enrollmentId === task.enrollmentId && t.status === 'pending'
        )
        if (remaining.length === 0) {
          set(s => ({
            enrollments: s.enrollments.map(e =>
              e.id === task.enrollmentId ? { ...e, status: 'completed' } : e
            ),
          }))
        }
      },

      skipTask: (id) => {
        set(s => ({
          tasks: s.tasks.map(t =>
            t.id === id ? { ...t, status: 'skipped', completedAt: new Date().toISOString() } : t
          ),
        }))
      },

      resetTask: (id) => {
        set(s => ({
          tasks: s.tasks.map(t =>
            t.id === id ? { ...t, status: 'pending', completedAt: null } : t
          ),
        }))
      },

      // ── selectors (derived) ──────────────────────────────────────────────────
      getEnrollmentsForSequence: (sequenceId) => {
        return get().enrollments.filter(e => e.sequenceId === sequenceId)
      },

      getTasksForEnrollment: (enrollmentId) => {
        return get().tasks.filter(t => t.enrollmentId === enrollmentId)
      },
    }),
    {
      name: 'sequencer-storage',
      version: 1,
    }
  )
)
