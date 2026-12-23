import React, { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import * as Icons from 'lucide-react';
import { ArrowLeft } from 'lucide-react';
import apiClient from '../../services/apiClient';
import { getHomePathForUser } from '../../context/AuthContext';
import { clearAuthError, loginUser } from '../../redux/slices/authSlice';

function resolveIcon(name) {
  const Comp = typeof name === 'string' ? Icons[name] : null;
  return typeof Comp === 'function' || (typeof Comp === 'object' && Comp !== null) ? Comp : Icons.Building2;
}

export default function LoginPage() {
  const dispatch = useDispatch();
  const { loginStatus, error } = useSelector((state) => state.auth);
  const navigate = useNavigate();

  const [portals, setPortals] = useState([]);
  const [config, setConfig] = useState({
    PLATFORM_NAME: 'Multi-College ERP',
    PLATFORM_TAGLINE: 'Choose how you want to sign in',
    PLATFORM_LOGO_URL: '',
  });
  const [loadingBootstrap, setLoadingBootstrap] = useState(true);
  const [bootstrapError, setBootstrapError] = useState('');

  const [portalKey, setPortalKey] = useState(null);
  const [collegeCode, setCollegeCode] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const submitting = loginStatus === 'loading';

  useEffect(() => {
    let active = true;
    (async () => {
      setLoadingBootstrap(true);
      setBootstrapError('');
      try {
        const [portalsRes, cfgRes] = await Promise.all([
          apiClient.get('/auth/login-types'),
          apiClient.get('/auth/config'),
        ]);
        if (!active) return;
        setPortals(Array.isArray(portalsRes.data?.data) ? portalsRes.data.data : []);
        if (cfgRes.data?.data && typeof cfgRes.data.data === 'object') {
          setConfig((prev) => ({ ...prev, ...cfgRes.data.data }));
        }
      } catch (err) {
        if (!active) return;
        setBootstrapError(err?.response?.data?.message || 'Unable to load login portals from server.');
      } finally {
        if (active) setLoadingBootstrap(false);
      }
    })();
    return () => { active = false; };
  }, []);

  const portal = portals.find((p) => p.key === portalKey);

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
          collegeCode: portal.requiresCollegeCode ? collegeCode.trim() : null,
          username: username.trim(),
          password,
          loginType: portal.key,
        })
      ).unwrap();
      navigate(getHomePathForUser(user), { replace: true });
    } catch {
      // Error state is stored and displayed via Redux state.auth.error
    }
  };

  /* ---------- Screen 1: choose a database-driven login portal ---------- */
  if (!portal) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-slate-900 via-brand-900 to-slate-900 p-4">
        <div className="w-full max-w-5xl">
          <div className="text-center">
            {config.PLATFORM_LOGO_URL && (
              <img
                src={config.PLATFORM_LOGO_URL}
                alt={config.PLATFORM_NAME}
                className="mx-auto mb-3 h-12 w-auto object-contain"
              />
            )}
            <h1 className="text-2xl font-bold text-white">{config.PLATFORM_NAME}</h1>
            <p className="mt-1 text-sm text-slate-300">{config.PLATFORM_TAGLINE}</p>
          </div>

          {loadingBootstrap ? (
            <div className="mt-8 text-center text-sm text-slate-200">Loading login portals...</div>
          ) : bootstrapError ? (
            <div className="mx-auto mt-8 max-w-md rounded-lg border border-rose-300 bg-rose-50 px-4 py-3 text-center text-xs text-rose-800">
              {bootstrapError}
            </div>
          ) : portals.length === 0 ? (
            <div className="mx-auto mt-8 max-w-md rounded-lg border border-amber-300 bg-amber-50 px-4 py-3 text-center text-xs text-amber-800">
              No active login portals are configured in the database.
            </div>
          ) : (
            <div className="mt-8 grid gap-6 md:grid-cols-3">
              {portals.map((p) => {
                const Icon = resolveIcon(p.icon);
                return (
                  <div key={p.key} className="card flex flex-col p-8">
                    <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-brand-50 text-brand-700">
                      <Icon className="h-6 w-6" />
                    </div>
                    <h2 className="mt-4 text-lg font-bold text-slate-900">{p.title}</h2>
                    <p className="mt-1 flex-1 text-sm text-slate-500">{p.description}</p>
                    <button
                      type="button"
                      onClick={() => openPortal(p.key)}
                      className="btn-primary mt-6 w-full py-2.5"
                    >
                      Login Now
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    );
  }

  /* ---------- Screen 2: login form ---------- */
  const HeaderIcon = resolveIcon(portal.icon);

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
          {portal.requiresCollegeCode && (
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
              {portal.usernameLabel || 'Username / Email'}
            </label>
            <input
              className="input-field"
              placeholder={portal.usernamePlaceholder || 'Enter username or email'}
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
