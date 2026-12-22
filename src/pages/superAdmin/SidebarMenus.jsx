import { useEffect, useState } from 'react';
import {
  getAllMenus, getProfiles, createMenu, updateMenu, deleteMenu,
} from '../../services/sidebarService';

const DEFAULT_PROFILES = [
  { profileCode: 'SUPER_ADMIN', name: 'Super Admin' },
  { profileCode: 'COLLEGE_ADMIN', name: 'College Admin' },
  { profileCode: 'STUDENT', name: 'Student' },
  { profileCode: 'STAFF', name: 'Staff' },
];

const emptyForm = { label: '', path: '', icon: '', sortOrder: 0, isActive: true, access: [] };

export default function SidebarMenus() {
  const [items, setItems] = useState([]);
  const [profiles, setProfiles] = useState(DEFAULT_PROFILES);
  const [form, setForm] = useState(emptyForm);
  const [editId, setEditId] = useState(null);
  const [msg, setMsg] = useState({ type: '', text: '' });
  const [saving, setSaving] = useState(false);

  const load = async () => {
    try {
      const data = await getAllMenus();
      setItems(Array.isArray(data) ? data : []);
    } catch (e) {
      setItems([]);
      setMsg({ type: 'error', text: e.message });
    }
  };

  useEffect(() => {
    load();
    getProfiles()
      .then((data) => {
        if (Array.isArray(data) && data.length) setProfiles(data);
      })
      .catch(() => {}); // keep DEFAULT_PROFILES
  }, []);

  const toggleProfile = (code) =>
    setForm((f) => ({
      ...f,
      access: f.access.includes(code) ? f.access.filter((x) => x !== code) : [...f.access, code],
    }));

  const reset = () => {
    setForm(emptyForm);
    setEditId(null);
  };

  const submit = async (e) => {
    e.preventDefault();
    if (!form.access.length) {
      setMsg({ type: 'error', text: 'Select at least one profile' });
      return;
    }
    setSaving(true);
    setMsg({ type: '', text: '' });
    const body = { ...form, sortOrder: Number(form.sortOrder) || 0 };
    try {
      if (editId) await updateMenu(editId, body);
      else await createMenu(body);
      setMsg({ type: 'success', text: editId ? 'Menu updated' : 'Menu added' });
      reset();
      load();
    } catch (err) {
      setMsg({ type: 'error', text: err.message });
    } finally {
      setSaving(false);
    }
  };

  const startEdit = (m) => {
    setEditId(m.menuId);
    setForm({
      label: m.label || '',
      path: m.path || '',
      icon: m.icon || '',
      sortOrder: m.sortOrder ?? 0,
      isActive: m.isActive !== false,
      access: Array.isArray(m.access) ? m.access : [],
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const remove = async (id) => {
    if (!window.confirm('Delete this menu item?')) return;
    try {
      await deleteMenu(id);
      if (editId === id) reset();
      load();
    } catch (err) {
      setMsg({ type: 'error', text: err.message });
    }
  };

  const field =
    'w-full rounded border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none';

  return (
    <div className="p-6">
      <h1 className="mb-1 text-2xl font-semibold">Sidebar Menu Management</h1>
      <p className="mb-6 text-sm text-gray-500">
        Add menu items and choose which profiles can see them.
      </p>

      <form onSubmit={submit} className="mb-8 max-w-3xl space-y-4 rounded-lg bg-white p-5 shadow">
        <h2 className="text-lg font-medium">{editId ? 'Edit Menu Item' : 'Add Menu Item'}</h2>

        <div className="grid gap-4 md:grid-cols-2">
          <div>
            <label className="mb-1 block text-sm font-medium">Label *</label>
            <input className={field} required value={form.label}
              onChange={(e) => setForm({ ...form, label: e.target.value })} />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium">Path *</label>
            <input className={field} required placeholder="/students" value={form.path}
              onChange={(e) => setForm({ ...form, path: e.target.value })} />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium">Icon</label>
            <input className={field} placeholder="FaUsers" value={form.icon}
              onChange={(e) => setForm({ ...form, icon: e.target.value })} />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium">Sort Order</label>
            <input className={field} type="number" value={form.sortOrder}
              onChange={(e) => setForm({ ...form, sortOrder: e.target.value })} />
          </div>
        </div>

        <div>
          <label className="mb-2 block text-sm font-medium">Access (profiles) *</label>
          <div className="flex flex-wrap gap-4">
            {profiles.map((p) => (
              <label key={p.profileCode} className="flex items-center gap-2 text-sm">
                <input type="checkbox"
                  checked={form.access.includes(p.profileCode)}
                  onChange={() => toggleProfile(p.profileCode)} />
                {p.name}
              </label>
            ))}
          </div>
        </div>

        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={form.isActive}
            onChange={(e) => setForm({ ...form, isActive: e.target.checked })} />
          Active
        </label>

        {msg.text && (
          <p className={`text-sm ${msg.type === 'error' ? 'text-red-600' : 'text-green-600'}`}>
            {msg.text}
          </p>
        )}

        <div className="flex gap-3">
          <button disabled={saving}
            className="rounded bg-blue-600 px-4 py-2 text-sm text-white hover:bg-blue-700 disabled:opacity-60">
            {saving ? 'Saving...' : editId ? 'Update Menu' : 'Add Menu'}
          </button>
          {editId && (
            <button type="button" onClick={reset}
              className="rounded border px-4 py-2 text-sm hover:bg-gray-50">
              Cancel
            </button>
          )}
        </div>
      </form>

      <div className="overflow-x-auto rounded-lg bg-white shadow">
        <table className="w-full text-sm">
          <thead className="bg-gray-100 text-left">
            <tr>
              <th className="p-3">Order</th>
              <th className="p-3">Label</th>
              <th className="p-3">Path</th>
              <th className="p-3">Icon</th>
              <th className="p-3">Access</th>
              <th className="p-3">Status</th>
              <th className="p-3" />
            </tr>
          </thead>
          <tbody>
            {items.length === 0 && (
              <tr>
                <td colSpan="7" className="p-4 text-center text-gray-500">No menu items yet</td>
              </tr>
            )}
            {items.map((m) => (
              <tr key={m.menuId} className="border-t">
                <td className="p-3">{m.sortOrder}</td>
                <td className="p-3 font-medium">{m.label}</td>
                <td className="p-3">{m.path}</td>
                <td className="p-3">{m.icon}</td>
                <td className="p-3">
                  <div className="flex flex-wrap gap-1">
                    {(Array.isArray(m.access) ? m.access : []).map((a) => (
                      <span key={a} className="rounded bg-blue-50 px-2 py-0.5 text-xs text-blue-700">
                        {a}
                      </span>
                    ))}
                  </div>
                </td>
                <td className="p-3">
                  <span className={m.isActive ? 'text-green-600' : 'text-gray-400'}>
                    {m.isActive ? 'Active' : 'Inactive'}
                  </span>
                </td>
                <td className="space-x-3 p-3 text-right">
                  <button onClick={() => startEdit(m)} className="text-blue-600 hover:underline">Edit</button>
                  <button onClick={() => remove(m.menuId)} className="text-red-600 hover:underline">Delete</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}