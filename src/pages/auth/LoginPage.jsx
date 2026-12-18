import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Building2, Shield } from 'lucide-react';
import { useAuth } from '../../hooks/usePermission';
import { getHomePathForUser } from '../../context/AuthContext';

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [mode, setMode] = useState('college'); // 'college' | 'superAdmin'
  const [collegeCode, setCollegeCode] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const user = await login({
        collegeCode: mode === 'college' ? collegeCode.trim() : null,
        username: username.trim(),
        password,
      });
      navigate(getHomePathForUser(user), { replace: true });
    } catch (err) {
      setError(err.response?.data?.message || 'Login failed. Please check your credentials.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-slate-900 via-brand-900 to-slate-900 p-4">
      <div className="card w-full max-w-md p-8">
        <div className="text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-brand-50 text-brand-700">
            {mode === 'superAdmin' ? <Shield className="h-6 w-6" /> : <Building2 className="h-6 w-6" />}
          </div>
          <h1 className="mt-4 text-2xl font-bold text-slate-900">Multi-College ERP</h1>
          <p className="mt-1 text-sm text-slate-500">Sign in to your isolated campus workspace</p>
        </div>

        <div className="mt-6 grid grid-cols-2 rounded-lg bg-slate-100 p-1">
          <button
            type="button"
            onClick={() => setMode('college')}
            className={`rounded-md py-2 text-xs font-semibold transition ${
              mode === 'college' ? 'bg-white text-brand-700 shadow-sm' : 'text-slate-600'
            }`}
          >
            College Login
          </button>
          <button
            type="button"
            onClick={() => setMode('superAdmin')}
            className={`rounded-md py-2 text-xs font-semibold transition ${
              mode === 'superAdmin' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
            }`}
          >
            Super Admin
          </button>
        </div>

        {error && (
          <div className="mt-4 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          {mode === 'college' && (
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
            <label className="mb-1 block text-xs font-medium text-slate-700">Username</label>
            <input
              className="input-field"
              placeholder={mode === 'superAdmin' ? 'superadmin' : 'Enter username'}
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
