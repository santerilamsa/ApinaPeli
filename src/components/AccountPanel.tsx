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
import { t, useLang } from '../i18n';

interface AccountPanelProps {
  account: AccountState;
  syncStatus: SyncStatus;
  onRetrySync: () => void;
  onClose: () => void;
}

type Mode = 'create' | 'signin' | 'reset';

const inputClass =
  'min-h-[44px] w-full rounded-xl border border-[#FFF6D8]/20 bg-[#24170F] px-3 text-base text-[#FFF6D8] placeholder:text-[#C4AD8B]/60 focus:border-[#FFD23F] focus:outline-none';
const primaryBtn =
  'flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl bg-[#FFD23F] px-5 font-display text-base font-bold text-[#24170F] hover:bg-[#FFE07A] disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFF6D8]';
const linkBtn = 'text-sm font-semibold text-[#FFD23F] underline-offset-2 hover:underline';

export function AccountPanel({ account, syncStatus, onRetrySync, onClose }: AccountPanelProps) {
  useLang();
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
        t('resetSent')
      );
  };

  return (
    <div
      className="fixed inset-0 z-40 flex overflow-y-auto overscroll-contain [touch-action:pan-y] bg-[#140C07]/80 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="account-title"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="m-auto w-full max-w-md rounded-2xl border border-[#8A5A33]/60 bg-[#2E1D14] p-5 text-[#FFF6D8] shadow-2xl">
        <div className="flex items-center justify-between gap-3">
          <h2 id="account-title" className="flex items-center gap-2 font-display text-2xl font-extrabold">
            <UserRound className="h-6 w-6 text-[#FFD23F]" aria-hidden="true" />
            {t('account')}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('closeAccount')}
            className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#FFF6D8]/20 bg-[#4A2F1F] hover:bg-[#5E3D28] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFD23F]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {account.kind === 'loading' && (
          <p className="mt-6 flex items-center gap-2 text-sm text-[#C4AD8B]">
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> {t('checkingAccount')}
          </p>
        )}

        {account.kind === 'member' && (
          <div className="mt-5 flex flex-col gap-4">
            <div className="rounded-xl bg-[#24170F]/60 p-4">
              <div className="text-xs font-medium text-[#C4AD8B]">{t('signedInAsLabel')}</div>
              <div className="mt-0.5 break-all font-semibold">{account.email}</div>
              <div className="mt-3 flex items-center gap-2 text-sm" role="status" aria-live="polite">
                {syncStatus === 'syncing' && (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin text-[#C4AD8B]" aria-hidden="true" />
                    <span className="text-[#E9D9B8]">{t('syncing')}</span>
                  </>
                )}
                {(syncStatus === 'synced' || syncStatus === 'idle') && (
                  <>
                    <CheckCircle2 className="h-4 w-4 text-[#6EE7B7]" aria-hidden="true" />
                    <span className="text-[#E9D9B8]">{t('synced')}</span>
                  </>
                )}
                {syncStatus === 'error' && (
                  <>
                    <CloudOff className="h-4 w-4 text-[#FB7185]" aria-hidden="true" />
                    <span className="text-[#E9D9B8]">
                      {t('syncError')}{' '}
                      <button type="button" onClick={onRetrySync} className={linkBtn}>
                        {t('retry')}
                      </button>
                    </span>
                  </>
                )}
              </div>
            </div>
            <p className="text-xs leading-relaxed text-[#C4AD8B]">
              {t('otherDevice')}
            </p>
            <button
              type="button"
              disabled={busy}
              onClick={() => void run(signOutAccount)}
              className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-[#FFF6D8]/20 bg-[#4A2F1F] text-sm font-semibold hover:bg-[#5E3D28] disabled:opacity-60"
            >
              <LogOut className="h-4 w-4" aria-hidden="true" />
              {t('signOut')}
            </button>
            <p className="text-xs text-[#C4AD8B]">{t('signOutKeeps')}</p>
            {error && <p className="text-sm text-[#FB7185]">{error}</p>}
          </div>
        )}

        {account.kind === 'guest' && (
          <div className="mt-4">
            {mode !== 'reset' && (
              <div className="grid grid-cols-2 gap-1 rounded-xl bg-[#24170F]/70 p-1" role="tablist">
                {(
                  [
                    ['create', t('createAccount')],
                    ['signin', t('signIn')],
                  ] as const
                ).map(([m, label]) => (
                  <button
                    key={m}
                    type="button"
                    role="tab"
                    aria-selected={mode === m}
                    onClick={() => switchMode(m)}
                    className={`min-h-[40px] rounded-lg text-sm font-semibold ${
                      mode === m ? 'bg-[#FFD23F] text-[#24170F]' : 'text-[#E9D9B8] hover:bg-[#4A2F1F]'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            )}

            <p className="mt-4 text-sm leading-relaxed text-[#E9D9B8]">
              {mode === 'create' && t('createPitch')}
              {mode === 'signin' && t('signInPitch')}
              {mode === 'reset' && t('resetPitch')}
            </p>

            <form onSubmit={handleSubmit} className="mt-4 flex flex-col gap-3">
              <div className="flex flex-col gap-1.5">
                <label htmlFor="account-email" className="text-xs font-medium text-[#C4AD8B]">
                  {t('email')}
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
                  <label htmlFor="account-password" className="text-xs font-medium text-[#C4AD8B]">
                    {t('password')} {mode === 'create' && <span>{t('passwordRule')}</span>}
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
                {mode === 'create' ? t('createAccount') : mode === 'signin' ? t('signIn') : t('sendResetLink')}
              </button>
            </form>

            <div className="mt-3 text-center">
              {mode === 'signin' && (
                <button type="button" onClick={() => switchMode('reset')} className={linkBtn}>
                  {t('forgotPassword')}
                </button>
              )}
              {mode === 'reset' && (
                <button type="button" onClick={() => switchMode('signin')} className={linkBtn}>
                  {t('backToSignIn')}
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
