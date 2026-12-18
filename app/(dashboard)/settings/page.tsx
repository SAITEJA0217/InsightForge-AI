'use client';

import React, { useState, useEffect } from 'react';
import { Bell, Mail, Save, Loader2, Server } from 'lucide-react';
import { useToast } from '@/hooks/useToast';

export default function SettingsPage() {
  const { success, error: showError } = useToast();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [displayName, setDisplayName] = useState('Workspace User');
  const [notificationsEnabled, setNotificationsEnabled] = useState(true);
  const [weeklyDigestEnabled, setWeeklyDigestEnabled] = useState(true);

  useEffect(() => {
    async function loadSettings() {
      try {
        const res = await fetch('/api/profile', { cache: 'no-store' });
        const data = await res.json();
        if (res.ok && data.success && data.profile) {
          setDisplayName(data.profile.displayName || 'Workspace User');
          setNotificationsEnabled(data.profile.notificationsEnabled ?? true);
          setWeeklyDigestEnabled(data.profile.weeklyDigestEnabled ?? true);
        }
      } catch {
        showError('Error', 'Unable to load workspace settings.');
      } finally {
        setLoading(false);
      }
    }
    loadSettings();
  }, [showError]);

  const handleSave = async () => {
    setSaving(true);
    try {
      const res = await fetch('/api/profile', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          displayName,
          notificationsEnabled,
          weeklyDigestEnabled,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Failed to save settings');
      }
      success('Settings Saved', 'Your notification and workspace preferences are updated.');
    } catch (err) {
      showError('Save Error', err instanceof Error ? err.message : 'Unable to save settings');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="py-20 flex items-center justify-center text-slate-400 gap-2">
        <Loader2 className="w-5 h-5 animate-spin text-sky-400" />
        <span>Loading settings...</span>
      </div>
    );
  }

  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">Settings</h1>
        <p className="text-sm text-slate-400 mt-1">
          Configure workspace notifications, digest preferences, and review integration status.
        </p>
      </div>

      <div className="p-6 rounded-2xl bg-slate-900/60 border border-slate-800/80 space-y-5">
        <h2 className="text-lg font-bold text-white flex items-center gap-2">
          <Bell className="w-5 h-5 text-sky-400" />
          <span>Notifications & Alerts</span>
        </h2>

        <label className="flex items-center justify-between gap-4 p-4 rounded-xl bg-slate-950/70 border border-slate-800 cursor-pointer">
          <div>
            <div className="text-sm font-semibold text-white">Audit Completion Alerts</div>
            <div className="text-xs text-slate-400">Receive notifications when AI lead enrichment & PDF generation completes.</div>
          </div>
          <input
            type="checkbox"
            checked={notificationsEnabled}
            onChange={(e) => setNotificationsEnabled(e.target.checked)}
            className="w-5 h-5 accent-sky-500"
          />
        </label>

        <label className="flex items-center justify-between gap-4 p-4 rounded-xl bg-slate-950/70 border border-slate-800 cursor-pointer">
          <div className="flex items-start gap-3">
            <Mail className="w-4 h-4 text-indigo-400 mt-0.5 shrink-0" />
            <div>
              <div className="text-sm font-semibold text-white">Weekly SaaS Performance Digest</div>
              <div className="text-xs text-slate-400">Summary of lead conversions, revenue trends, and AI recommendations.</div>
            </div>
          </div>
          <input
            type="checkbox"
            checked={weeklyDigestEnabled}
            onChange={(e) => setWeeklyDigestEnabled(e.target.checked)}
            className="w-5 h-5 accent-sky-500"
          />
        </label>

        <button
          type="button"
          onClick={handleSave}
          disabled={saving}
          className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-sky-500 to-indigo-500 hover:from-sky-400 hover:to-indigo-400 text-white text-sm font-semibold inline-flex items-center gap-2 disabled:opacity-60 transition-all"
        >
          {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
          <span>{saving ? 'Saving...' : 'Save Preferences'}</span>
        </button>
      </div>

      <div className="p-6 rounded-2xl bg-slate-900/60 border border-slate-800/80 space-y-4">
        <h2 className="text-lg font-bold text-white flex items-center gap-2">
          <Server className="w-5 h-5 text-emerald-400" />
          <span>Integration Architecture</span>
        </h2>
        <p className="text-xs text-slate-400">
          API credentials are managed exclusively on the server via environment variables and are never exposed to the browser.
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          <div className="p-3.5 rounded-xl bg-slate-950/70 border border-slate-800">
            <div className="font-semibold text-white">Firebase Auth & Firestore</div>
            <div className="text-slate-400 mt-0.5">Session verification + user-scoped persistence with local fallback</div>
          </div>
          <div className="p-3.5 rounded-xl bg-slate-950/70 border border-slate-800">
            <div className="font-semibold text-white">Gemini 2.5 Flash</div>
            <div className="text-slate-400 mt-0.5">Lead audit generation & context-aware AI assistant</div>
          </div>
          <div className="p-3.5 rounded-xl bg-slate-950/70 border border-slate-800">
            <div className="font-semibold text-white">Puppeteer & Resend</div>
            <div className="text-slate-400 mt-0.5">Executive PDF rendering & automated email delivery</div>
          </div>
          <div className="p-3.5 rounded-xl bg-slate-950/70 border border-slate-800">
            <div className="font-semibold text-white">Google Sheets & Drive</div>
            <div className="text-slate-400 mt-0.5">Pipeline row logging & PDF archival</div>
          </div>
        </div>
      </div>
    </div>
  );
}
