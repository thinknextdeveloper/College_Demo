import React, { useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import * as Icons from 'lucide-react';
import { Bell, ChevronDown, ChevronRight, KeyRound, LogOut, Menu, Search, X } from 'lucide-react';
import { useAuth, usePermission } from '../hooks/usePermission';
import { changePassword, clearSearchResults, fetchNotifications, searchGlobal } from '../redux/slices/authSlice';

const HEX_COLOR_RE = /^#[0-9a-fA-F]{6}$/;

function resolveSafeIcon(iconName) {
  if (typeof iconName !== 'string') return Icons.Circle;
  const Comp = Icons[iconName];
  return typeof Comp === 'function' || (typeof Comp === 'object' && Comp !== null) ? Comp : Icons.Circle;
}

export default function BasePanelShell({ panelTitle, accentClass = 'bg-slate-900', enableGlobalSearch = false }) {
  const dispatch = useDispatch();
  const { user, logout, refreshUser } = useAuth();
  const { can, isModuleEnabled } = usePermission();
  const { searchResults, notifications, passwordStatus } = useSelector((state) => state.auth);
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [expandedGroups, setExpandedGroups] = useState({});
  const [searchQuery, setSearchQuery] = useState('');
  const [showNotifs, setShowNotifs] = useState(false);
  const [pwdModalOpen, setPwdModalOpen] = useState(false);
  const [pwdForm, setPwdForm] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
  const [pwdMsg, setPwdMsg] = useState(null);
  const pwdSaving = passwordStatus === 'loading';

  // Database-driven menu tree from SQL Server (dbo.Menus), defensively filtered on client too
  const filterTree = (items = []) =>
    items
      .filter((item) => {
        if (item.moduleCode && !isModuleEnabled(item.moduleCode)) return false;
        if (item.permission && !can(item.permission)) return false;
        return true;
      })
      .map((item) => ({
        ...item,
        children: Array.isArray(item.children) ? filterTree(item.children) : [],
      }));

  const visibleNav = filterTree(Array.isArray(user?.menus) ? user.menus : []);
  const sidebarStyle =
    user?.themeColor && HEX_COLOR_RE.test(user.themeColor)
      ? { backgroundColor: user.themeColor }
      : undefined;

  const toggleGroup = (menuId) => {
    setExpandedGroups((prev) => ({ ...prev, [menuId]: prev[menuId] === false ? true : prev[menuId] === true ? false : false }));
  };

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const handleSearch = async (e) => {
    e.preventDefault();
    if (!searchQuery.trim()) return dispatch(clearSearchResults());
    dispatch(searchGlobal(searchQuery));
  };

  const toggleNotifications = async () => {
    if (!showNotifs) {
      dispatch(fetchNotifications());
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
    try {
      await dispatch(
        changePassword({
          currentPassword: pwdForm.currentPassword,
          newPassword: pwdForm.newPassword,
        })
      ).unwrap();
      setPwdForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
      setPwdModalOpen(false);
      await refreshUser();
    } catch (errMsg) {
      setPwdMsg(errMsg || 'Failed to update password.');
    }
  };

  const renderMenuItem = (item, depth = 0) => {
    const IconComp = resolveSafeIcon(item.icon);
    const hasChildren = Array.isArray(item.children) && item.children.length > 0;
    const isExpanded = expandedGroups[item.menuId] !== false;

    if (hasChildren) {
      return (
        <div key={item.menuId || item.path} className="space-y-0.5">
          <button
            type="button"
            onClick={() => toggleGroup(item.menuId)}
            className={`flex w-full items-center justify-between gap-2 rounded-lg px-3 py-2.5 text-sm font-medium text-white/80 transition hover:bg-white/10 hover:text-white ${depth > 0 ? 'pl-7' : ''}`}
          >
            <span className="flex items-center gap-3 min-w-0">
              <IconComp className="h-4 w-4 shrink-0" />
              <span className="truncate">{item.label}</span>
            </span>
            {isExpanded ? <ChevronDown className="h-3.5 w-3.5 shrink-0" /> : <ChevronRight className="h-3.5 w-3.5 shrink-0" />}
          </button>
          {isExpanded && (
            <div className="space-y-0.5">
              {item.children.map((child) => renderMenuItem(child, depth + 1))}
            </div>
          )}
        </div>
      );
    }

    return (
      <NavLink
        key={item.menuId || item.path}
        to={item.path}
        onClick={() => setSidebarOpen(false)}
        className={({ isActive }) =>
          `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition ${depth > 0 ? 'pl-8 text-xs' : ''} ${isActive ? 'bg-white/15 text-white' : 'text-white/75 hover:bg-white/10 hover:text-white'
          }`
        }
      >
        <IconComp className="h-4 w-4 shrink-0" />
        <span className="truncate">{item.label}</span>
      </NavLink>
    );
  };

  return (
    <div className="flex min-h-screen bg-slate-50">
      {/* Mobile backdrop */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-30 bg-slate-900/40 lg:hidden" onClick={() => setSidebarOpen(false)} />
      )}

      {/* Sidebar */}
      <aside
        style={sidebarStyle}
        className={`fixed inset-y-0 left-0 z-40 flex w-64 flex-col ${accentClass} text-white transition-transform lg:static lg:translate-x-0 ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'
          }`}
      >
        <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
          <div className="min-w-0">
            <p className="text-xs font-semibold uppercase tracking-widest text-white/70">
              {user?.roleName || panelTitle}
            </p>
            <h1 className="mt-0.5 truncate text-base font-bold">
              {user?.collegeName || 'Multi-College ERP'}
            </h1>
          </div>
          <button onClick={() => setSidebarOpen(false)} className="lg:hidden">
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className={`flex-1 space-y-1 overflow-y-auto px-3 py-4 ${user?.mustChangePassword ? 'pointer-events-none opacity-50' : ''}`}>
          {visibleNav.length === 0 ? (
            <p className="px-3 py-4 text-xs text-white/60">No menu items assigned.</p>
          ) : (
            visibleNav.map((item) => renderMenuItem(item, 0))
          )}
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
              <button onClick={() => dispatch(clearSearchResults())} className="text-brand-700 hover:underline">Clear</button>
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
