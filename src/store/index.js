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
    isNewChain: true,
    // call fields
    script: '',
    callNumberPlaceholder: '',
  }
}

function generateTasks(enrollment, sequence) {
  const scheduled = computeScheduledDates(sequence, enrollment.startDate)
  return scheduled.map(({ stepId, scheduledDate }, idx) => {
    const step = sequence.steps.find(s => s.id === stepId)
    return {
      id: uuidv4(),
      enrollmentId: enrollment.id,
      sequenceId: sequence.id,
      contactEmail: enrollment.email || null,
      stepId,
      stepIndex: idx,
      scheduledDate: scheduledDate.toISOString(),
      status: 'pending',
      completedAt: null,
      type: step?.type ?? 'email',
      outcomeId: null,
      outcomeNote: '',
      priorContactConfirmed: false,
      priorContactNote: '',
    }
  })
}

// ─── stock outcomes ──────────────────────────────────────────────────────────

const STOCK_CALL_OUTCOMES = [
  { id: 'outcome-call-voicemail',    label: 'Voicemail',                 type: 'call', colorCode: '#6b7280', mappedSequenceId: null, mappedStepIndex: null, isDnc: false, isStock: true },
  { id: 'outcome-call-noanswer',     label: 'No Answer',                type: 'call', colorCode: '#6b7280', mappedSequenceId: null, mappedStepIndex: null, isDnc: false, isStock: true },
  { id: 'outcome-call-notinterested',label: 'Not Interested',           type: 'call', colorCode: '#ef4444', mappedSequenceId: null, mappedStepIndex: null, isDnc: false, isStock: true },
  { id: 'outcome-call-callback',     label: 'Callback Requested',       type: 'call', colorCode: '#f59e0b', mappedSequenceId: null, mappedStepIndex: null, isDnc: false, isStock: true },
  { id: 'outcome-call-meeting',      label: 'Meeting Booked',           type: 'call', colorCode: '#22c55e', mappedSequenceId: null, mappedStepIndex: null, isDnc: false, isStock: true },
  { id: 'outcome-call-wrongnumber',  label: 'Wrong Number',             type: 'call', colorCode: '#ef4444', mappedSequenceId: null, mappedStepIndex: null, isDnc: false, isStock: true },
  { id: 'outcome-call-gatekeeper',   label: 'Left Message with Gatekeeper', type: 'call', colorCode: '#6b7280', mappedSequenceId: null, mappedStepIndex: null, isDnc: false, isStock: true },
]

