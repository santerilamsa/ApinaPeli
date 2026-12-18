/**
 * Email + password accounts and the cloud save that goes with them.
 *
 * Every player starts as an anonymous Firebase user. Creating an account
 * *links* email + password to that same user, so the uid (and with it the
 * player's leaderboard rows) is kept. Signing in on another device switches to
 * the account's uid; the game then merges that device's progress into the
 * cloud save (see App.tsx).
 *
 * Cloud save: players/{uid} = { progress, bestScore, nickname, outfit, stats,
 * achievements, shop, updatedAt }
 */
import type { User } from 'firebase/auth';
import { sanitizeProgress, Progress } from '../game/progress';
import { AchievementId, sanitizeAchievements, sanitizeStats, Stats } from '../game/achievements';
import { getOutfit, OutfitId } from '../game/outfits';
import { sanitizeOwned } from '../game/shop';
import { ensurePlayer, firebaseEnabled, getAuthReady, getFirebase } from './firebase';
import { t } from '../i18n';
import { normalizeNickname } from './leaderboard';

export const accountsEnabled = firebaseEnabled;

export type AccountState =
  | { kind: 'loading' }
  | { kind: 'guest' }
  | { kind: 'member'; uid: string; email: string };

function toState(user: User | null): AccountState {
  if (user && !user.isAnonymous && user.email) {
    return { kind: 'member', uid: user.uid, email: user.email };
  }
  return { kind: 'guest' };
}

/** Calls back with the account state now and on every sign in / sign out / link. */
export function watchAccount(onChange: (state: AccountState) => void): () => void {
  let unsubscribe: (() => void) | null = null;
  let stopped = false;
  Promise.all([getAuthReady(), import('firebase/auth')])
    .then(([auth, { onIdTokenChanged }]) => {
      if (stopped) return;
      // onIdTokenChanged (unlike onAuthStateChanged) also fires when an
      // anonymous user is linked to email + password.
      unsubscribe = onIdTokenChanged(auth, (user) => onChange(toState(user)));
    })
    .catch(() => onChange({ kind: 'guest' }));
  return () => {
    stopped = true;
    unsubscribe?.();
  };
}

/** Creates an account for the current player, keeping their uid and leaderboard rows. */
export async function createAccount(email: string, password: string): Promise<void> {
  const { EmailAuthProvider, linkWithCredential } = await import('firebase/auth');
  const player = await ensurePlayer();
  if (!player.isAnonymous) throw new Error('already-signed-in');
  await linkWithCredential(player, EmailAuthProvider.credential(email.trim(), password));
  // Make sure listeners see the new email right away.
  await player.getIdToken(true);
}

export async function signIn(email: string, password: string): Promise<void> {
  const [auth, { signInWithEmailAndPassword }] = await Promise.all([
    getAuthReady(),
    import('firebase/auth'),
  ]);
  await signInWithEmailAndPassword(auth, email.trim(), password);
}

export async function signOutAccount(): Promise<void> {
  const [auth, { signOut }] = await Promise.all([getAuthReady(), import('firebase/auth')]);
  await signOut(auth);
}

export async function sendPasswordReset(email: string): Promise<void> {
  const [auth, { sendPasswordResetEmail }] = await Promise.all([
    getAuthReady(),
    import('firebase/auth'),
  ]);
  await sendPasswordResetEmail(auth, email.trim());
}

/** Readable message for a Firebase Auth error. */
export function accountErrorMessage(err: unknown): string {
  const code = (err as { code?: string })?.code ?? '';
  switch (code) {
    case 'auth/invalid-email':
      return t('err_email');
    case 'auth/missing-password':
      return t('err_missingPassword');
    case 'auth/weak-password':
      return t('err_weakPassword');
    case 'auth/email-already-in-use':
    case 'auth/credential-already-in-use':
      return t('err_emailInUse');
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
    case 'auth/invalid-login-credentials':
      return t('err_wrongLogin');
    case 'auth/too-many-requests':
      return t('err_tooMany');
    case 'auth/network-request-failed':
      return t('err_network');
    case 'auth/operation-not-allowed':
    case 'auth/admin-restricted-operation':
      return t('err_notEnabled');
    default:
      return t('err_generic');
  }
}

// --- Cloud save ---

export interface CloudSave {
  progress: Progress;
  bestScore: number;
  nickname: string | null;
  outfit: OutfitId | null;
  stats: Stats;
  achievements: AchievementId[];
  /** Shop items bought (saves from before the shop have none). */
  shop: OutfitId[];
}

const savePath = (uid: string) => `players/${uid}`;

export async function loadCloudSave(uid: string): Promise<CloudSave | null> {
  const [{ db }, { doc, getDoc }] = await Promise.all([getFirebase(), import('firebase/firestore')]);
  const snap = await getDoc(doc(db, savePath(uid)));
  if (!snap.exists()) return null;
  const data = snap.data() as Record<string, unknown>;
  const best = typeof data.bestScore === 'number' && Number.isFinite(data.bestScore) ? data.bestScore : 0;
  const nickname = typeof data.nickname === 'string' ? normalizeNickname(data.nickname) : null;
  return {
    progress: sanitizeProgress(data.progress),
    bestScore: Math.max(0, best),
    nickname,
    outfit: typeof data.outfit === 'string' ? getOutfit(data.outfit).id : null,
    stats: sanitizeStats(data.stats),
    achievements: sanitizeAchievements(data.achievements),
    shop: sanitizeOwned(data.shop),
  };
}

export async function saveCloudSave(uid: string, save: CloudSave): Promise<void> {
  const [{ db }, { doc, setDoc, serverTimestamp }] = await Promise.all([
    getFirebase(),
    import('firebase/firestore'),
  ]);
  // Firestore map keys must be strings; sanitizeProgress reads them back by index.
  const progress: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(save.progress)) progress[String(k)] = v;
  await setDoc(doc(db, savePath(uid)), {
    progress,
    bestScore: Math.floor(save.bestScore),
    nickname: save.nickname,
    outfit: save.outfit,
    stats: save.stats,
    achievements: save.achievements,
    shop: save.shop,
    updatedAt: serverTimestamp(),
  });
}
