import { FormEvent, useState } from 'react';
import { CheckCircle2, CloudOff, Loader2, LogOut, UserRound, X } from 'lucide-react';
import type { SyncStatus } from '../App';
import {
  AccountState,
  accountErrorMessage,
  createAccount,
  sendPasswordReset,
  signIn,
  signOutAccount,
} from '../lib/account';

interface AccountPanelProps {
  account: AccountState;
  syncStatus: SyncStatus;
  onRetrySync: () => void;
  onClose: () => void;
}

type Mode = 'create' | 'signin' | 'reset';

const inputClass =
  'min-h-[44px] w-full rounded-xl border border-[#F7F9F2]/20 bg-[#0B1D13] px-3 text-base text-[#F7F9F2] placeholder:text-[#9CB8A3]/60 focus:border-[#FACC15] focus:outline-none';
const primaryBtn =
  'flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl bg-[#FACC15] px-5 font-display text-base font-bold text-[#0B1D13] hover:bg-[#FDE047] disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F7F9F2]';
const linkBtn = 'text-sm font-semibold text-[#FACC15] underline-offset-2 hover:underline';

export function AccountPanel({ account, syncStatus, onRetrySync, onClose }: AccountPanelProps) {
  const [mode, setMode] = useState<Mode>('create');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const switchMode = (next: Mode) => {
    setMode(next);
    setError(null);
    setNotice(null);
  };

  const run = async (action: () => Promise<void>, success?: string) => {
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      await action();
      setPassword('');
      if (success) setNotice(success);
    } catch (err) {
      setError(accountErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (mode === 'create') void run(() => createAccount(email, password));
    else if (mode === 'signin') void run(() => signIn(email, password));
    else
      void run(
        () => sendPasswordReset(email),
        'If that email has an account, a reset link is on its way. Check your inbox (and spam).'
      );
  };

  return (
    <div
      className="fixed inset-0 z-40 flex overflow-y-auto overscroll-contain [touch-action:pan-y] bg-[#06110B]/80 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="account-title"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="m-auto w-full max-w-md rounded-2xl border border-[#3C7A47]/60 bg-[#10261A] p-5 text-[#F7F9F2] shadow-2xl">
        <div className="flex items-center justify-between gap-3">
          <h2 id="account-title" className="flex items-center gap-2 font-display text-2xl font-extrabold">
            <UserRound className="h-6 w-6 text-[#FACC15]" aria-hidden="true" />
            Account
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close account"
            className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#F7F9F2]/20 bg-[#193B27] hover:bg-[#224E35] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FACC15]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {account.kind === 'loading' && (
          <p className="mt-6 flex items-center gap-2 text-sm text-[#9CB8A3]">
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> Checking your account…
          </p>
        )}

        {account.kind === 'member' && (
          <div className="mt-5 flex flex-col gap-4">
            <div className="rounded-xl bg-[#0B1D13]/60 p-4">
              <div className="text-xs font-medium text-[#9CB8A3]">Signed in as</div>
              <div className="mt-0.5 break-all font-semibold">{account.email}</div>
              <div className="mt-3 flex items-center gap-2 text-sm" role="status" aria-live="polite">
                {syncStatus === 'syncing' && (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin text-[#9CB8A3]" aria-hidden="true" />
                    <span className="text-[#C7DACB]">Syncing…</span>
                  </>
                )}
                {(syncStatus === 'synced' || syncStatus === 'idle') && (
                  <>
                    <CheckCircle2 className="h-4 w-4 text-[#6EE7B7]" aria-hidden="true" />
                    <span className="text-[#C7DACB]">Stars, stages and best scores are saved to your account.</span>
                  </>
                )}
                {syncStatus === 'error' && (
                  <>
                    <CloudOff className="h-4 w-4 text-[#FB7185]" aria-hidden="true" />
                    <span className="text-[#C7DACB]">
                      Couldn’t sync right now.{' '}
                      <button type="button" onClick={onRetrySync} className={linkBtn}>
                        Retry
                      </button>
                    </span>
                  </>
                )}
              </div>
            </div>
            <p className="text-xs leading-relaxed text-[#9CB8A3]">
              Sign in with the same email on another phone or computer and your progress comes with you.
            </p>
            <button
              type="button"
              disabled={busy}
              onClick={() => void run(signOutAccount)}
              className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-[#F7F9F2]/20 bg-[#193B27] text-sm font-semibold hover:bg-[#224E35] disabled:opacity-60"
            >
              <LogOut className="h-4 w-4" aria-hidden="true" />
              Sign out
            </button>
            <p className="text-xs text-[#9CB8A3]">Signing out keeps your progress on this device.</p>
            {error && <p className="text-sm text-[#FB7185]">{error}</p>}
          </div>
        )}

        {account.kind === 'guest' && (
          <div className="mt-4">
            {mode !== 'reset' && (
              <div className="grid grid-cols-2 gap-1 rounded-xl bg-[#0B1D13]/70 p-1" role="tablist">
                {(
                  [
                    ['create', 'Create account'],
                    ['signin', 'Sign in'],
                  ] as const
                ).map(([m, label]) => (
                  <button
                    key={m}
                    type="button"
                    role="tab"
                    aria-selected={mode === m}
                    onClick={() => switchMode(m)}
                    className={`min-h-[40px] rounded-lg text-sm font-semibold ${
                      mode === m ? 'bg-[#FACC15] text-[#0B1D13]' : 'text-[#D8E6D9] hover:bg-[#193B27]'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            )}

            <p className="mt-4 text-sm leading-relaxed text-[#C7DACB]">
              {mode === 'create' &&
                'Keep your stars, unlocked stages and leaderboard scores safe, and play on any device.'}
              {mode === 'signin' && 'Welcome back! Your saved progress is merged with this device.'}
              {mode === 'reset' && 'Enter your email and we’ll send you a link to set a new password.'}
            </p>

            <form onSubmit={handleSubmit} className="mt-4 flex flex-col gap-3">
              <div className="flex flex-col gap-1.5">
                <label htmlFor="account-email" className="text-xs font-medium text-[#9CB8A3]">
                  Email
                </label>
                <input
                  id="account-email"
                  type="email"
                  inputMode="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className={inputClass}
                />
              </div>
              {mode !== 'reset' && (
                <div className="flex flex-col gap-1.5">
                  <label htmlFor="account-password" className="text-xs font-medium text-[#9CB8A3]">
                    Password {mode === 'create' && <span>(at least 6 characters)</span>}
                  </label>
                  <input
                    id="account-password"
                    type="password"
                    autoComplete={mode === 'create' ? 'new-password' : 'current-password'}
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className={inputClass}
                  />
                </div>
              )}

              {error && (
                <p className="text-sm text-[#FB7185]" role="alert">
                  {error}
                </p>
              )}
              {notice && (
                <p className="text-sm text-[#6EE7B7]" role="status">
                  {notice}
                </p>
              )}

              <button type="submit" disabled={busy} className={primaryBtn}>
                {busy && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
                {mode === 'create' ? 'Create account' : mode === 'signin' ? 'Sign in' : 'Send reset link'}
              </button>
            </form>

            <div className="mt-3 text-center">
              {mode === 'signin' && (
                <button type="button" onClick={() => switchMode('reset')} className={linkBtn}>
                  Forgot password?
                </button>
              )}
              {mode === 'reset' && (
                <button type="button" onClick={() => switchMode('signin')} className={linkBtn}>
                  Back to sign in
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
