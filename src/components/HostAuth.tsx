'use client';

import React, { useState, useEffect } from 'react';
import { LogOut, UserCheck, Loader2 } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { API_BASE_URL, apiFetch, getAuthToken, setAuthToken, setAuthEmail, getHostId } from '../config';
import { btnPrimary, btnSecondarySmall, card, field, focusRing, secondaryText } from './ui';

interface HostAuthProps {
  // Start as a single line with a login button instead of an open form
  collapsible?: boolean;
  onAuthChange?: (account: { id: string; email: string } | null) => void;
}

export const HostAuth: React.FC<HostAuthProps> = ({ collapsible = false, onAuthChange }) => {
  const t = useTranslations('hostAuth');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [account, setAccount] = useState<{ id: string; email: string } | null>(null);
  const [loading, setLoading] = useState(false);
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [error, setError] = useState('');
  const [open, setOpen] = useState(!collapsible);

  useEffect(() => {
    const token = getAuthToken();
    if (!token) return;
    apiFetch(`${API_BASE_URL}/host-auth/me`, { headers: { 'X-Host-Account-Token': token } })
      .then((r) => r.json())
      .then((d) => {
        if (d.account) {
          setAccount(d.account);
          setAuthEmail(d.account.email);
          claimGuestSessions(token).then(() => onAuthChange?.(d.account));
        }
      })
      .catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Attach guest sessions from this browser to the account
  const claimGuestSessions = async (token: string) => {
    try {
      await apiFetch(`${API_BASE_URL}/host-auth/claim`, {
        method: 'POST',
        headers: {
          'X-Host-Id': getHostId(),
          'X-Host-Account-Token': token,
        },
      });
    } catch {
      // silent
    }
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password || loading) return;
    setLoading(true);
    setError('');
    try {
      const res = await apiFetch(`${API_BASE_URL}/host-auth/${mode}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim(), password }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || t('genericError'));
      setAuthToken(data.token);
      setAuthEmail(data.account.email);
      setAccount(data.account);
      setPassword('');
      await claimGuestSessions(data.token);
      onAuthChange?.(data.account);
    } catch (err: any) {
      setError(err.message || t('genericError'));
    } finally {
      setLoading(false);
    }
  };

  const logout = () => {
    setAuthEmail('');
    setAccount(null);
    setMode('login');
    setOpen(!collapsible);
    onAuthChange?.(null);
  };

  const textButton = `text-sm font-medium ${secondaryText} hover:text-slate-900 dark:hover:text-white transition-colors rounded ${focusRing}`;

  if (account) {
    return (
      <div className={`${card} flex items-center justify-between gap-4 px-4 min-h-14`}>
        <span className="flex items-center gap-2 min-w-0 text-sm font-medium text-slate-900 dark:text-white">
          <UserCheck size={16} strokeWidth={1.5} className="shrink-0 text-emerald-700 dark:text-emerald-400" />
          <span className="truncate">{account.email}</span>
        </span>
        <button type="button" onClick={logout} className={`${textButton} shrink-0 flex items-center gap-2`}>
          <LogOut size={16} strokeWidth={1.5} /> {t('logout')}
        </button>
      </div>
    );
  }

  if (!open) {
    return (
      <div className={`${card} flex items-center justify-between gap-4 px-4 min-h-14 py-2`}>
        <p className={`text-sm ${secondaryText}`}>{t('collapsedHint')}</p>
        <button type="button" onClick={() => setOpen(true)} className={`${btnSecondarySmall} shrink-0`}>
          {t('login')}
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className={`${card} p-4 sm:p-5 text-left`}>
      <p className="text-sm font-medium text-slate-900 dark:text-white mb-3">
        {mode === 'login' ? t('title') : t('registerTitle')}
      </p>
      <div className={`grid gap-3 ${collapsible ? 'sm:grid-cols-[1fr_1fr_auto]' : ''}`}>
        <input
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder={t('emailPlaceholder')}
          aria-label={t('emailPlaceholder')}
          autoComplete="email"
          autoFocus={collapsible}
          className={field}
        />
        <input
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder={t('passwordPlaceholder')}
          aria-label={t('passwordPlaceholder')}
          autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
          className={field}
        />
        <button type="submit" disabled={loading} className={btnPrimary}>
          {loading && <Loader2 size={16} className="animate-spin" />}
          {mode === 'login' ? t('login') : t('register')}
        </button>
      </div>
      {error && (
        <p role="alert" className="mt-3 text-sm text-red-700 dark:text-red-400">
          {error}
        </p>
      )}
      <div className="flex items-center justify-between gap-4 mt-4">
        <button
          type="button"
          onClick={() => setMode(mode === 'login' ? 'register' : 'login')}
          className={`${textButton} text-left`}
        >
          {mode === 'login' ? t('noAccount') : t('hasAccount')}
        </button>
        {collapsible && (
          <button type="button" onClick={() => setOpen(false)} className={textButton}>
            {t('close')}
          </button>
        )}
      </div>
    </form>
  );
};
