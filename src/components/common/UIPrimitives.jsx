import React from 'react';
import { X } from 'lucide-react';

export function StatCard({ title, value, subtitle, icon: Icon, accent = 'bg-brand-50 text-brand-700' }) {
  return (
    <div className="card p-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">{title}</p>
          <p className="mt-2 text-2xl font-bold text-slate-900">{value ?? 0}</p>
          {subtitle && <p className="mt-1 text-xs text-slate-500">{subtitle}</p>}
        </div>
        {Icon && (
          <div className={`rounded-xl p-2.5 ${accent}`}>
            <Icon className="h-5 w-5" />
          </div>
        )}
      </div>
    </div>
  );
}

const BADGE_STYLES = {
  ACTIVE: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  APPROVED: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  VERIFIED: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  PRESENT: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  PUBLISHED: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  SUCCESS: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  CHECKED: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  CREATED: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  PASSWORD_RESET: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  QUEUED: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  SUBMITTED: 'bg-blue-50 text-blue-700 border-blue-200',
  NOT_CREATED: 'bg-amber-50 text-amber-700 border-amber-200',
  SKIPPED_EXISTING: 'bg-slate-100 text-slate-700 border-slate-200',
  PENDING: 'bg-amber-50 text-amber-700 border-amber-200',
  FOLLOW_UP: 'bg-amber-50 text-amber-700 border-amber-200',
  NEW: 'bg-blue-50 text-blue-700 border-blue-200',
  CONVERTED: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  REGISTRATION: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  INACTIVE: 'bg-slate-100 text-slate-700 border-slate-200',
  REJECTED: 'bg-rose-50 text-rose-700 border-rose-200',
  ABSENT: 'bg-rose-50 text-rose-700 border-rose-200',
  FAILED: 'bg-rose-50 text-rose-700 border-rose-200',
  BLOCKED: 'bg-rose-50 text-rose-700 border-rose-200',
};

export function StatusBadge({ status }) {
  const key = String(status || '').toUpperCase();
  const cls = BADGE_STYLES[key] || 'bg-slate-100 text-slate-700 border-slate-200';
  return (
    <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${cls}`}>
      {status || '-'}
    </span>
  );
}

export function DataTable({ columns, rows = [], emptyMessage = 'No records found', keyField }) {
  return (
    <div className="card overflow-hidden">
      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-slate-200 text-sm">
          <thead className="bg-slate-50">
            <tr>
              {columns.map((col) => (
                <th key={col.key} className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-600">
                  {col.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 bg-white">
            {rows.length === 0 ? (
              <tr>
                <td colSpan={columns.length} className="px-4 py-8 text-center text-slate-500">
                  {emptyMessage}
                </td>
              </tr>
            ) : (
              rows.map((row, idx) => (
                <tr key={(keyField && row[keyField]) || idx} className="hover:bg-slate-50/70">
                  {columns.map((col) => (
                    <td key={col.key} className="px-4 py-3 text-slate-700">
                      {col.render ? col.render(row) : (row[col.key] ?? '-')}
                    </td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function Modal({ open, title, onClose, children, maxWidth = 'max-w-2xl' }) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
      <div className={`card max-h-[90vh] w-full ${maxWidth} overflow-y-auto p-6`}>
        <div className="mb-4 flex items-center justify-between border-b border-slate-100 pb-3">
          <h3 className="text-lg font-semibold text-slate-900">{title}</h3>
          <button onClick={onClose} className="rounded-lg p-1 text-slate-500 hover:bg-slate-100">
            <X className="h-5 w-5" />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

export function DynamicFieldsSection({ fields = [], values = {}, onChange }) {
  if (!fields.length) return null;
  return (
    <div className="mt-4 border-t border-slate-200 pt-4">
      <h4 className="mb-3 text-xs font-semibold uppercase tracking-wider text-slate-500">Custom Fields</h4>
      <div className="grid gap-3 sm:grid-cols-2">
        {fields.filter((f) => f.IsActive).map((f) => {
          let options = [];
          if (f.OptionsJson) {
            try { options = JSON.parse(f.OptionsJson); } catch { options = []; }
          }
          return (
            <div key={f.CustomFieldId}>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                {f.FieldLabel} {f.IsRequired ? <span className="text-rose-600">*</span> : null}
              </label>
              {f.FieldType === 'SELECT' ? (
                <select
                  className="input-field"
                  required={Boolean(f.IsRequired)}
                  value={values[f.FieldKey] || ''}
                  onChange={(e) => onChange(f.FieldKey, e.target.value)}
                >
                  <option value="">Select...</option>
                  {options.map((opt) => (
                    <option key={opt} value={opt}>{opt}</option>
                  ))}
                </select>
              ) : (
                <input
                  type={f.FieldType === 'NUMBER' ? 'number' : f.FieldType === 'DATE' ? 'date' : 'text'}
                  className="input-field"
                  required={Boolean(f.IsRequired)}
                  value={values[f.FieldKey] || ''}
                  onChange={(e) => onChange(f.FieldKey, e.target.value)}
                />
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
