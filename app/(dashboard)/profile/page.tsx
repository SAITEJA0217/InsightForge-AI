'use client';

import React, { useState, useEffect } from 'react';
import { User, Building2, Briefcase, Save, Loader2, ShieldCheck } from 'lucide-react';
import { useAuth } from '@/components/auth/AuthContext';
import { useToast } from '@/hooks/useToast';
import { profileUpdateSchema } from '@/lib/validations';

export default function ProfilePage() {
  const { refreshSession, updateProfileState } = useAuth();
  const { success, error: showError } = useToast();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [email, setEmail] = useState('');
  const [authMode, setAuthMode] = useState<'firebase' | 'demo'>('demo');
  const [displayName, setDisplayName] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [role, setRole] = useState('Member');
  const [formError, setFormError] = useState('');

  useEffect(() => {
    async function loadProfile() {
      try {
        const res = await fetch('/api/profile', { cache: 'no-store' });
        const data = await res.json();
        if (res.ok && data.success && data.profile) {
          setEmail(data.profile.email || '');
          setDisplayName(data.profile.displayName || '');
          setCompanyName(data.profile.companyName || '');
          setRole(data.profile.role || 'Member');
          setAuthMode(data.authMode || 'demo');
        }
      } catch {
        showError('Load Error', 'Failed to fetch profile details.');
      } finally {
        setLoading(false);
      }
    }
    loadProfile();
  }, [showError]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');

    const parsed = profileUpdateSchema.safeParse({ displayName, companyName, role });
    if (!parsed.success) {
      setFormError(parsed.error.issues[0]?.message || 'Invalid profile fields');
      return;
    }

    setSaving(true);
    try {
      const res = await fetch('/api/profile', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(parsed.data),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Failed to update profile');
      }
      if (data.profile) {
        updateProfileState(data.profile);
      }
      await refreshSession();
      success('Profile Updated', 'Your profile changes have been saved.');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to save profile';
      setFormError(msg);
      showError('Update Failed', msg);
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="py-20 flex items-center justify-center text-slate-400 gap-2">
        <Loader2 className="w-5 h-5 animate-spin text-sky-400" />
        <span>Loading profile...</span>
      </div>
    );
  }

  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">Profile</h1>
        <p className="text-sm text-slate-400 mt-1">
          Manage your personal workspace identity and organization metadata.
        </p>
      </div>

      <div className="p-6 sm:p-8 rounded-2xl bg-slate-900/60 border border-slate-800/80 space-y-6">
        <div className="flex items-center justify-between pb-4 border-b border-slate-800/80">
          <div>
            <div className="text-sm font-semibold text-white">{email}</div>
            <div className="text-xs text-slate-400">Primary account email</div>
          </div>
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs font-semibold">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>{authMode === 'firebase' ? 'Firebase Auth' : 'Demo Session'}</span>
          </span>
        </div>

        {formError && (
          <div role="alert" className="p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-sm text-rose-300">
            {formError}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label htmlFor="profile-name" className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
              Display Name
            </label>
            <div className="relative">
              <User className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                id="profile-name"
                type="text"
                required
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                className="w-full pl-10 pr-4 py-3 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white focus:outline-none focus:border-sky-500"
              />
            </div>
          </div>

          <div>
            <label htmlFor="profile-company" className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
              Company Name
            </label>
            <div className="relative">
              <Building2 className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                id="profile-company"
                type="text"
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
                className="w-full pl-10 pr-4 py-3 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white focus:outline-none focus:border-sky-500"
              />
            </div>
          </div>

          <div>
            <label htmlFor="profile-role" className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
              Role
            </label>
            <div className="relative">
              <Briefcase className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                id="profile-role"
                type="text"
                value={role}
                onChange={(e) => setRole(e.target.value)}
                className="w-full pl-10 pr-4 py-3 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white focus:outline-none focus:border-sky-500"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="px-6 py-3 rounded-xl bg-gradient-to-r from-sky-500 to-indigo-500 hover:from-sky-400 hover:to-indigo-400 text-white text-sm font-semibold shadow-lg shadow-sky-500/20 inline-flex items-center gap-2 disabled:opacity-60 transition-all"
          >
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            <span>{saving ? 'Saving...' : 'Save Profile'}</span>
          </button>
        </form>
      </div>
    </div>
  );
}
