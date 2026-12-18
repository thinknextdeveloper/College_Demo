import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Edit3, Eye, Plus, Search, Trash2 } from 'lucide-react';
import { Modal, StatusBadge } from '../common/UIPrimitives';
import {
  deleteMasterRecord,
  fetchMasterList,
  saveMasterRecord,
  toggleMasterRecordStatus,
} from '../../redux/slices/academicSlice';

const EMPTY_ROWS = [];

export default function MasterCrudPanel({ masterDef, lookups = {}, onChanged, extraRowAction = null }) {
  const dispatch = useDispatch();
  const rows = useSelector((state) => state.academics.mastersByEndpoint[masterDef.endpoint]) || EMPTY_ROWS;
  const endpointStatus = useSelector((state) => state.academics.masterStatusByEndpoint[masterDef.endpoint]);
  const actionStatus = useSelector((state) => state.academics.actionStatus);
  const loading = endpointStatus === 'loading';
  const saving = actionStatus === 'loading';

  const [banner, setBanner] = useState(null);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [filterVals, setFilterVals] = useState({});
  const [page, setPage] = useState(1);
  const pageSize = 10;

  const [modalMode, setModalMode] = useState(null); // 'create' | 'edit' | 'view' | null
  const [editingRow, setEditingRow] = useState(null);
  const [form, setForm] = useState({});

  const loadRows = useCallback(async () => {
    try {
      await dispatch(fetchMasterList(masterDef.endpoint)).unwrap();
    } catch (errMsg) {
      setBanner({ type: 'error', text: errMsg || `Failed to load ${masterDef.pluralLabel}.` });
    }
  }, [dispatch, masterDef.endpoint, masterDef.pluralLabel]);

  useEffect(() => {
    setSearch('');
    setStatusFilter('ALL');
    setFilterVals({});
    setPage(1);
    setBanner(null);
    loadRows();
  }, [masterDef.key, loadRows]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return rows.filter((r) => {
      if (statusFilter === 'ACTIVE' && !r.IsActive) return false;
      if (statusFilter === 'INACTIVE' && r.IsActive) return false;
      for (const f of masterDef.filters || []) {
        const fv = filterVals[f.param];
        if (fv && String(r[f.col] ?? '') !== String(fv)) return false;
      }
      if (!q) return true;
      return (masterDef.searchKeys || []).some((k) => String(r[k] || '').toLowerCase().includes(q));
    });
  }, [rows, search, statusFilter, filterVals, masterDef]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const pagedRows = useMemo(() => {
    const safePage = Math.min(page, totalPages);
    const start = (safePage - 1) * pageSize;
    return filtered.slice(start, start + pageSize);
  }, [filtered, page, totalPages]);

  const buildInitialForm = (row = null) => {
    const obj = {};
    for (const field of masterDef.fields) {
      if (row) {
        const val = row[field.col];
        if (field.type === 'checkbox') obj[field.name] = Boolean(val);
        else obj[field.name] = val === null || val === undefined ? '' : String(val);
      } else {
        obj[field.name] = field.defaultValue ?? (field.type === 'checkbox' ? Boolean(field.defaultChecked) : '');
      }
    }
    obj.isActive = row ? Boolean(row.IsActive) : true;
    return obj;
  };

  const openCreate = () => {
    setEditingRow(null);
    setForm(buildInitialForm(null));
    setModalMode('create');
    setBanner(null);
  };

  const openEdit = (row) => {
    setEditingRow(row);
    setForm(buildInitialForm(row));
    setModalMode('edit');
    setBanner(null);
  };

  const openView = (row) => {
    setEditingRow(row);
    setModalMode('view');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setBanner(null);
    try {
      const payload = { isActive: Boolean(form.isActive) };
      for (const field of masterDef.fields) {
        const raw = form[field.name];
        if (field.type === 'checkbox') {
          payload[field.name] = Boolean(raw);
        } else if (field.type === 'number' || field.type === 'selectId') {
          payload[field.name] = raw === '' || raw === null || raw === undefined ? null : Number(raw);
        } else {
          payload[field.name] = raw === '' ? null : raw;
        }
      }

      await dispatch(
        saveMasterRecord({
          endpoint: masterDef.endpoint,
          pkValue: modalMode === 'edit' && editingRow ? editingRow[masterDef.pkField] : null,
          payload,
        })
      ).unwrap();
      setBanner({
        type: 'success',
        text: `${masterDef.label} ${modalMode === 'edit' && editingRow ? 'updated' : 'created'} successfully.`,
      });
      setModalMode(null);
      await loadRows();
      if (onChanged) await onChanged();
    } catch (errMsg) {
      setBanner({ type: 'error', text: errMsg || `Failed to save ${masterDef.label}.` });
    }
  };

  const toggleStatus = async (row) => {
    setBanner(null);
    try {
      await dispatch(
        toggleMasterRecordStatus({
          endpoint: masterDef.endpoint,
          pkValue: row[masterDef.pkField],
          isActive: !row.IsActive,
        })
      ).unwrap();
      setBanner({ type: 'success', text: `${masterDef.label} ${row.IsActive ? 'deactivated' : 'activated'}.` });
      await loadRows();
      if (onChanged) await onChanged();
    } catch (errMsg) {
      setBanner({ type: 'error', text: errMsg || 'Status update failed.' });
    }
  };

  const handleDelete = async (row) => {
    setBanner(null);
    try {
      await dispatch(
        deleteMasterRecord({
          endpoint: masterDef.endpoint,
          pkValue: row[masterDef.pkField],
        })
      ).unwrap();
      setBanner({ type: 'success', text: `${masterDef.label} deleted safely.` });
      await loadRows();
      if (onChanged) await onChanged();
    } catch (errMsg) {
      setBanner({ type: 'error', text: errMsg || `Cannot delete ${masterDef.label}.` });
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-bold text-slate-900">{masterDef.pluralLabel}</h3>
          {masterDef.description && <p className="text-xs text-slate-500">{masterDef.description}</p>}
        </div>
        <button type="button" onClick={openCreate} className="btn-primary text-xs">
          <Plus className="h-3.5 w-3.5" /> Add {masterDef.label}
        </button>
      </div>

      {banner && !modalMode && (
        <div
          className={`flex items-center justify-between rounded-lg border px-3 py-2 text-xs ${
            banner.type === 'error'
              ? 'border-rose-200 bg-rose-50 text-rose-800'
              : 'border-emerald-200 bg-emerald-50 text-emerald-800'
          }`}
        >
          <span>{banner.text}</span>
          <button type="button" onClick={() => setBanner(null)} className="underline">Dismiss</button>
        </div>
      )}

      <div className="card flex flex-wrap items-center gap-3 p-3">
        <div className="relative min-w-[220px] flex-1">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            className="input-field pl-9"
            placeholder={`Search ${masterDef.pluralLabel.toLowerCase()}...`}
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
          />
        </div>

        {(masterDef.filters || []).map((f) => {
          const opts = lookups[f.lookupKey] || [];
          return (
            <select
              key={f.param}
              className="input-field w-44"
              value={filterVals[f.param] || ''}
              onChange={(e) => {
                setFilterVals({ ...filterVals, [f.param]: e.target.value });
                setPage(1);
              }}
            >
              <option value="">All {f.label}</option>
              {opts.map((o) => (
                <option key={o[f.optValue]} value={o[f.optValue]}>
                  {o[f.optLabel]}
                </option>
              ))}
            </select>
          );
        })}

        <select
          className="input-field w-36"
          value={statusFilter}
          onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}
        >
          <option value="ALL">All Statuses</option>
          <option value="ACTIVE">Active</option>
          <option value="INACTIVE">Inactive</option>
        </select>
      </div>

      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200 text-xs">
            <thead className="bg-slate-50">
              <tr>
                {masterDef.columns.map((c) => (
                  <th key={c.key} className="px-3 py-2.5 text-left font-semibold uppercase text-slate-600">
                    {c.header}
                  </th>
                ))}
                <th className="px-3 py-2.5 text-left font-semibold uppercase text-slate-600">Status</th>
                <th className="px-3 py-2.5 text-left font-semibold uppercase text-slate-600">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 bg-white">
              {loading ? (
                <tr>
                  <td colSpan={masterDef.columns.length + 2} className="px-4 py-8 text-center text-slate-500">
                    Loading {masterDef.pluralLabel.toLowerCase()}...
                  </td>
                </tr>
              ) : pagedRows.length === 0 ? (
                <tr>
                  <td colSpan={masterDef.columns.length + 2} className="px-4 py-8 text-center text-slate-500">
                    No records found.
                  </td>
                </tr>
              ) : (
                pagedRows.map((row) => (
                  <tr key={row[masterDef.pkField]} className="hover:bg-slate-50">
                    {masterDef.columns.map((c) => (
                      <td key={c.key} className="px-3 py-2 text-slate-800">
                        {c.render ? c.render(row) : (row[c.key] ?? '-')}
                      </td>
                    ))}
                    <td className="px-3 py-2">
                      <StatusBadge status={row.IsActive ? 'ACTIVE' : 'INACTIVE'} />
                    </td>
                    <td className="px-3 py-2">
                      <div className="flex flex-wrap gap-1.5">
                        {extraRowAction && extraRowAction(row)}
                        <button type="button" onClick={() => openView(row)} className="btn-secondary px-2 py-1 text-[11px]" title="View">
                          <Eye className="h-3 w-3" />
                        </button>
                        <button type="button" onClick={() => openEdit(row)} className="btn-secondary px-2 py-1 text-[11px]" title="Edit">
                          <Edit3 className="h-3 w-3" />
                        </button>
                        <button type="button" onClick={() => toggleStatus(row)} className="btn-secondary px-2 py-1 text-[11px]">
                          {row.IsActive ? 'Deactivate' : 'Activate'}
                        </button>
                        <button type="button" onClick={() => handleDelete(row)} className="btn-danger px-2 py-1 text-[11px]" title="Safe Delete">
                          <Trash2 className="h-3 w-3" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        {filtered.length > pageSize && (
          <div className="flex items-center justify-between border-t border-slate-100 px-4 py-2 text-xs text-slate-600">
            <span>Page {Math.min(page, totalPages)} of {totalPages} • Total {filtered.length}</span>
            <div className="flex gap-2">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="btn-secondary px-2 py-1 text-xs disabled:opacity-50"
              >
                Previous
              </button>
              <button
                type="button"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="btn-secondary px-2 py-1 text-xs disabled:opacity-50"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Add / Edit / View Modal */}
      <Modal
        open={Boolean(modalMode)}
        title={
          modalMode === 'view'
            ? `${masterDef.label} Details`
            : modalMode === 'edit'
              ? `Edit ${masterDef.label}`
              : `Add ${masterDef.label}`
        }
        onClose={() => !saving && setModalMode(null)}
      >
        {modalMode === 'view' && editingRow ? (
          <div className="grid gap-2 text-xs sm:grid-cols-2">
            {masterDef.fields.map((f) => (
              <div key={f.name} className="rounded bg-slate-50 p-2">
                <p className="text-slate-500">{f.label}</p>
                <p className="font-medium text-slate-900">
                  {f.displayCol ? (editingRow[f.displayCol] ?? editingRow[f.col] ?? '-') : String(editingRow[f.col] ?? '-')}
                </p>
              </div>
            ))}
            <div className="rounded bg-slate-50 p-2">
              <p className="text-slate-500">Status</p>
              <p className="font-medium">{editingRow.IsActive ? 'ACTIVE' : 'INACTIVE'}</p>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="grid gap-3 text-xs sm:grid-cols-2">
            {banner && (
              <div className="sm:col-span-2 rounded border border-rose-200 bg-rose-50 px-3 py-2 text-rose-800">
                {banner.text}
              </div>
            )}

            {masterDef.fields.map((f) => {
              if (f.type === 'checkbox') {
                return (
                  <label key={f.name} className="flex items-center gap-2 pt-2 text-slate-700">
                    <input
                      type="checkbox"
                      checked={Boolean(form[f.name])}
                      onChange={(e) => setForm({ ...form, [f.name]: e.target.checked })}
                    />
                    {f.label}
                  </label>
                );
              }

              if (f.type === 'textarea') {
                return (
                  <div key={f.name} className="sm:col-span-2">
                    <label className="mb-1 block font-medium text-slate-700">
                      {f.label} {f.required ? '*' : ''}
                    </label>
                    <textarea
                      rows={3}
                      className="input-field"
                      required={f.required}
                      placeholder={f.placeholder || ''}
                      value={form[f.name] ?? ''}
                      onChange={(e) => setForm({ ...form, [f.name]: e.target.value })}
                    />
                  </div>
                );
              }

              if (f.type === 'selectId' || f.type === 'selectStatic') {
                const options = f.type === 'selectStatic' ? (f.options || []) : (lookups[f.lookupKey] || []);
                return (
                  <div key={f.name}>
                    <label className="mb-1 block font-medium text-slate-700">
                      {f.label} {f.required ? '*' : ''}
                    </label>
                    <select
                      className="input-field"
                      required={f.required}
                      value={form[f.name] ?? ''}
                      onChange={(e) => setForm({ ...form, [f.name]: e.target.value })}
                    >
                      <option value="">{f.required ? `Select ${f.label} *` : `None / Optional`}</option>
                      {options.map((opt) => (
                        <option
                          key={f.type === 'selectStatic' ? opt.value : opt[f.optValue]}
                          value={f.type === 'selectStatic' ? opt.value : opt[f.optValue]}
                        >
                          {f.type === 'selectStatic' ? opt.label : opt[f.optLabel]}
                        </option>
                      ))}
                    </select>
                  </div>
                );
              }

              return (
                <div key={f.name}>
                  <label className="mb-1 block font-medium text-slate-700">
                    {f.label} {f.required ? '*' : ''}
                  </label>
                  <input
                    type={f.type === 'number' ? 'number' : f.type === 'date' ? 'date' : f.type === 'time' ? 'time' : 'text'}
                    step={f.step || (f.type === 'number' ? 'any' : undefined)}
                    className="input-field"
                    required={f.required}
                    placeholder={f.placeholder || ''}
                    value={form[f.name] ?? ''}
                    onChange={(e) => setForm({ ...form, [f.name]: e.target.value })}
                  />
                </div>
              );
            })}

            <label className="flex items-center gap-2 sm:col-span-2">
              <input
                type="checkbox"
                checked={Boolean(form.isActive)}
                onChange={(e) => setForm({ ...form, isActive: e.target.checked })}
              />
              Active Record
            </label>

            <div className="sm:col-span-2 flex justify-end gap-2 border-t pt-3">
              <button type="button" disabled={saving} onClick={() => setModalMode(null)} className="btn-secondary">
                Cancel
              </button>
              <button type="submit" disabled={saving} className="btn-primary">
                {saving ? 'Saving...' : modalMode === 'edit' ? 'Save Changes' : `Create ${masterDef.label}`}
              </button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
}
