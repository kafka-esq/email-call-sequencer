import React, { useRef } from 'react'
import { Download, Upload } from 'lucide-react'
import { useStore } from '../store/index.js'

export default function DataBackup() {
  const fileRef = useRef(null)
  const store = useStore()

  const handleExport = () => {
    const data = {
      version: 2,
      exportedAt: new Date().toISOString(),
      sequences: store.sequences,
      enrollments: store.enrollments,
      tasks: store.tasks,
      contacts: store.contacts,
      outcomes: store.outcomes,
      placeholders: store.placeholders,
      settings: store.settings,
    }
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `sequencer-backup-${new Date().toISOString().slice(0, 10)}.json`
    a.click()
    URL.revokeObjectURL(url)
  }

  const handleImport = (file) => {
    if (!file) return
    const reader = new FileReader()
    reader.onload = (e) => {
      try {
        const data = JSON.parse(e.target.result)
        if (!data.sequences || !data.enrollments || !data.tasks) {
          alert('Invalid backup file format.')
          return
        }
        useStore.setState(s => {
          const existingSeqIds = new Set(s.sequences.map(x => x.id))
          const existingEnrIds = new Set(s.enrollments.map(x => x.id))
          const existingTaskIds = new Set(s.tasks.map(x => x.id))
          const existingContactEmails = new Set(s.contacts.map(x => x.email))
          const existingOutcomeIds = new Set(s.outcomes.map(x => x.id))
          const existingPlaceholderKeys = new Set(s.placeholders.map(x => x.key))
          return {
            sequences: [...s.sequences, ...(data.sequences || []).filter(x => !existingSeqIds.has(x.id))],
            enrollments: [...s.enrollments, ...(data.enrollments || []).filter(x => !existingEnrIds.has(x.id))],
            tasks: [...s.tasks, ...(data.tasks || []).filter(x => !existingTaskIds.has(x.id))],
            contacts: [...s.contacts, ...(data.contacts || []).filter(x => !existingContactEmails.has(x.email))],
            outcomes: [...s.outcomes, ...(data.outcomes || []).filter(x => !existingOutcomeIds.has(x.id))],
            placeholders: [...s.placeholders, ...(data.placeholders || []).filter(x => !existingPlaceholderKeys.has(x.key))],
            settings: data.settings ? { ...s.settings, ...data.settings } : s.settings,
          }
        })
        alert(`Imported successfully: ${data.sequences.length} sequences, ${data.enrollments.length} enrollments, ${(data.contacts || []).length} contacts.`)
      } catch {
        alert('Failed to parse backup file.')
      }
    }
    reader.readAsText(file)
  }

  return (
    <div className="flex items-center gap-2">
      <button className="btn-ghost btn-sm text-xs text-gray-500" onClick={handleExport} title="Export all data as JSON">
        <Download size={13} /> Export
      </button>
      <button className="btn-ghost btn-sm text-xs text-gray-500" title="Import from JSON backup" onClick={() => fileRef.current?.click()}>
        <Upload size={13} /> Import
      </button>
      <input ref={fileRef} type="file" accept=".json" className="hidden" onChange={e => handleImport(e.target.files?.[0])} />
    </div>
  )
}
