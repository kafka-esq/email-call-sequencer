import React, { useState, useRef } from 'react'
import Papa from 'papaparse'
import { Upload, AlertCircle, CheckCircle, FileText, Info, ChevronDown, ChevronUp } from 'lucide-react'
import Modal from './Modal.jsx'
import { useStore } from '../store/index.js'
import { getRequiredContactFields } from '../utils/placeholders.js'
import { format } from 'date-fns'

const COLUMN_ALIASES = {
  // first name
  first_name: 'firstName', firstname: 'firstName', first: 'firstName', 'given name': 'firstName',
  // last name
  last_name: 'lastName', lastname: 'lastName', last: 'lastName', surname: 'lastName', 'family name': 'lastName',
  // email
  email: 'email', 'email address': 'email', 'e-mail': 'email',
  // phone
  phone: 'phone', 'phone number': 'phone', mobile: 'phone', cell: 'phone', telephone: 'phone',
  // business
  business: 'business', company: 'business', organization: 'business', org: 'business',
  // notes
  notes: 'notes', note: 'notes',
}

function mapRow(row, customPlaceholders) {
  const contact = { firstName: '', lastName: '', email: '', phone: '', business: '', notes: '', customFields: {} }

  for (const [rawKey, value] of Object.entries(row)) {
    const key = rawKey.trim().toLowerCase()
    const mapped = COLUMN_ALIASES[key]
    if (mapped) {
      contact[mapped] = (value || '').trim()
    } else {
      // Check if it matches a custom placeholder
      const matchingPlaceholder = customPlaceholders.find(
        p => p.toLowerCase() === key || p.toLowerCase().replace(/\s+/g, '_') === key
      )
      if (matchingPlaceholder) {
        contact.customFields[matchingPlaceholder] = (value || '').trim()
      }
    }
  }

  return contact
}