const STOCK_EMAIL_OUTCOMES = [
  { id: 'outcome-email-interested',    label: 'Replied — Interested',     type: 'email', colorCode: '#22c55e', mappedSequenceId: null, mappedStepIndex: null, isDnc: false, isStock: true },
  { id: 'outcome-email-notinterested', label: 'Replied — Not Interested', type: 'email', colorCode: '#ef4444', mappedSequenceId: null, mappedStepIndex: null, isDnc: false, isStock: true },
  { id: 'outcome-email-noresponse',    label: 'No Response',              type: 'email', colorCode: '#6b7280', mappedSequenceId: null, mappedStepIndex: null, isDnc: false, isStock: true },
  { id: 'outcome-email-bounced',       label: 'Bounced',                  type: 'email', colorCode: '#ef4444', mappedSequenceId: null, mappedStepIndex: null, isDnc: false, isStock: true },
  { id: 'outcome-email-ooo',           label: 'Out of Office',            type: 'email', colorCode: '#f59e0b', mappedSequenceId: null, mappedStepIndex: null, isDnc: false, isStock: true },
  { id: 'outcome-email-unsubscribed',  label: 'Unsubscribed',             type: 'email', colorCode: '#ef4444', mappedSequenceId: null, mappedStepIndex: null, isDnc: true,  isStock: true },
]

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
          type: data.type || 'standard', // standard | drip
          steps: [],
          isMaster: true,
          forkedFrom: null,
          forkedForContacts: [],
          includeUnsubscribeLink: false,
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
          const filteredTasks = s.tasks.filter(
            t => !(affected.some(e => e.id === t.enrollmentId) && t.status === 'pending')
          )
          const newTasks = affected.flatMap(e => generateTasks(e, updatedSeq))
          return { tasks: [...filteredTasks, ...newTasks] }
        })
      },

      duplicateSequence: (id) => {
        const seq = get().sequences.find(s => s.id === id)
        if (!seq) return null
        const newId = uuidv4()
        const newSeq = {
          ...seq,
          id: newId,
          name: `${seq.name} (copy)`,
          steps: seq.steps.map(step => ({ ...step, id: uuidv4() })),
          isMaster: true,
          forkedFrom: null,
          forkedForContacts: [],
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        }
        set(s => ({ sequences: [...s.sequences, newSeq] }))
        return newId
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

      // ── contacts ───────────────────────────────────────────────────────────
      contacts: [],

      addContact: (data) => {
        const existing = get().contacts.find(c => c.email === data.email)
        if (existing) return existing.email
        const contact = {
          email: data.email,
          firstName: data.firstName || '',
          lastName: data.lastName || '',
          company: data.company || data.business || '',
          phone: data.phone || '',
          placeholders: data.placeholders || {},
          status: 'active', // active | drip | DNC | unsubscribed
          currentSequenceId: null,
          currentStepIndex: null,
          journeyLog: [],
          enrolledDate: null,
          lastContactDate: null,
          lastContactType: null,
          lastOutcomeId: null,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        }
        set(s => ({ contacts: [...s.contacts, contact] }))
        return contact.email
      },

      updateContact: (email, patch) => {
        set(s => ({
          contacts: s.contacts.map(c =>
            c.email === email
              ? { ...c, ...patch, updatedAt: new Date().toISOString() }
              : c
          ),
        }))
      },

      deleteContact: (email) => {
        set(s => ({
          contacts: s.contacts.filter(c => c.email !== email),
        }))
      },

      bulkUpdateContacts: (emails, patch) => {
        set(s => ({
          contacts: s.contacts.map(c =>
            emails.includes(c.email)
              ? { ...c, ...patch, updatedAt: new Date().toISOString() }
              : c
          ),
        }))
      },

      addJourneyEvent: (email, event) => {
        set(s => ({
          contacts: s.contacts.map(c =>
            c.email === email
              ? {
                  ...c,
                  journeyLog: [...c.journeyLog, { ...event, timestamp: new Date().toISOString() }],
                  updatedAt: new Date().toISOString(),
                }
              : c
          ),
        }))
      },

      markContactDNC: (email) => {
        const { tasks, enrollments } = get()
        // Cancel all pending tasks for this contact
        const contactEnrollments = enrollments.filter(e => e.email === email)
        const enrollmentIds = new Set(contactEnrollments.map(e => e.id))

        set(s => ({
          contacts: s.contacts.map(c =>
            c.email === email
              ? { ...c, status: 'DNC', currentSequenceId: null, currentStepIndex: null, updatedAt: new Date().toISOString() }
              : c
          ),
          tasks: s.tasks.map(t =>
            enrollmentIds.has(t.enrollmentId) && t.status === 'pending'
              ? { ...t, status: 'cancelled' }
              : t
          ),
          enrollments: s.enrollments.map(e =>
            enrollmentIds.has(e.id) && e.status === 'active'
              ? { ...e, status: 'removed' }
              : e
          ),
        }))
      },

      markContactUnsubscribed: (email) => {
        const { enrollments } = get()
        const contactEnrollments = enrollments.filter(e => e.email === email)
        const enrollmentIds = new Set(contactEnrollments.map(e => e.id))

        set(s => ({
          contacts: s.contacts.map(c =>
            c.email === email
              ? { ...c, status: 'unsubscribed', currentSequenceId: null, currentStepIndex: null, updatedAt: new Date().toISOString() }
              : c
          ),
          tasks: s.tasks.map(t =>
            enrollmentIds.has(t.enrollmentId) && t.status === 'pending'
              ? { ...t, status: 'cancelled' }
              : t
          ),
          enrollments: s.enrollments.map(e =>
            enrollmentIds.has(e.id) && e.status === 'active'
              ? { ...e, status: 'removed' }
              : e
          ),
        }))
      },

      // ── enrollments ─────────────────────────────────────────────────────────
      enrollments: [],

      enrollContact: (sequenceId, contact, startDate) => {
        const sequence = get().sequences.find(s => s.id === sequenceId)
        if (!sequence) return null

        // Ensure contact exists in contacts database
        const existingContact = get().contacts.find(c => c.email === contact.email)
        if (!existingContact && contact.email) {
          get().addContact({
            email: contact.email,
            firstName: contact.firstName,
            lastName: contact.lastName,
            company: contact.business || contact.company || '',
            phone: contact.phone,
            placeholders: contact.customFields || {},
          })
        }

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

        const tasks = generateTasks(enrollment, sequence)

        set(s => ({
          enrollments: [...s.enrollments, enrollment],
          tasks: [...s.tasks, ...tasks],
        }))

        // Update contact record
        if (contact.email) {
          get().updateContact(contact.email, {
            currentSequenceId: sequenceId,
            currentStepIndex: 0,
            enrolledDate: new Date().toISOString(),
          })
          get().addJourneyEvent(contact.email, {
            type: 'enrolled',
            sequenceId,
            sequenceName: sequence.name,
            stepIndex: 0,
          })
        }

        return enrollment.id
      },

      bulkEnrollContacts: (sequenceId, contacts, startDate) => {
        const sequence = get().sequences.find(s => s.id === sequenceId)
        if (!sequence) return []

        const newEnrollments = []
        const newTasks = []

        for (const contact of contacts) {
          // Ensure contact in database
          const existingContact = get().contacts.find(c => c.email === contact.email)
          if (!existingContact && contact.email) {
            get().addContact({
              email: contact.email,
              firstName: contact.firstName,
              lastName: contact.lastName,
              company: contact.business || contact.company || '',
              phone: contact.phone,
              placeholders: contact.customFields || {},
            })
          }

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

        // Update contact records
        for (const contact of contacts) {
          if (contact.email) {
            get().updateContact(contact.email, {
              currentSequenceId: sequenceId,
              currentStepIndex: 0,
              enrolledDate: new Date().toISOString(),
            })
            get().addJourneyEvent(contact.email, {
              type: 'enrolled',
              sequenceId,
              sequenceName: sequence.name,
              stepIndex: 0,
            })
          }
        }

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

      completeTask: (id, outcomeId = null, outcomeNote = '') => {
        const { tasks, enrollments, sequences, contacts, outcomes, settings } = get()
        const task = tasks.find(t => t.id === id)
        if (!task) return

        const enrollment = enrollments.find(e => e.id === task.enrollmentId)
        const sequence = sequences.find(s => s.id === task.sequenceId)
        const outcome = outcomeId ? outcomes.find(o => o.id === outcomeId) : null

        // Update the task
        set(s => ({
          tasks: s.tasks.map(t =>
            t.id === id
              ? { ...t, status: 'completed', completedAt: new Date().toISOString(), outcomeId, outcomeNote }
              : t
          ),
        }))

        // Update contact record
        if (enrollment?.email) {
          get().updateContact(enrollment.email, {
            lastContactDate: new Date().toISOString(),
            lastContactType: task.type,
            lastOutcomeId: outcomeId,
          })
          get().addJourneyEvent(enrollment.email, {
            type: 'task_completed',
            sequenceId: task.sequenceId,
            sequenceName: sequence?.name,
            stepIndex: task.stepIndex,
            stepType: task.type,
            outcomeId,
            outcomeLabel: outcome?.label,
            outcomeNote,
          })
        }

        // Handle DNC outcome
        if (outcome?.isDnc && enrollment?.email) {
          get().markContactDNC(enrollment.email)
          return
        }

        // Handle outcome-based sequence routing
        if (outcome?.mappedSequenceId) {
          get().switchContactSequence(
            enrollment?.email,
            task.enrollmentId,
            outcome.mappedSequenceId,
            outcome.mappedStepIndex || 0,
            outcomeId
          )
          return
        }

        // Check if enrollment is fully complete
        const updatedTasks = get().tasks
        const remaining = updatedTasks.filter(
          t => t.enrollmentId === task.enrollmentId && t.status === 'pending'
        )
        if (remaining.length === 0) {
          set(s => ({
            enrollments: s.enrollments.map(e =>
              e.id === task.enrollmentId ? { ...e, status: 'completed' } : e
            ),
          }))

          // Check for drip enrollment
          if (enrollment?.email && settings.defaultDripSequenceId) {
            const contact = get().contacts.find(c => c.email === enrollment.email)
            if (contact && contact.status === 'active') {
              // Drip enrollment happens after the last-step outcome prompt in the UI
              // Store a flag so the UI can show the drip prompt
            }
          }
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
            t.id === id ? { ...t, status: 'pending', completedAt: null, outcomeId: null, outcomeNote: '' } : t
          ),
        }))
      },

      // ── sequence switching ──────────────────────────────────────────────────
      switchContactSequence: (email, enrollmentId, newSequenceId, newStepIndex = 0, triggeredByOutcomeId = null) => {
        const { sequences, enrollments, tasks } = get()
        const newSequence = sequences.find(s => s.id === newSequenceId)
        if (!newSequence) return

        const oldEnrollment = enrollments.find(e => e.id === enrollmentId)

        // Cancel all pending tasks from old enrollment
        set(s => ({
          tasks: s.tasks.map(t =>
            t.enrollmentId === enrollmentId && t.status === 'pending'
              ? { ...t, status: 'cancelled' }
              : t
          ),
          enrollments: s.enrollments.map(e =>
            e.id === enrollmentId
              ? { ...e, status: 'completed' }
              : e
          ),
        }))

        // Create new enrollment in the new sequence
        if (oldEnrollment) {
          get().enrollContact(newSequenceId, {
            firstName: oldEnrollment.firstName,
            lastName: oldEnrollment.lastName,
            email: oldEnrollment.email,
            phone: oldEnrollment.phone,
            business: oldEnrollment.business,
            customFields: oldEnrollment.customFields,
            notes: oldEnrollment.notes,
          }, new Date().toISOString())
        }

        // Log journey event
        if (email) {
          const outcome = triggeredByOutcomeId ? get().outcomes.find(o => o.id === triggeredByOutcomeId) : null
          get().addJourneyEvent(email, {
            type: 'sequence_switch',
            fromSequenceId: oldEnrollment?.sequenceId,
            toSequenceId: newSequenceId,
            toSequenceName: newSequence.name,
            toStepIndex: newStepIndex,
            triggeredByOutcomeId,
            triggeredByOutcomeLabel: outcome?.label,
          })
        }
      },

      // ── outcomes ────────────────────────────────────────────────────────────
      outcomes: [...STOCK_CALL_OUTCOMES, ...STOCK_EMAIL_OUTCOMES],

      addOutcome: (data) => {
        const outcome = {
          id: uuidv4(),
          label: data.label || 'New Outcome',
          type: data.type || 'call',
          colorCode: data.colorCode || '#6b7280',
          mappedSequenceId: data.mappedSequenceId || null,
          mappedStepIndex: data.mappedStepIndex || null,
          isDnc: data.isDnc || false,
          isStock: false,
        }
        set(s => ({ outcomes: [...s.outcomes, outcome] }))
        return outcome.id
      },

      updateOutcome: (id, patch) => {
        set(s => ({
          outcomes: s.outcomes.map(o => (o.id === id ? { ...o, ...patch } : o)),
        }))
      },

      deleteOutcome: (id) => {
        const outcome = get().outcomes.find(o => o.id === id)
        if (outcome?.isStock) return // Protect stock outcomes
        set(s => ({
          outcomes: s.outcomes.filter(o => o.id !== id),
        }))
      },

      // ── placeholders (global registry) ──────────────────────────────────────
      placeholders: [
        { key: 'first_name', label: 'First Name', isSystem: true },
        { key: 'last_name', label: 'Last Name', isSystem: true },
        { key: 'email', label: 'Email', isSystem: true },
        { key: 'company', label: 'Company', isSystem: true },
        { key: 'phone', label: 'Phone', isSystem: true },
      ],

      addPlaceholder: (key, label) => {
        const exists = get().placeholders.find(p => p.key === key)
        if (exists) return
        set(s => ({
          placeholders: [...s.placeholders, { key, label: label || key, isSystem: false }],
        }))
      },

      updatePlaceholder: (key, patch) => {
        set(s => ({
          placeholders: s.placeholders.map(p =>
            p.key === key ? { ...p, ...patch } : p
          ),
        }))
      },

      deletePlaceholder: (key) => {
        const p = get().placeholders.find(ph => ph.key === key)
        if (p?.isSystem) return
        set(s => ({
          placeholders: s.placeholders.filter(ph => ph.key !== key),
        }))
      },

      // ── settings ───────────────────────────────────────────────────────────
      settings: {
        defaultDripSequenceId: null,
        priorContactConfirmation: true,
        telLinkEnabled: true,
        unsubscribeLink: '',
      },

      updateSettings: (patch) => {
        set(s => ({
          settings: { ...s.settings, ...patch },
        }))
      },

      // ── selectors (derived) ──────────────────────────────────────────────────
      getEnrollmentsForSequence: (sequenceId) => {
        return get().enrollments.filter(e => e.sequenceId === sequenceId)
      },

      getTasksForEnrollment: (enrollmentId) => {
        return get().tasks.filter(t => t.enrollmentId === enrollmentId)
      },

      getContactByEmail: (email) => {
        return get().contacts.find(c => c.email === email)
      },

      getOutcomesForType: (type) => {
        return get().outcomes.filter(o => o.type === type || o.type === 'universal')
      },
    }),
    {
      name: 'sequencer-storage',
      version: 2,
      migrate: (state, version) => {
        if (version === 1) {
          return {
            ...state,
            contacts: state.contacts || [],
            outcomes: state.outcomes || [...STOCK_CALL_OUTCOMES, ...STOCK_EMAIL_OUTCOMES],
            placeholders: state.placeholders || [
              { key: 'first_name', label: 'First Name', isSystem: true },
              { key: 'last_name', label: 'Last Name', isSystem: true },
              { key: 'email', label: 'Email', isSystem: true },
              { key: 'company', label: 'Company', isSystem: true },
              { key: 'phone', label: 'Phone', isSystem: true },
            ],
            settings: state.settings || {
              defaultDripSequenceId: null,
              priorContactConfirmation: true,
              telLinkEnabled: true,
              unsubscribeLink: '',
            },
          }
        }
        return state
      },
    }
  )
)
