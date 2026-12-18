import React, { useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import * as Icons from 'lucide-react';
import { Bell, KeyRound, LogOut, Menu, Search, X } from 'lucide-react';
import { useAuth, usePermission } from '../hooks/usePermission';
import apiClient from '../services/apiClient';

export default function BasePanelShell({ panelTitle, accentClass = 'bg-slate-900', navItems = [], enableGlobalSearch = false }) {
  const { user, logout, refreshUser } = useAuth();
  const { can, isModuleEnabled } = usePermission();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState(null);
  const [notifications, setNotifications] = useState([]);
  const [showNotifs, setShowNotifs] = useState(false);
  const [pwdModalOpen, setPwdModalOpen] = useState(false);
  const [pwdForm, setPwdForm] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
  const [pwdMsg, setPwdMsg] = useState(null);
  const [pwdSaving, setPwdSaving] = useState(false);

  const visibleNav = navItems.filter((item) => {
    if (item.moduleCode && !isModuleEnabled(item.moduleCode)) return false;
    if (item.permission && !can(item.permission)) return false;
    return true;
  });

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const handleSearch = async (e) => {
    e.preventDefault();
    if (!searchQuery.trim()) return setSearchResults(null);
    const res = await apiClient.get('/shared/search', { params: { q: searchQuery } });
    setSearchResults(res.data.data);
  };

  const toggleNotifications = async () => {
    if (!showNotifs) {
      const res = await apiClient.get('/shared/notifications');
      setNotifications(res.data.data || []);
    }
    setShowNotifs((v) => !v);
  };

  const handleChangeTempPassword = async (e) => {
    e.preventDefault();
    setPwdMsg(null);
    if (pwdForm.newPassword.length < 8) {
      setPwdMsg('New password must be at least 8 characters long.');
      return;
    }
    if (pwdForm.confirmPassword && pwdForm.newPassword !== pwdForm.confirmPassword) {
      setPwdMsg('New password and confirm password do not match.');
      return;
    }
    setPwdSaving(true);
    try {
      await apiClient.post('/auth/change-password', {
        currentPassword: pwdForm.currentPassword,
        newPassword: pwdForm.newPassword,
      });
      setPwdForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
      setPwdModalOpen(false);
      await refreshUser();
    } catch (err) {
      setPwdMsg(err.response?.data?.message || 'Failed to update password.');
    } finally {
      setPwdSaving(false);
    }
  };

  return (
    <div className="flex min-h-screen bg-slate-50">
      {/* Mobile backdrop */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-30 bg-slate-900/40 lg:hidden" onClick={() => setSidebarOpen(false)} />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-64 flex-col ${accentClass} text-white transition-transform lg:static lg:translate-x-0 ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'
          }`}
      >
        <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-white/70">{panelTitle}</p>
            <h1 className="mt-0.5 truncate text-base font-bold">
              {user?.collegeName || 'Multi-College ERP'}
            </h1>
          </div>
          <button onClick={() => setSidebarOpen(false)} className="lg:hidden">
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className={`flex-1 space-y-1 overflow-y-auto px-3 py-4 ${user?.mustChangePassword ? 'pointer-events-none opacity-50' : ''}`}>
          {visibleNav.map((item) => {
            const IconComp = Icons[item.icon] || Icons.Circle;
            return (
              <NavLink
                key={item.path}
                to={item.path}
                onClick={() => setSidebarOpen(false)}
                className={({ isActive }) =>
                  `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition ${isActive ? 'bg-white/15 text-white' : 'text-white/75 hover:bg-white/10 hover:text-white'
                  }`
                }
              >
                <IconComp className="h-4 w-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </NavLink>
            );
          })}
        </nav>

        <div className="border-t border-white/10 p-4 text-xs">
          <p className="font-semibold text-white">{user?.fullName}</p>
          <p className="text-white/70">{user?.roleName || user?.userType} {user?.collegeCode ? `• ${user.collegeCode}` : ''}</p>
          <button
            onClick={handleLogout}
            className="mt-3 flex w-full items-center justify-center gap-2 rounded-lg bg-white/10 px-3 py-2 font-medium text-white hover:bg-white/20"
          >
            <LogOut className="h-4 w-4" /> Sign Out
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex flex-1 flex-col min-w-0">
        <header className="sticky top-0 z-20 flex items-center justify-between gap-4 border-b border-slate-200 bg-white px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <button onClick={() => setSidebarOpen(true)} className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 lg:hidden">
              <Menu className="h-5 w-5" />
            </button>
            {enableGlobalSearch && (
              <form onSubmit={handleSearch} className="relative hidden sm:block">
                <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                <input
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Global search (Name, Mobile, ID, Roll No)..."
                  className="w-72 rounded-lg border border-slate-200 bg-slate-50 py-1.5 pl-9 pr-3 text-sm focus:border-brand-500 focus:bg-white focus:outline-none"
                />
              </form>
            )}
          </div>

          <div className="relative flex items-center gap-3">
            <button onClick={toggleNotifications} className="relative rounded-lg p-2 text-slate-600 hover:bg-slate-100">
              <Bell className="h-5 w-5" />
            </button>
            {showNotifs && (
              <div className="card absolute right-0 top-12 z-30 w-80 p-3 shadow-lg">
                <div className="mb-2 flex items-center justify-between">
                  <span className="text-xs font-semibold uppercase text-slate-500">Notifications</span>
                  <button onClick={() => setShowNotifs(false)} className="text-xs text-slate-400">Close</button>
                </div>
                <div className="max-h-64 space-y-2 overflow-y-auto">
                  {notifications.length === 0 ? (
                    <p className="py-4 text-center text-xs text-slate-500">No notifications</p>
                  ) : (
                    notifications.map((n) => (
                      <div key={n.NotificationId} className="rounded-lg bg-slate-50 p-2 text-xs">
                        <p className="font-semibold text-slate-800">{n.Title}</p>
                        <p className="text-slate-600">{n.Message}</p>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>
        </header>

        {searchResults && (
          <div className="border-b border-slate-200 bg-amber-50/70 px-6 py-3 text-xs">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-slate-700">Search Results for "{searchQuery}"</span>
              <button onClick={() => setSearchResults(null)} className="text-brand-700 hover:underline">Clear</button>
            </div>
            <div className="mt-2 grid gap-3 sm:grid-cols-3">
              {searchResults.students && (
                <div>
                  <p className="font-semibold text-slate-600">Students ({searchResults.students.length})</p>
                  {searchResults.students.map((s) => (
                    <p key={s.StudentId} className="text-slate-700">{s.StudentName} ({s.AdmissionNo})</p>
                  ))}
                </div>
              )}
              {searchResults.staff && (
                <div>
                  <p className="font-semibold text-slate-600">Staff ({searchResults.staff.length})</p>
                  {searchResults.staff.map((st) => (
                    <p key={st.StaffId} className="text-slate-700">{st.FullName} ({st.StaffCode})</p>
                  ))}
                </div>
              )}
              {searchResults.enquiries && (
                <div>
                  <p className="font-semibold text-slate-600">Enquiries ({searchResults.enquiries.length})</p>
                  {searchResults.enquiries.map((eq) => (
                    <p key={eq.EnquiryId} className="text-slate-700">{eq.StudentName} ({eq.EnquiryNo})</p>
                  ))}
                </div>
              )}
              {searchResults.colleges && (
                <div>
                  <p className="font-semibold text-slate-600">Colleges ({searchResults.colleges.length})</p>
                  {searchResults.colleges.map((c) => (
                    <p key={c.CollegeId} className="text-slate-700">{c.Name} ({c.CollegeCode})</p>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        <main className="flex-1 p-4 sm:p-6">
          {user?.mustChangePassword ? (
            <div className="mx-auto mt-6 max-w-md">
              <div className="card border border-amber-300 bg-white p-6 shadow-sm">
                <div className="mb-4 flex items-center gap-3 border-b border-slate-100 pb-3">
                  <div className="rounded-lg bg-amber-100 p-2 text-amber-700">
                    <KeyRound className="h-5 w-5" />
                  </div>
                  <div>
                    <h2 className="text-base font-bold text-slate-900">Password Change Required</h2>
                    <p className="text-xs text-slate-500">
                      First-time login or administrator reset requires updating your temporary password before accessing ERP modules.
                    </p>
                  </div>
                </div>
                {pwdMsg && <div className="mb-3 rounded bg-rose-50 px-3 py-2 text-xs text-rose-700">{pwdMsg}</div>}
                <form onSubmit={handleChangeTempPassword} className="space-y-3">
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-600">Current Temporary Password *</label>
                    <input
                      type="password"
                      className="input-field"
                      placeholder="Enter temporary password"
                      required
                      value={pwdForm.currentPassword}
                      onChange={(e) => setPwdForm({ ...pwdForm, currentPassword: e.target.value })}
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-600">New Password (min 8 characters) *</label>
                    <input
                      type="password"
                      className="input-field"
                      placeholder="Enter new password"
                      minLength={8}
                      required
                      value={pwdForm.newPassword}
                      onChange={(e) => setPwdForm({ ...pwdForm, newPassword: e.target.value })}
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-600">Confirm New Password *</label>
                    <input
                      type="password"
                      className="input-field"
                      placeholder="Re-enter new password"
                      minLength={8}
                      required
                      value={pwdForm.confirmPassword}
                      onChange={(e) => setPwdForm({ ...pwdForm, confirmPassword: e.target.value })}
                    />
                  </div>
                  <div className="flex items-center justify-between pt-2">
                    <button type="button" onClick={handleLogout} className="btn-secondary text-xs">
                      Sign Out
                    </button>
                    <button type="submit" disabled={pwdSaving} className="btn-primary text-xs">
                      {pwdSaving ? 'Updating...' : 'Update Password & Continue'}
                    </button>
                  </div>
                </form>
              </div>
            </div>
          ) : (
            <Outlet />
          )}
        </main>

        {pwdModalOpen && !user?.mustChangePassword && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
            <div className="card w-full max-w-md p-6">
              <div className="mb-3 flex items-center justify-between border-b pb-2">
                <h3 className="text-base font-semibold text-slate-900">Change Password</h3>
                <button onClick={() => setPwdModalOpen(false)} className="text-slate-400 hover:text-slate-600"><X className="h-4 w-4" /></button>
              </div>
              {pwdMsg && <div className="mb-3 rounded bg-rose-50 px-3 py-2 text-xs text-rose-700">{pwdMsg}</div>}
              <form onSubmit={handleChangeTempPassword} className="space-y-3">
                <input type="password" className="input-field" placeholder="Current Password" required value={pwdForm.currentPassword} onChange={(e) => setPwdForm({ ...pwdForm, currentPassword: e.target.value })} />
                <input type="password" className="input-field" placeholder="New Password (8+ chars)" minLength={8} required value={pwdForm.newPassword} onChange={(e) => setPwdForm({ ...pwdForm, newPassword: e.target.value })} />
                <input type="password" className="input-field" placeholder="Confirm New Password" minLength={8} required value={pwdForm.confirmPassword} onChange={(e) => setPwdForm({ ...pwdForm, confirmPassword: e.target.value })} />
                <div className="flex justify-end gap-2">
                  <button type="button" onClick={() => setPwdModalOpen(false)} className="btn-secondary">Cancel</button>
                  <button type="submit" disabled={pwdSaving} className="btn-primary">{pwdSaving ? 'Updating...' : 'Update Password'}</button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
