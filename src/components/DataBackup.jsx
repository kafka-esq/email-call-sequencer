import React, { useRef } from 'react'
import { Download, Upload, AlertCircle } from 'lucide-react'
import { useStore } from '../store/index.js'

export default function DataBackup() {
  const fileRef = useRef(null)
  const store = useStore()

  const handleExport = () => {
    const data = {
      version: 1,
      exportedAt: new Date().toISOString(),
      sequences: store.sequences,
      enrollments: store.enrollments,
      tasks: store.tasks,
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
        // Merge: add sequences/enrollments/tasks not already present by ID
        useStore.setState(s => {
          const existingSeqIds   = new Set(s.sequences.map(x => x.id))
          const existingEnrIds   = new Set(s.enrollments.map(x => x.id))
          const existingTaskIds  = new Set(s.tasks.map(x => x.id))
          return {
            sequences:   [...s.sequences,   ...data.sequences.filter(x => !existingSeqIds.has(x.id))],
            enrollments: [...s.enrollments, ...data.enrollments.filter(x => !existingEnrIds.has(x.id))],
            tasks:       [...s.tasks,       ...data.tasks.filter(x => !existingTaskIds.has(x.id))],
          }
        })
        alert(`Imported successfully: ${data.sequences.length} sequences, ${data.enrollments.length} enrollments.`)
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
      <button
        className="btn-ghost btn-sm text-xs text-gray-500"
        title="Import from JSON backup"
        onClick={() => fileRef.current?.click()}
      >
        <Upload size={13} /> Import
      </button>
      <input
        ref={fileRef}
        type="file"
        accept=".json"
        className="hidden"
        onChange={e => handleImport(e.target.files?.[0])}
      />
    </div>
  )
}