export default function CSVImportModal({ sequence, onClose }) {
  const bulkEnroll = useStore(s => s.bulkEnrollContacts)
  const required = getRequiredContactFields(sequence)
  const fileRef = useRef(null)

  const [parsed, setParsed] = useState(null) // array of mapped contacts
  const [rawHeaders, setRawHeaders] = useState([])
  const [errors, setErrors] = useState([])
  const [startDate, setStartDate] = useState(format(new Date(), 'yyyy-MM-dd'))
  const [showPreview, setShowPreview] = useState(false)
  const [fileName, setFileName] = useState('')

  const handleFile = (file) => {
    if (!file) return
    setFileName(file.name)
    Papa.parse(file, {
      header: true,
      skipEmptyLines: true,
      complete: (results) => {
        setRawHeaders(results.meta.fields || [])
        const contacts = results.data.map(row => mapRow(row, required.customPlaceholders))

        // Validate
        const errs = []
        contacts.forEach((c, i) => {
          if (required.email && !c.email) errs.push(`Row ${i + 2}: email is required but missing.`)
          if (required.phone && !c.phone) errs.push(`Row ${i + 2}: phone is required but missing.`)
          if (!c.email && !c.phone) errs.push(`Row ${i + 2}: must have at least email or phone.`)
        })

        setErrors(errs)
        setParsed(contacts)
      },
    })
  }

  const handleDrop = (e) => {
    e.preventDefault()
    const file = e.dataTransfer.files?.[0]
    if (file?.name.endsWith('.csv')) handleFile(file)
  }

  const handleImport = () => {
    if (!parsed || errors.length > 0) return
    bulkEnroll(sequence.id, parsed, startDate)
    onClose()
  }

  const exampleCols = [
    'first_name', 'last_name', 'email', 'phone', 'business',
    ...required.customPlaceholders,
  ].join(', ')

  return (
    <Modal title="Import from CSV" onClose={onClose} size="lg">
      <div className="space-y-4">
        <div className="flex items-start gap-2 p-3 bg-brand-900/20 rounded-lg text-xs text-brand-300 border border-brand-800/40">
          <Info size={13} className="shrink-0 mt-0.5" />
          <div>
            Expected columns (flexible headers): <code className="bg-gray-800 px-1 rounded">{exampleCols}</code>
            {required.customPlaceholders.length > 0 && (
              <span className="text-amber-300"> — custom placeholder columns are also matched.</span>
            )}
          </div>
        </div>

        {/* Drop zone */}
        <div
          className={`border-2 border-dashed rounded-xl p-10 text-center transition-colors cursor-pointer ${
            parsed ? 'border-emerald-700 bg-emerald-900/10' : 'border-gray-700 hover:border-brand-600 bg-gray-800/30'
          }`}
          onDragOver={e => e.preventDefault()}
          onDrop={handleDrop}
          onClick={() => fileRef.current?.click()}
        >
          <input
            ref={fileRef}
            type="file"
            accept=".csv"
            className="hidden"
            onChange={e => handleFile(e.target.files?.[0])}
          />
          {parsed ? (
            <>
              <CheckCircle size={32} className="mx-auto text-emerald-400 mb-3" />
              <p className="text-sm font-medium text-emerald-300">{fileName}</p>
              <p className="text-xs text-gray-400 mt-1">{parsed.length} row{parsed.length !== 1 ? 's' : ''} parsed</p>
            </>
          ) : (
            <>
              <Upload size={32} className="mx-auto text-gray-600 mb-3" />
              <p className="text-sm text-gray-400">Drop a CSV file here, or click to browse</p>
              <p className="text-xs text-gray-600 mt-1">UTF-8, first row must be headers</p>
            </>
          )}
        </div>

        {/* Errors */}
        {errors.length > 0 && (
          <div className="p-3 bg-red-900/20 border border-red-800/50 rounded-lg space-y-1">
            <p className="text-xs font-medium text-red-400 flex items-center gap-1.5">
              <AlertCircle size={12} /> {errors.length} validation error{errors.length !== 1 ? 's' : ''}
            </p>
            {errors.slice(0, 8).map((e, i) => (
              <p key={i} className="text-xs text-red-300 pl-4">{e}</p>
            ))}
            {errors.length > 8 && <p className="text-xs text-red-500 pl-4">…and {errors.length - 8} more</p>}
          </div>
        )}

        {/* Preview */}
        {parsed && parsed.length > 0 && errors.length === 0 && (
          <div>
            <button
              className="btn-ghost btn-sm text-gray-400 pl-0"
              onClick={() => setShowPreview(v => !v)}
            >
              {showPreview ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
              {showPreview ? 'Hide' : 'Preview'} ({parsed.length} contacts)
            </button>
            {showPreview && (
              <div className="mt-2 overflow-x-auto rounded-lg border border-gray-800 max-h-48">
                <table className="text-xs w-full">
                  <thead className="bg-gray-800 text-gray-400 sticky top-0">
                    <tr>
                      {['firstName', 'lastName', 'email', 'phone', 'business'].map(h => (
                        <th key={h} className="px-3 py-2 text-left font-medium whitespace-nowrap">{h}</th>
                      ))}
                      {required.customPlaceholders.map(p => (
                        <th key={p} className="px-3 py-2 text-left font-medium whitespace-nowrap text-amber-400">
                          {`{{${p}}}`}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-800">
                    {parsed.slice(0, 10).map((c, i) => (
                      <tr key={i} className="hover:bg-gray-800/50">
                        <td className="px-3 py-1.5 text-gray-300">{c.firstName || '—'}</td>
                        <td className="px-3 py-1.5 text-gray-300">{c.lastName || '—'}</td>
                        <td className="px-3 py-1.5 text-gray-300">{c.email || '—'}</td>
                        <td className="px-3 py-1.5 text-gray-300">{c.phone || '—'}</td>
                        <td className="px-3 py-1.5 text-gray-300">{c.business || '—'}</td>
                        {required.customPlaceholders.map(p => (
                          <td key={p} className="px-3 py-1.5 text-amber-300">{c.customFields?.[p] || '—'}</td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* Start date */}
        {parsed && errors.length === 0 && (
          <div>
            <label className="label">Sequence start date for all imported contacts</label>
            <input
              className="input max-w-xs"
              type="date"
              value={startDate}
              onChange={e => setStartDate(e.target.value)}
            />
          </div>
        )}

        <div className="flex justify-end gap-3 pt-2">
          <button className="btn-secondary" onClick={onClose}>Cancel</button>
          <button
            className="btn-primary"
            disabled={!parsed || errors.length > 0}
            onClick={handleImport}
          >
            <Upload size={14} />
            Import {parsed ? `${parsed.length} Contact${parsed.length !== 1 ? 's' : ''}` : 'CSV'}
          </button>
        </div>
      </div>
    </Modal>
  )
}
