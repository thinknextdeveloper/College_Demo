import { useEffect, useState } from 'react';
import { getAllMenus, createMenu, deleteMenu } from '../services/sidebarService';

const PROFILES = ['SUPER_ADMIN', 'COLLEGE_ADMIN', 'STUDENT', 'STAFF'];
const empty = { label: '', path: '', icon: '', sortOrder: 0, access: [] };

export default function SidebarMenus() {
  const [items, setItems] = useState([]);
  const [form, setForm] = useState(empty);
  const [msg, setMsg] = useState('');

  const load = () => getAllMenus().then(setItems).catch((e) => setMsg(e.message));
  useEffect(() => { load(); }, []);

  const toggle = (p) =>
    setForm((f) => ({
      ...f,
      access: f.access.includes(p) ? f.access.filter((x) => x !== p) : [...f.access, p],
    }));

  const submit = async (e) => {
    e.preventDefault();
    try {
      await createMenu({ ...form, sortOrder: Number(form.sortOrder) });
      setMsg('Menu added');
      setForm(empty);
      load();
    } catch (err) {
      setMsg(err.message);
    }
  };

  const remove = async (id) => {
    await deleteMenu(id);
    load();
  };

  const input = 'w-full rounded border border-gray-300 px-3 py-2 text-sm';

  return (
    <div className="max-w-4xl p-6">
      <h2 className="mb-4 text-xl font-semibold">Sidebar Menu</h2>

      <form onSubmit={submit} className="mb-8 grid gap-3 rounded bg-white p-4 shadow">
        <input className={input} placeholder="Label" required value={form.label}
          onChange={(e) => setForm({ ...form, label: e.target.value })} />
        <input className={input} placeholder="Path (e.g. /students)" required value={form.path}
          onChange={(e) => setForm({ ...form, path: e.target.value })} />
        <input className={input} placeholder="Icon (e.g. FaUsers)" value={form.icon}
          onChange={(e) => setForm({ ...form, icon: e.target.value })} />
        <input className={input} type="number" placeholder="Sort order" value={form.sortOrder}
          onChange={(e) => setForm({ ...form, sortOrder: e.target.value })} />

        <div className="flex flex-wrap items-center gap-4 text-sm">
          <b>Access:</b>
          {PROFILES.map((p) => (
            <label key={p} className="flex items-center gap-1">
              <input type="checkbox" checked={form.access.includes(p)} onChange={() => toggle(p)} />
              {p}
            </label>
          ))}
        </div>

        <button className="rounded bg-blue-600 px-4 py-2 text-white hover:bg-blue-700">Add Menu</button>
        {msg && <p className="text-sm text-gray-600">{msg}</p>}
      </form>

      <table className="w-full overflow-hidden rounded bg-white text-sm shadow">
        <thead className="bg-gray-100 text-left">
          <tr>
            <th className="p-2">Label</th><th className="p-2">Path</th>
            <th className="p-2">Icon</th><th className="p-2">Access</th><th className="p-2" />
          </tr>
        </thead>
        <tbody>
          {items.map((m) => (
            <tr key={m.menuId} className="border-t">
              <td className="p-2">{m.label}</td>
              <td className="p-2">{m.path}</td>
              <td className="p-2">{m.icon}</td>
              <td className="p-2">{m.access.join(', ')}</td>
              <td className="p-2">
                <button onClick={() => remove(m.menuId)} className="text-red-600 hover:underline">Delete</button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}