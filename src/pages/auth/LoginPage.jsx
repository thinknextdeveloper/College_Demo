import React, { useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { Building2, Shield, GraduationCap, ArrowLeft } from 'lucide-react';
import { getHomePathForUser } from '../../context/AuthContext';
import { clearAuthError, loginUser } from '../../redux/slices/authSlice';

// Each portal is its own card on the first screen
const PORTALS = [
  {
    key: 'SUPER_ADMIN',
    title: 'Super Admin Login',
    description:
      'For platform owners. Sign in to create and manage colleges, plans and global settings.',
    icon: Shield,
    placeholder: 'SUPER_ADMIN',
    needsCollegeCode: false,
  },
  {
    key: 'COLLEGE_ADMIN',
    title: 'College Admin Login',
    description:
      'For college administrators. Sign in with your college code to manage your campus workspace.',
    icon: Building2,
    placeholder: 'Enter username',
    needsCollegeCode: true,
  },
  {
    key: 'STUDENT',
    title: 'Student Login',
    description:
      'Sign in with your college code and UID to access your student services and account.',
    icon: GraduationCap,
    placeholder: 'Enter your UID',
    needsCollegeCode: true,
  },
];

export default function LoginPage() {
  const dispatch = useDispatch();
  const { loginStatus, error } = useSelector((state) => state.auth);
  const navigate = useNavigate();

  const [portalKey, setPortalKey] = useState(null); // null | 'superAdmin' | 'admin' | 'student'
  const [collegeCode, setCollegeCode] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const submitting = loginStatus === 'loading';

  const portal = PORTALS.find((p) => p.key === portalKey);

  const openPortal = (key) => {
    setPortalKey(key);
    setCollegeCode('');
    setUsername('');
    setPassword('');
    dispatch(clearAuthError());
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    dispatch(clearAuthError());
    try {
      const user = await dispatch(
        loginUser({
          collegeCode: portal.needsCollegeCode ? collegeCode.trim() : null,
          username: username.trim(),
          password,
          // Optional hint for the backend: 'superAdmin' | 'admin' | 'student'
          loginType: portal.key,
        })
      ).unwrap();
      navigate(getHomePathForUser(user), { replace: true });
    } catch {
      // Error state is stored and displayed via Redux state.auth.error
    }
  };

  /* ---------- Screen 1: choose a login ---------- */
  if (!portal) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-slate-900 via-brand-900 to-slate-900 p-4">
        <div className="w-full max-w-5xl">
          <div className="text-center">
            <h1 className="text-2xl font-bold text-white">Multi-College ERP</h1>
            <p className="mt-1 text-sm text-slate-300">Choose how you want to sign in</p>
          </div>

          <div className="mt-8 grid gap-6 md:grid-cols-3">
            {PORTALS.map(({ key, title, description, icon: Icon }) => (
              <div key={key} className="card flex flex-col p-8">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-brand-50 text-brand-700">
                  <Icon className="h-6 w-6" />
                </div>
                <h2 className="mt-4 text-lg font-bold text-slate-900">{title}</h2>
                <p className="mt-1 flex-1 text-sm text-slate-500">{description}</p>
                <button
                  type="button"
                  onClick={() => openPortal(key)}
                  className="btn-primary mt-6 w-full py-2.5"
                >
                  Login Now
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  /* ---------- Screen 2: login form ---------- */
  const HeaderIcon = portal.icon;

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-slate-900 via-brand-900 to-slate-900 p-4">
      <div className="card w-full max-w-md p-8">
        <button
          type="button"
          onClick={() => setPortalKey(null)}
          className="mb-4 flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-slate-700"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Back
        </button>

        <div className="text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-brand-50 text-brand-700">
            <HeaderIcon className="h-6 w-6" />
          </div>
          <h1 className="mt-4 text-2xl font-bold text-slate-900">{portal.title}</h1>
          <p className="mt-1 text-sm text-slate-500">Sign in to your isolated campus workspace</p>
        </div>

        {error && (
          <div className="mt-4 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          {portal.needsCollegeCode && (
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">College Code</label>
              <input
                className="input-field uppercase"
                placeholder="e.g. CLG001"
                value={collegeCode}
                onChange={(e) => setCollegeCode(e.target.value)}
                required
              />
            </div>
          )}

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">
              {portal.key === 'STUDENT' ? 'Username / UID' : 'Username'}
            </label>
            <input
              className="input-field"
              placeholder={portal.placeholder}
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              required
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">Password</label>
            <input
              type="password"
              className="input-field"
              placeholder="Enter password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>

          <button type="submit" disabled={submitting} className="btn-primary w-full py-2.5">
            {submitting ? 'Signing in...' : 'Sign In'}
          </button>
        </form>
      </div>
    </div>
  );
}