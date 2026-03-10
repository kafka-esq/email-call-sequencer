import React, { useState, useMemo } from 'react'
import {
  Tag, Plus, Trash2, Edit3, Save, Shield, AlertCircle, Search, Users
} from 'lucide-react'
import { useStore } from '../store/index.js'
import { extractPlaceholders } from '../utils/placeholders.js'
import ConfirmModal from '../components/ConfirmModal.jsx'

export default function PlaceholdersPage() {
  const placeholders = useStore(s => s.placeholders)
  const sequences = useStore(s => s.sequences)
  const contacts = useStore(s => s.contacts)
  const addPlaceholder = useStore(s => s.addPlaceholder)
  const updatePlaceholder = useStore(s => s.updatePlaceholder)
  const deletePlaceholder = useStore(s => s.deletePlaceholder)

  const [showAdd, setShowAdd] = useState(false)
  const [newKey, setNewKey] = useState('')
  const [newLabel, setNewLabel] = useState('')
  const [editingKey, setEditingKey] = useState(null)
  const [editLabel, setEditLabel] = useState('')
  const [toDelete, setToDelete] = useState(null)
  const [search, setSearch] = useState('')

  // Calculate usage stats for each placeholder
  const stats = useMemo(() => {
    const result = {}
    for (const p of placeholders) {
      const usedInSequences = sequences.filter(seq => {
        for (const step of seq.steps) {
          const all = [step.subject || '', step.body || '', step.script || ''].join(' ')
          const found = extractPlaceholders(all)
          if (found.includes(p.key)) return true
        }
        return false
      })

      const contactsWithValue = contacts.filter(c => {
        if (['first_name', 'last_name', 'email', 'company', 'phone'].includes(p.key)) {
          const fieldMap = { first_name: 'firstName', last_name: 'lastName', email: 'email', company: 'company', phone: 'phone' }
          return !!c[fieldMap[p.key]]
        }
        return !!c.placeholders?.[p.key]
      })

      result[p.key] = {
        sequenceCount: usedInSequences.length,
        sequenceNames: usedInSequences.map(s => s.name),
        contactCount: contactsWithValue.length,
      }
    }
    return result
  }, [placeholders, sequences, contacts])

  const filtered = search.trim()
    ? placeholders.filter(p => p.key.toLowerCase().includes(search.toLowerCase()) || p.label.toLowerCase().includes(search.toLowerCase()))
    : placeholders

  const handleAdd = () => {
    const key = newKey.trim().toLowerCase().replace(/\s+/g, '_')
    if (!key) return
    if (placeholders.find(p => p.key === key)) return
    addPlaceholder(key, newLabel.trim() || key)
    setNewKey('')
    setNewLabel('')
    setShowAdd(false)
  }

  const startEdit = (p) => {
    setEditingKey(p.key)
    setEditLabel(p.label)
  }

  const saveEdit = (key) => {
    updatePlaceholder(key, { label: editLabel.trim() })
    setEditingKey(null)
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-xl font-bold text-gray-100">Placeholders</h1>
          <p className="text-sm text-gray-500 mt-0.5">
            Manage placeholder variables used across sequences and contacts
          </p>
        </div>
        <button className="btn-primary" onClick={() => setShowAdd(true)}>
          <Plus size={15} /> New Placeholder
        </button>
      </div>

      {/* Search */}
      <div className="card p-3 mb-4 flex items-center gap-3">
        <Search size={14} className="text-gray-500" />
        <input
          className="input max-w-xs text-sm py-1.5"
          placeholder="Search placeholders..."
          value={search}
          onChange={e => setSearch(e.target.value)}
        />
      </div>

      {/* Add form */}
      {showAdd && (
        <div className="card p-5 mb-4">
          <h3 className="text-sm font-medium text-gray-200 mb-3">Add New Placeholder</h3>
          <div className="flex items-end gap-3">
            <div className="flex-1">
              <label className="label">Key (used in templates as {'{{key}}'})</label>
              <input
                className="input"
                placeholder="e.g. industry"
                value={newKey}
                onChange={e => setNewKey(e.target.value)}
                autoFocus
              />
            </div>
            <div className="flex-1">
              <label className="label">Display label</label>
              <input
                className="input"
                placeholder="e.g. Industry"
                value={newLabel}
                onChange={e => setNewLabel(e.target.value)}
              />
            </div>
            <button className="btn-primary btn-sm" onClick={handleAdd}>
              <Plus size={13} /> Add
            </button>
            <button className="btn-secondary btn-sm" onClick={() => setShowAdd(false)}>Cancel</button>
          </div>
        </div>
      )}

      {/* Table */}
      <div className="card overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-gray-800/50 text-gray-400 text-xs uppercase tracking-wider">
            <tr>
              <th className="px-4 py-3 text-left font-medium">Key</th>
              <th className="px-4 py-3 text-left font-medium">Label</th>
              <th className="px-4 py-3 text-left font-medium">Used in Sequences</th>
              <th className="px-4 py-3 text-left font-medium">Contacts with Value</th>
              <th className="px-4 py-3 text-right font-medium">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-800">
            {filtered.map(p => {
              const s = stats[p.key] || { sequenceCount: 0, contactCount: 0, sequenceNames: [] }
              return (
                <tr key={p.key} className="hover:bg-gray-800/30">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      <code className="bg-gray-800 px-2 py-0.5 rounded text-amber-300 text-xs">
                        {`{{${p.key}}}`}
                      </code>
                      {p.isSystem && (
                        <Shield size={12} className="text-brand-400" title="System placeholder" />
                      )}
                    </div>
                  </td>
                  <td className="px-4 py-3 text-gray-300">
                    {editingKey === p.key ? (
                      <div className="flex items-center gap-2">
                        <input
                          className="input text-xs py-1"
                          value={editLabel}
                          onChange={e => setEditLabel(e.target.value)}
                          onKeyDown={e => { if (e.key === 'Enter') saveEdit(p.key); if (e.key === 'Escape') setEditingKey(null) }}
                          autoFocus
                        />
                        <button className="btn-primary btn-sm px-2 py-1" onClick={() => saveEdit(p.key)}>
                          <Save size={11} />
                        </button>
                      </div>
                    ) : (
                      <span>{p.label}</span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-gray-400">
                    {s.sequenceCount > 0 ? (
                      <span title={s.sequenceNames.join(', ')}>{s.sequenceCount} sequence{s.sequenceCount !== 1 ? 's' : ''}</span>
                    ) : (
                      <span className="text-gray-600">None</span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-gray-400">
                    <div className="flex items-center gap-1">
                      <Users size={11} />
                      {s.contactCount}
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-1 justify-end">
                      {!p.isSystem && editingKey !== p.key && (
                        <button className="btn-ghost btn-icon text-gray-500" onClick={() => startEdit(p)} title="Rename">
                          <Edit3 size={13} />
                        </button>
                      )}
                      {!p.isSystem && (
                        <button className="btn-danger btn-icon" onClick={() => setToDelete(p)} title="Delete">
                          <Trash2 size={13} />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>

      {toDelete && (
        <ConfirmModal
          title="Delete Placeholder"
          message={`Delete {{${toDelete.key}}}? ${stats[toDelete.key]?.sequenceCount > 0 ? `Warning: This is used in ${stats[toDelete.key].sequenceCount} sequence(s).` : ''}`}
          confirmLabel="Delete"
          danger
          onConfirm={() => deletePlaceholder(toDelete.key)}
          onClose={() => setToDelete(null)}
        />
      )}
    </div>
  )
}
