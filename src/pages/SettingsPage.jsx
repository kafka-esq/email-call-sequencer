import React, { useState } from 'react'
import {
  Settings, Phone, Mail, Plus, Trash2, Edit3, Save, Palette,
  GitBranch, Shield, Link, AlertCircle, ToggleLeft, ToggleRight,
  Copy, RefreshCw
} from 'lucide-react'
import { useStore } from '../store/index.js'
import ConfirmModal from '../components/ConfirmModal.jsx'
import DataBackup from '../components/DataBackup.jsx'

function OutcomeRow({ outcome, sequences, onUpdate, onDelete }) {
  const [editing, setEditing] = useState(false)
  const [form, setForm] = useState({})

  const startEdit = () => {
    setForm({
      label: outcome.label,
      colorCode: outcome.colorCode,
      mappedSequenceId: outcome.mappedSequenceId || '',
      mappedStepIndex: outcome.mappedStepIndex || 0,
      isDnc: outcome.isDnc,
    })
    setEditing(true)
  }

  const save = () => {
    onUpdate(outcome.id, {
      label: form.label,
      colorCode: form.colorCode,
      mappedSequenceId: form.mappedSequenceId || null,
      mappedStepIndex: form.mappedStepIndex ? parseInt(form.mappedStepIndex) : null,
      isDnc: form.isDnc,
    })
    setEditing(false)
  }

  const mappedSeq = outcome.mappedSequenceId ? sequences.find(s => s.id === outcome.mappedSequenceId) : null

  if (editing) {
    return (
      <tr className="bg-gray-800/30">
        <td className="px-4 py-3">
          <input
            type="color"
            value={form.colorCode}
            onChange={e => setForm(f => ({ ...f, colorCode: e.target.value }))}
            className="w-8 h-8 rounded cursor-pointer bg-transparent border-0"
          />
        </td>
        <td className="px-4 py-3">
          <input className="input text-xs py-1" value={form.label} onChange={e => setForm(f => ({ ...f, label: e.target.value }))} />
        </td>
        <td className="px-4 py-3">
          <select className="input text-xs py-1" value={form.mappedSequenceId} onChange={e => setForm(f => ({ ...f, mappedSequenceId: e.target.value }))}>
            <option value="">None</option>
            {sequences.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
        </td>
        <td className="px-4 py-3">
          <label className="flex items-center gap-2 cursor-pointer">
            <input type="checkbox" checked={form.isDnc} onChange={e => setForm(f => ({ ...f, isDnc: e.target.checked }))} className="rounded bg-gray-700 border-gray-600" />
            <span className="text-xs text-gray-400">DNC</span>
          </label>
        </td>
        <td className="px-4 py-3">
          <div className="flex items-center gap-1 justify-end">
            <button className="btn-primary btn-sm px-2 py-1" onClick={save}><Save size={11} /></button>
            <button className="btn-secondary btn-sm px-2 py-1" onClick={() => setEditing(false)}>Cancel</button>
          </div>
        </td>
      </tr>
    )
  }

  return (
    <tr className="hover:bg-gray-800/30">
      <td className="px-4 py-3">
        <div className="w-5 h-5 rounded-full" style={{ backgroundColor: outcome.colorCode }} />
      </td>
      <td className="px-4 py-3">
        <div className="flex items-center gap-2">
          <span className="text-gray-200 text-sm">{outcome.label}</span>
          {outcome.isStock && <Shield size={11} className="text-brand-400" title="Stock outcome" />}
        </div>
      </td>
      <td className="px-4 py-3 text-xs text-gray-400">
        {mappedSeq ? (
          <span className="flex items-center gap-1 text-brand-400">
            <GitBranch size={11} /> {mappedSeq.name}
          </span>
        ) : (
          <span className="text-gray-600">—</span>
        )}
      </td>
      <td className="px-4 py-3">
        {outcome.isDnc && <span className="badge bg-red-900/30 text-red-400 text-xs">DNC</span>}
      </td>
      <td className="px-4 py-3">
        <div className="flex items-center gap-1 justify-end">
          <button className="btn-ghost btn-icon text-gray-500" onClick={startEdit} title="Edit">
            <Edit3 size={13} />
          </button>
          {!outcome.isStock && (
            <button className="btn-danger btn-icon" onClick={() => onDelete(outcome)} title="Delete">
              <Trash2 size={13} />
            </button>
          )}
        </div>
      </td>
    </tr>
  )
}

function OutcomesTable({ title, icon: Icon, type, outcomes, sequences, onUpdate, onDelete, onAdd }) {
  return (
    <div className="card overflow-hidden">
      <div className="flex items-center justify-between px-5 py-4 border-b border-gray-800">
        <div className="flex items-center gap-2">
          <Icon size={15} className={type === 'call' ? 'text-emerald-400' : 'text-blue-400'} />
          <h3 className="text-sm font-semibold text-gray-200">{title}</h3>
          <span className="text-xs text-gray-500">({outcomes.length})</span>
        </div>
        <button className="btn-primary btn-sm" onClick={onAdd}>
          <Plus size={13} /> Add Outcome
        </button>
      </div>
      <table className="w-full text-sm">
        <thead className="bg-gray-800/50 text-gray-400 text-xs uppercase tracking-wider">
          <tr>
            <th className="px-4 py-2 text-left font-medium w-12">Color</th>
            <th className="px-4 py-2 text-left font-medium">Label</th>
            <th className="px-4 py-2 text-left font-medium">Maps to Sequence</th>
            <th className="px-4 py-2 text-left font-medium w-20">Flags</th>
            <th className="px-4 py-2 text-right font-medium w-24">Actions</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-800">
          {outcomes.map(o => (
            <OutcomeRow
              key={o.id}
              outcome={o}
              sequences={sequences}
              onUpdate={onUpdate}
              onDelete={onDelete}
            />
          ))}
        </tbody>
      </table>
    </div>
  )
}

export default function SettingsPage() {
  const settings = useStore(s => s.settings)
  const updateSettings = useStore(s => s.updateSettings)
  const outcomes = useStore(s => s.outcomes)
  const sequences = useStore(s => s.sequences)
  const addOutcome = useStore(s => s.addOutcome)
  const updateOutcome = useStore(s => s.updateOutcome)
  const deleteOutcome = useStore(s => s.deleteOutcome)

  const [toDelete, setToDelete] = useState(null)

  const callOutcomes = outcomes.filter(o => o.type === 'call')
  const emailOutcomes = outcomes.filter(o => o.type === 'email')
  const dripSequences = sequences.filter(s => s.type === 'drip')

  const generateUnsubLink = () => {
    const id = crypto.randomUUID ? crypto.randomUUID() : Math.random().toString(36).substr(2, 12)
    updateSettings({ unsubscribeLink: `{{unsubscribe_url}}` })
  }

  const copyToClipboard = (text) => {
    navigator.clipboard?.writeText(text)
  }

  return (
    <div className="max-w-4xl mx-auto">
      <div className="mb-6">
        <h1 className="text-xl font-bold text-gray-100">Settings</h1>
        <p className="text-sm text-gray-500 mt-0.5">Configure outcomes, drip rules, and preferences</p>
      </div>

      {/* General Settings */}
      <div className="card p-5 mb-6">
        <h2 className="text-sm font-semibold text-gray-300 uppercase tracking-wider mb-4">General</h2>

        <div className="space-y-4">
          {/* Default Drip Sequence */}
          <div className="flex items-center justify-between">
            <div>
              <label className="text-sm text-gray-200 font-medium">Default Drip Sequence</label>
              <p className="text-xs text-gray-500 mt-0.5">Contacts are enrolled here when they complete a standard sequence</p>
            </div>
            <select
              className="input max-w-xs text-sm"
              value={settings.defaultDripSequenceId || ''}
              onChange={e => updateSettings({ defaultDripSequenceId: e.target.value || null })}
            >
              <option value="">None</option>
              {sequences.map(s => (
                <option key={s.id} value={s.id}>{s.name} {s.type === 'drip' ? '(drip)' : ''}</option>
              ))}
            </select>
          </div>

          {/* Prior Contact Confirmation */}
          <div className="flex items-center justify-between">
            <div>
              <label className="text-sm text-gray-200 font-medium">Prior Contact Confirmation</label>
              <p className="text-xs text-gray-500 mt-0.5">Ask if contact occurred since last recorded activity before showing task</p>
            </div>
            <button
              className="text-2xl"
              onClick={() => updateSettings({ priorContactConfirmation: !settings.priorContactConfirmation })}
            >
              {settings.priorContactConfirmation
                ? <ToggleRight size={28} className="text-brand-400" />
                : <ToggleLeft size={28} className="text-gray-600" />}
            </button>
          </div>

          {/* Tel Link Behavior */}
          <div className="flex items-center justify-between">
            <div>
              <label className="text-sm text-gray-200 font-medium">Enable tel: Links</label>
              <p className="text-xs text-gray-500 mt-0.5">Open phone dialer when clicking call buttons (disable if no softphone)</p>
            </div>
            <button
              className="text-2xl"
              onClick={() => updateSettings({ telLinkEnabled: !settings.telLinkEnabled })}
            >
              {settings.telLinkEnabled
                ? <ToggleRight size={28} className="text-brand-400" />
                : <ToggleLeft size={28} className="text-gray-600" />}
            </button>
          </div>
        </div>
      </div>

      {/* Unsubscribe Link */}
      <div className="card p-5 mb-6">
        <h2 className="text-sm font-semibold text-gray-300 uppercase tracking-wider mb-4">Unsubscribe Link</h2>
        <p className="text-xs text-gray-500 mb-3">
          Use this placeholder in your email sequences. Recipients clicking the generated link will be automatically unsubscribed.
        </p>
        <div className="flex items-center gap-3">
          <code className="bg-gray-800 px-3 py-2 rounded-lg text-amber-300 text-sm flex-1 font-mono">
            {settings.unsubscribeLink || '{{unsubscribe_url}}'}
          </code>
          <button className="btn-secondary btn-sm" onClick={() => copyToClipboard(settings.unsubscribeLink || '{{unsubscribe_url}}')}>
            <Copy size={13} /> Copy
          </button>
        </div>
        <div className="mt-2 flex items-start gap-2 p-3 bg-amber-900/10 rounded-lg text-xs text-amber-400 border border-amber-800/30">
          <AlertCircle size={12} className="shrink-0 mt-0.5" />
          <span>When the unsubscribe link is included in a sequence, first-in-chain emails use .eml download instead of mailto.</span>
        </div>
      </div>

      {/* Call Outcomes */}
      <div className="mb-6">
        <OutcomesTable
          title="Call Outcomes"
          icon={Phone}
          type="call"
          outcomes={callOutcomes}
          sequences={sequences}
          onUpdate={updateOutcome}
          onDelete={setToDelete}
          onAdd={() => addOutcome({ type: 'call', label: 'New Call Outcome', colorCode: '#6b7280' })}
        />
      </div>

      {/* Email Outcomes */}
      <div className="mb-6">
        <OutcomesTable
          title="Email Outcomes"
          icon={Mail}
          type="email"
          outcomes={emailOutcomes}
          sequences={sequences}
          onUpdate={updateOutcome}
          onDelete={setToDelete}
          onAdd={() => addOutcome({ type: 'email', label: 'New Email Outcome', colorCode: '#6b7280' })}
        />
      </div>

      {/* Data Export */}
      <div className="card p-5 mb-6">
        <h2 className="text-sm font-semibold text-gray-300 uppercase tracking-wider mb-4">Data Management</h2>
        <div className="flex items-center gap-4">
          <DataBackup />
        </div>
      </div>

      {toDelete && (
        <ConfirmModal
          title="Delete Outcome"
          message={`Delete "${toDelete.label}"? This will not affect historical task records.`}
          confirmLabel="Delete"
          danger
          onConfirm={() => deleteOutcome(toDelete.id)}
          onClose={() => setToDelete(null)}
        />
      )}
    </div>
  )
}
