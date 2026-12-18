import React, { useEffect, useState } from 'react';
import { CheckCircle2, Eye, EyeOff, KeyRound, Mail, Play, Plus, Send, ShieldAlert } from 'lucide-react';
import apiClient from '../../services/apiClient';
import { DataTable, Modal, StatusBadge } from '../../components/common/UIPrimitives';

const INITIAL_GMAIL_FORM = {
  configName: 'erp_demo',
  provider: 'GMAIL',
  host: 'smtp.gmail.com',
  port: 587,
  encryptionType: 'STARTTLS',
  secure: false,
  username: '',
  password: '',
  fromEmail: '',
  fromName: 'Multi-College ERP',
  isDefault: true,
  isEnabled: true,
};

export default function SmtpManagerPage() {
  const [configs, setConfigs] = useState([]);
  const [emailLogs, setEmailLogs] = useState([]);
  const [editingId, setEditingId] = useState(null);
  const [openForm, setOpenForm] = useState(false);
  const [form, setForm] = useState(INITIAL_GMAIL_FORM);
  const [showPassword, setShowPassword] = useState(false);
  const [feedback, setFeedback] = useState(null);
  const [testEmailModal, setTestEmailModal] = useState(null);
  const [recipientEmail, setRecipientEmail] = useState('');
  const [confirmSend, setConfirmSend] = useState(false);
  const [busy, setBusy] = useState(false);

  const loadAll = async () => {
    const [cfgRes, logsRes] = await Promise.all([
      apiClient.get('/super-admin/smtp-configs'),
      apiClient.get('/super-admin/email-logs'),
    ]);
    setConfigs(cfgRes.data.data || []);
    setEmailLogs(logsRes.data.data || []);
  };

  useEffect(() => {
    loadAll();
  }, []);

  const openCreateModal = () => {
    setEditingId(null);
    setForm(INITIAL_GMAIL_FORM);
    setShowPassword(false);
    setOpenForm(true);
  };

  const openEditModal = (cfg) => {
    setEditingId(cfg.SmtpConfigId);
    setForm({
      configName: cfg.ConfigName,
      provider: cfg.Provider,
      host: cfg.Host,
      port: cfg.Port,
      encryptionType: cfg.EncryptionType,
      secure: Boolean(cfg.Secure),
      username: cfg.Username || '',
      password: '',
      fromEmail: cfg.FromEmail || cfg.Username || '',
      fromName: cfg.FromName || 'Multi-College ERP',
      isDefault: Boolean(cfg.IsDefault),
      isEnabled: Boolean(cfg.IsEnabled),
    });
    setShowPassword(false);
    setOpenForm(true);
  };

  const handleProviderChange = (provider) => {
    if (provider === 'GMAIL') {
      setForm((prev) => ({
        ...prev,
        provider: 'GMAIL',
        host: 'smtp.gmail.com',
        port: 587,
        encryptionType: 'STARTTLS',
        secure: false,
      }));
    } else {
      setForm((prev) => ({ ...prev, provider: 'CUSTOM' }));
    }
  };

  const saveConfig = async (e) => {
    e.preventDefault();
    setBusy(true);
    setFeedback(null);
    try {
      const payload = {
        ...form,
        fromEmail: form.fromEmail || form.username,
        port: Number(form.port),
      };
      if (editingId) {
        await apiClient.put(`/super-admin/smtp-configs/${editingId}`, payload);
        setFeedback({ type: 'success', text: `SMTP configuration "${form.configName}" updated and encrypted securely.` });
      } else {
        await apiClient.post('/super-admin/smtp-configs', payload);
        setFeedback({ type: 'success', text: `SMTP configuration "${form.configName}" created and encrypted securely.` });
      }
      setOpenForm(false);
      await loadAll();
    } catch (err) {
      setFeedback({ type: 'error', text: err.response?.data?.message || 'Failed to save SMTP configuration.' });
    } finally {
      setBusy(false);
    }
  };

  const setDefault = async (cfg) => {
    await apiClient.patch(`/super-admin/smtp-configs/${cfg.SmtpConfigId}/default`);
    await loadAll();
  };

  const toggleEnabled = async (cfg) => {
    try {
      await apiClient.patch(`/super-admin/smtp-configs/${cfg.SmtpConfigId}/status`, { isEnabled: !cfg.IsEnabled });
      await loadAll();
    } catch (err) {
      setFeedback({ type: 'error', text: err.response?.data?.message || 'Could not update SMTP status.' });
    }
  };

  const testConnection = async (cfg) => {
    setBusy(true);
    setFeedback(null);
    try {
      const res = await apiClient.post(`/super-admin/smtp-configs/${cfg.SmtpConfigId}/test-connection`);
      setFeedback({ type: 'success', text: res.data.message });
    } catch (err) {
      setFeedback({ type: 'error', text: err.response?.data?.message || 'SMTP connection verification failed.' });
    } finally {
      setBusy(false);
      await loadAll();
    }
  };

  const handleSendTestEmail = async (e) => {
    e.preventDefault();
    if (!testEmailModal) return;
    setBusy(true);
    setFeedback(null);
    try {
      const res = await apiClient.post(`/super-admin/smtp-configs/${testEmailModal.SmtpConfigId}/send-test`, {
        recipientEmail: recipientEmail.trim(),
        subject: 'Multi-College ERP - SMTP Test Email',
        confirmSend,
      });
      setFeedback({ type: 'success', text: res.data.message });
      setTestEmailModal(null);
      setRecipientEmail('');
      setConfirmSend(false);
    } catch (err) {
      setFeedback({ type: 'error', text: err.response?.data?.message || 'Failed to send test email.' });
    } finally {
      setBusy(false);
      await loadAll();
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-slate-900">SMTP Manager (Email-Only External Notifications)</h2>
          <p className="text-sm text-slate-500">
            Configure Gmail SMTP with AES-256-GCM encrypted App Password storage and verify real delivery
          </p>
        </div>
        <button onClick={openCreateModal} className="btn-primary">
          <Plus className="h-4 w-4" /> Add SMTP Configuration
        </button>
      </div>

      {/* Google App Password Instructions Card */}
      <div className="card border-blue-200 bg-blue-50/60 p-5">
        <div className="flex items-start gap-3">
          <KeyRound className="mt-0.5 h-5 w-5 shrink-0 text-brand-700" />
          <div className="space-y-2 text-xs text-slate-700">
            <h3 className="text-sm font-semibold text-slate-900">Google App Password Setup Instructions (Gmail SMTP)</h3>
            <ol className="list-decimal space-y-1 pl-4">
              <li>
                Open{' '}
                <a href="https://myaccount.google.com/security" target="_blank" rel="noreferrer" className="font-semibold text-brand-700 underline">
                  https://myaccount.google.com/security
                </a>
              </li>
              <li>Enable <strong>2-Step Verification</strong> on your Google Account.</li>
              <li>
                Open{' '}
                <a href="https://myaccount.google.com/apppasswords" target="_blank" rel="noreferrer" className="font-semibold text-brand-700 underline">
                  https://myaccount.google.com/apppasswords
                </a>
              </li>
              <li>
                Generate an App Password using the name <code className="rounded bg-white px-1.5 py-0.5 font-semibold text-slate-900">erp_demo</code>.
              </li>
              <li>Enter your Gmail address and the generated 16-character App Password in the SMTP Manager password field (never use your normal Gmail login password).</li>
            </ol>
            <div className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 p-2.5 text-amber-900">
              <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
              <span>
                If Google App Passwords are unavailable for your Google account or Workspace policy, use <strong>OAuth2</strong> or{' '}
                <strong>Google Workspace SMTP Relay</strong> as an alternative.
              </span>
            </div>
          </div>
        </div>
      </div>

      {feedback && (
        <div
          className={`rounded-lg border px-4 py-3 text-xs font-medium ${
            feedback.type === 'success'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
              : 'border-rose-200 bg-rose-50 text-rose-800'
          }`}
        >
          {feedback.text}
        </div>
      )}

      {/* Configured SMTP Profiles */}
      <DataTable
        keyField="SmtpConfigId"
        rows={configs}
        columns={[
          { key: 'ConfigName', header: 'Config Name' },
          { key: 'Provider', header: 'Provider' },
          { key: 'Host', header: 'Host / Port', render: (r) => `${r.Host}:${r.Port} (${r.EncryptionType})` },
          { key: 'Username', header: 'SMTP Username', render: (r) => r.Username || <span className="text-amber-600">Not Set</span> },
          { key: 'HasPassword', header: 'Password', render: (r) => (r.HasPassword ? 'Encrypted (AES-256-GCM)' : 'Not Set') },
          { key: 'IsDefault', header: 'Default', render: (r) => (r.IsDefault ? <StatusBadge status="ACTIVE" /> : 'No') },
          { key: 'IsEnabled', header: 'Enabled', render: (r) => <StatusBadge status={r.IsEnabled ? 'ACTIVE' : 'INACTIVE'} /> },
          {
            key: 'LastTestStatus',
            header: 'Last Test Result',
            render: (r) => (
              <div className="space-y-0.5">
                <StatusBadge status={r.LastTestStatus} />
                {r.LastTestMessage && <p className="max-w-xs truncate text-[11px] text-slate-500" title={r.LastTestMessage}>{r.LastTestMessage}</p>}
              </div>
            ),
          },
          {
            key: 'actions',
            header: 'Actions',
            render: (r) => (
              <div className="flex flex-wrap gap-1.5">
                <button onClick={() => openEditModal(r)} className="btn-secondary px-2 py-1 text-xs">Edit</button>
                {!r.IsDefault && (
                  <button onClick={() => setDefault(r)} className="btn-secondary px-2 py-1 text-xs">Set Default</button>
                )}
                <button onClick={() => toggleEnabled(r)} className="btn-secondary px-2 py-1 text-xs">
                  {r.IsEnabled ? 'Disable' : 'Enable'}
                </button>
                <button disabled={busy} onClick={() => testConnection(r)} className="btn-secondary px-2 py-1 text-xs">
                  <Play className="h-3 w-3" /> Test Connection
                </button>
                <button
                  disabled={busy}
                  onClick={() => {
                    setTestEmailModal(r);
                    setRecipientEmail('');
                    setConfirmSend(false);
                  }}
                  className="btn-primary px-2 py-1 text-xs"
                >
                  <Send className="h-3 w-3" /> Send Test Email
                </button>
              </div>
            ),
          },
        ]}
      />

      {/* Email Delivery Logs */}
      <div className="space-y-2">
        <h3 className="flex items-center gap-2 text-sm font-semibold text-slate-800">
          <Mail className="h-4 w-4 text-brand-700" /> Email Delivery Logs (`dbo.EmailLogs`)
        </h3>
        <DataTable
          keyField="EmailLogId"
          rows={emailLogs}
          columns={[
            { key: 'RecipientEmail', header: 'Recipient' },
            { key: 'TemplateCode', header: 'Template' },
            { key: 'Subject', header: 'Subject' },
            { key: 'AttemptCount', header: 'Attempts', render: (r) => `${r.AttemptCount}/${r.MaxAttempts}` },
            { key: 'Status', header: 'Status', render: (r) => <StatusBadge status={r.Status} /> },
            { key: 'ErrorMessage', header: 'Error / MessageId', render: (r) => r.ErrorMessage || r.MessageId || '-' },
            { key: 'CreatedAt', header: 'Timestamp', render: (r) => String(r.CreatedAt).slice(0, 19).replace('T', ' ') },
          ]}
        />
      </div>

      {/* Add / Edit SMTP Modal */}
      <Modal open={openForm} title={editingId ? `Edit SMTP Config — ${form.configName}` : 'Add SMTP Configuration'} onClose={() => setOpenForm(false)}>
        <form onSubmit={saveConfig} className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">Configuration Name *</label>
            <input className="input-field" required value={form.configName} onChange={(e) => setForm({ ...form, configName: e.target.value })} />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">Provider *</label>
            <select className="input-field" value={form.provider} onChange={(e) => handleProviderChange(e.target.value)}>
              <option value="GMAIL">Gmail (smtp.gmail.com:587 STARTTLS)</option>
              <option value="CUSTOM">Custom SMTP</option>
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">SMTP Host *</label>
            <input className="input-field" required disabled={form.provider === 'GMAIL'} value={form.host} onChange={(e) => setForm({ ...form, host: e.target.value })} />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">Port *</label>
              <input type="number" className="input-field" required disabled={form.provider === 'GMAIL'} value={form.port} onChange={(e) => setForm({ ...form, port: e.target.value })} />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">Encryption *</label>
              <select
                className="input-field"
                disabled={form.provider === 'GMAIL'}
                value={form.encryptionType}
                onChange={(e) => setForm({ ...form, encryptionType: e.target.value, secure: e.target.value === 'SSL_TLS' })}
              >
                <option value="STARTTLS">STARTTLS</option>
                <option value="SSL_TLS">SSL/TLS</option>
                <option value="NONE">None</option>
              </select>
            </div>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">Gmail / SMTP Username *</label>
            <input
              type="email"
              className="input-field"
              placeholder="your.address@gmail.com"
              required
              value={form.username}
              onChange={(e) => setForm({ ...form, username: e.target.value, fromEmail: prevFromMatches(form.fromEmail, form.username) ? e.target.value : form.fromEmail })}
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">
              Google App Password {editingId ? '(leave blank to keep existing)' : '*'}
            </label>
            <div className="relative">
              <input
                type={showPassword ? 'text' : 'password'}
                className="input-field pr-9"
                placeholder="16-char Google App Password"
                required={!editingId}
                autoComplete="new-password"
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                className="absolute right-2.5 top-2.5 text-slate-400 hover:text-slate-600"
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">From Email *</label>
            <input type="email" className="input-field" placeholder="Same Gmail address" required value={form.fromEmail} onChange={(e) => setForm({ ...form, fromEmail: e.target.value })} />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">From Name *</label>
            <input className="input-field" required value={form.fromName} onChange={(e) => setForm({ ...form, fromName: e.target.value })} />
          </div>
          <label className="flex items-center gap-2 text-xs font-medium text-slate-700">
            <input type="checkbox" checked={form.isDefault} onChange={(e) => setForm({ ...form, isDefault: e.target.checked })} />
            Set as Default SMTP Configuration
          </label>
          <label className="flex items-center gap-2 text-xs font-medium text-slate-700">
            <input type="checkbox" checked={form.isEnabled} onChange={(e) => setForm({ ...form, isEnabled: e.target.checked })} />
            Enable Configuration
          </label>
          <div className="sm:col-span-2 flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setOpenForm(false)} className="btn-secondary">Cancel</button>
            <button type="submit" disabled={busy} className="btn-primary">
              <CheckCircle2 className="h-4 w-4" /> Save Encrypted Config
            </button>
          </div>
        </form>
      </Modal>

      {/* Send Real Test Email Confirmation Modal */}
      <Modal open={Boolean(testEmailModal)} title={`Send Test Email — ${testEmailModal?.ConfigName}`} onClose={() => setTestEmailModal(null)}>
        <form onSubmit={handleSendTestEmail} className="space-y-4">
          <p className="text-xs text-slate-600">
            This will send a real test email using <strong>{testEmailModal?.Host}:{testEmailModal?.Port}</strong> as{' '}
            <strong>{testEmailModal?.FromEmail || testEmailModal?.Username}</strong> and record the SMTP result in <code className="rounded bg-slate-100 px-1">dbo.EmailLogs</code>.
          </p>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">Test Recipient Email Address *</label>
            <input
              type="email"
              className="input-field"
              placeholder="recipient@example.com"
              required
              value={recipientEmail}
              onChange={(e) => setRecipientEmail(e.target.value)}
            />
          </div>
          <label className="flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs font-medium text-slate-700">
            <input type="checkbox" required checked={confirmSend} onChange={(e) => setConfirmSend(e.target.checked)} />
            I confirm sending a real test email to the recipient address entered above.
          </label>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setTestEmailModal(null)} className="btn-secondary">Cancel</button>
            <button type="submit" disabled={busy || !confirmSend} className="btn-primary">
              <Send className="h-4 w-4" /> {busy ? 'Sending...' : 'Send Test Email'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

function prevFromMatches(fromEmail, prevUser) {
  return !fromEmail || fromEmail === prevUser;
}
