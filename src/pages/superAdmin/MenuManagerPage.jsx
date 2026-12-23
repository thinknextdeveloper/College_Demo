import React, { useCallback, useEffect, useState } from 'react';
import { ArrowDown, ArrowUp, Edit3, Plus, RefreshCw, Trash2 } from 'lucide-react';
import apiClient from '../../services/apiClient';
import { useAuth } from '../../hooks/usePermission';
import { DataTable, Modal, StatusBadge } from '../../components/common/UIPrimitives';

const EMPTY_FORM = {
  panelKey: 'COLLEGE_ADMIN',
  parentMenuId: '',
  moduleCode: '',
  menuName: '',
  menuLabel: '',
  routePath: '',
  icon: 'Circle',
  displayOrder: 100,
  requiredPermission: '',
  isVisible: true,
  isActive: true,
};

export default function MenuManagerPage() {
  const { user, refreshUser } = useAuth();
  const isSuperAdmin = user?.userType === 'SUPER_ADMIN';

  const [panelFilter, setPanelFilter] = useState(isSuperAdmin ? '' : 'COLLEGE_ADMIN');
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);

  const loadMenus = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = {};
      if (panelFilter) params.panelKey = panelFilter;
      const res = await apiClient.get('/menus/manage', { params });
      setRows(res.data.data || []);
    } catch (err) {
      setError(err?.response?.data?.message || 'Failed to load menus');
    } finally {
      setLoading(false);
    }
  }, [panelFilter]);

  useEffect(() => {
    loadMenus();
  }, [loadMenus]);

  const openCreate = () => {
    setEditing(null);
    setForm({ ...EMPTY_FORM, panelKey: panelFilter || 'COLLEGE_ADMIN' });
    setModalOpen(true);
  };

  const openEdit = (row) => {
    setEditing(row);
    setForm({
      panelKey: row.PanelKey,
      parentMenuId: row.ParentMenuId || '',
      moduleCode: row.ModuleCode || '',
      menuName: row.MenuName,
      menuLabel: row.MenuLabel,
      routePath: row.RoutePath,
      icon: row.Icon || 'Circle',
      displayOrder: row.DisplayOrder ?? 0,
      requiredPermission: row.RequiredPermission || '',
      isVisible: Boolean(row.IsVisible),
      isActive: Boolean(row.IsActive),
    });
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setError('');
    setMessage('');
    try {
      const payload = {
        panelKey: form.panelKey,
        parentMenuId: form.parentMenuId ? Number(form.parentMenuId) : null,
        moduleCode: form.moduleCode || null,
        menuName: form.menuName,
        menuLabel: form.menuLabel,
        routePath: form.routePath,
        icon: form.icon || 'Circle',
        displayOrder: Number(form.displayOrder) || 0,
        requiredPermission: form.requiredPermission || null,
        isVisible: Boolean(form.isVisible),
        isActive: Boolean(form.isActive),
      };
      if (editing) {
        await apiClient.put(`/menus/${editing.MenuId}`, payload);
        setMessage('Menu item updated. Sidebar refreshed.');
      } else {
        await apiClient.post('/menus', payload);
        setMessage('Menu item created. Sidebar refreshed.');
      }
      setModalOpen(false);
      await loadMenus();
      await refreshUser();
    } catch (err) {
      setError(err?.response?.data?.message || 'Failed to save menu item');
    }
  };

  const moveOrder = async (row, delta) => {
    setError('');
    setMessage('');
    try {
      const nextOrder = Math.max(0, Number(row.DisplayOrder || 0) + delta);
      await apiClient.patch('/menus/reorder', {
        items: [{ menuId: row.MenuId, displayOrder: nextOrder }],
      });
      setMessage(`Updated "${row.MenuLabel}" order to ${nextOrder}.`);
      await loadMenus();
      await refreshUser();
    } catch (err) {
      setError(err?.response?.data?.message || 'Failed to reorder menu item');
    }
  };

  const handleDisable = async (row) => {
    setError('');
    setMessage('');
    try {
      await apiClient.delete(`/menus/${row.MenuId}`);
      setMessage(`Disabled "${row.MenuLabel}".`);
      await loadMenus();
      await refreshUser();
    } catch (err) {
      setError(err?.response?.data?.message || 'Failed to disable menu item');
    }
  };

  const parentCandidates = rows.filter((r) => !r.ParentMenuId && r.PanelKey === form.panelKey && (!editing || r.MenuId !== editing.MenuId));

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Dynamic Menu Manager</h2>
          <p className="text-sm text-slate-500">
            Configure sidebar menus, parent/child hierarchy, ordering, icons, visibility and required permissions directly in SQL Server.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <select className="input-field w-44" value={panelFilter} onChange={(e) => setPanelFilter(e.target.value)}>
            {isSuperAdmin && <option value="">All Panels</option>}
            {isSuperAdmin && <option value="SUPER_ADMIN">SUPER_ADMIN</option>}
            <option value="COLLEGE_ADMIN">COLLEGE_ADMIN</option>
            <option value="STAFF">STAFF</option>
            <option value="STUDENT">STUDENT</option>
          </select>
          <button type="button" onClick={loadMenus} className="btn-secondary text-xs">
            <RefreshCw className="h-3.5 w-3.5" /> Refresh
          </button>
          <button type="button" onClick={openCreate} className="btn-primary text-xs">
            <Plus className="h-4 w-4" /> Add Menu
          </button>
        </div>
      </div>

      {error && <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-2 text-xs text-rose-800">{error}</div>}
      {message && <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2 text-xs text-emerald-800">{message}</div>}

      <DataTable
        keyField="MenuId"
        rows={rows}
        emptyMessage={loading ? 'Loading menus...' : 'No menu items found.'}
        columns={[
          { key: 'PanelKey', header: 'Panel' },
          { key: 'DisplayOrder', header: 'Order' },
          { key: 'MenuLabel', header: 'Label', render: (r) => <span className={r.ParentMenuId ? 'pl-4 text-slate-700' : 'font-semibold text-slate-900'}>{r.ParentMenuId ? `↳ ${r.MenuLabel}` : r.MenuLabel}</span> },
          { key: 'RoutePath', header: 'Route Path', render: (r) => <code className="text-xs text-slate-600">{r.RoutePath}</code> },
          { key: 'ModuleCode', header: 'Module', render: (r) => r.ModuleCode || '-' },
          { key: 'RequiredPermission', header: 'Permission', render: (r) => r.RequiredPermission || '-' },
          { key: 'Icon', header: 'Icon' },
          { key: 'CollegeCode', header: 'Scope', render: (r) => r.CollegeCode || 'Global' },
          { key: 'Status', header: 'Status', render: (r) => <StatusBadge status={r.IsActive && r.IsVisible ? 'ACTIVE' : 'INACTIVE'} /> },
          {
            key: 'actions',
            header: 'Actions',
            render: (r) => {
              const canEdit = isSuperAdmin || r.CollegeId === user?.collegeId;
              if (!canEdit) return <span className="text-xs text-slate-400">Global</span>;
              return (
                <div className="flex flex-wrap gap-1">
                  <button type="button" onClick={() => moveOrder(r, -5)} className="btn-secondary px-2 py-1 text-xs" title="Move Up">
                    <ArrowUp className="h-3 w-3" />
                  </button>
                  <button type="button" onClick={() => moveOrder(r, 5)} className="btn-secondary px-2 py-1 text-xs" title="Move Down">
                    <ArrowDown className="h-3 w-3" />
                  </button>
                  <button type="button" onClick={() => openEdit(r)} className="btn-secondary px-2 py-1 text-xs">
                    <Edit3 className="h-3 w-3" /> Edit
                  </button>
                  {r.IsActive && (
                    <button type="button" onClick={() => handleDisable(r)} className="btn-danger px-2 py-1 text-xs">
                      <Trash2 className="h-3 w-3" />
                    </button>
                  )}
                </div>
              );
            },
          },
        ]}
      />

      <Modal open={modalOpen} title={editing ? `Edit Menu — ${editing.MenuLabel}` : 'Add Dynamic Menu Item'} onClose={() => setModalOpen(false)}>
        <form onSubmit={handleSave} className="grid gap-3 sm:grid-cols-2">
          <select className="input-field" disabled={Boolean(editing)} value={form.panelKey} onChange={(e) => setForm({ ...form, panelKey: e.target.value })}>
            {isSuperAdmin && <option value="SUPER_ADMIN">SUPER_ADMIN</option>}
            <option value="COLLEGE_ADMIN">COLLEGE_ADMIN</option>
            <option value="STAFF">STAFF</option>
            <option value="STUDENT">STUDENT</option>
          </select>
          <select className="input-field" value={form.parentMenuId} onChange={(e) => setForm({ ...form, parentMenuId: e.target.value })}>
            <option value="">No Parent (Top-level)</option>
            {parentCandidates.map((p) => (
              <option key={p.MenuId} value={p.MenuId}>{p.MenuLabel}</option>
            ))}
          </select>
          <input className="input-field" placeholder="Menu Key / Name *" required disabled={Boolean(editing)} value={form.menuName} onChange={(e) => setForm({ ...form, menuName: e.target.value })} />
          <input className="input-field" placeholder="Menu Label *" required value={form.menuLabel} onChange={(e) => setForm({ ...form, menuLabel: e.target.value })} />
          <input className="input-field sm:col-span-2" placeholder="Route Path (e.g. /college-admin/dashboard) *" required value={form.routePath} onChange={(e) => setForm({ ...form, routePath: e.target.value })} />
          <input className="input-field" placeholder="Lucide Icon Name (e.g. Users)" value={form.icon} onChange={(e) => setForm({ ...form, icon: e.target.value })} />
          <input type="number" className="input-field" placeholder="Display Order" value={form.displayOrder} onChange={(e) => setForm({ ...form, displayOrder: e.target.value })} />
          <input className="input-field" placeholder="Module Code (optional)" value={form.moduleCode} onChange={(e) => setForm({ ...form, moduleCode: e.target.value })} />
          <input className="input-field" placeholder="Required Permission (optional)" value={form.requiredPermission} onChange={(e) => setForm({ ...form, requiredPermission: e.target.value })} />
          <label className="flex items-center gap-2 text-xs font-medium text-slate-700">
            <input type="checkbox" checked={Boolean(form.isVisible)} onChange={(e) => setForm({ ...form, isVisible: e.target.checked })} />
            Visible in Sidebar
          </label>
          <label className="flex items-center gap-2 text-xs font-medium text-slate-700">
            <input type="checkbox" checked={Boolean(form.isActive)} onChange={(e) => setForm({ ...form, isActive: e.target.checked })} />
            Active
          </label>
          <div className="sm:col-span-2 flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className="btn-secondary">Cancel</button>
            <button type="submit" className="btn-primary">{editing ? 'Update Menu' : 'Create Menu'}</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
