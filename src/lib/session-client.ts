// Keeps the browser's Firebase sign-in and the server session together until issue 28 (ADR-0007):
// legacy pages still need the client SDK signed in, new code uses only the server session.
import { signOut, type User } from 'firebase/auth';
import { auth } from '@/lib/firebase';
import { createSession, destroySession } from '@/server/session-actions';

/**
 * Starts the server session. Call it right after a sign-in and nowhere else: the server refuses a
 * sign-in more than 5 minutes old. On failure it signs the client out and throws, with a message to
 * show the user.
 */
export async function establishServerSession(user: User): Promise<void> {
  try {
    const result = await createSession({ idToken: await user.getIdToken() });
    if (result.ok) return;
    console.error('Starting the server session failed:', result.error);
  } catch (error) {
    console.error('Starting the server session failed:', error);
  }
  await signOut(auth);
  throw new Error('We could not sign you in. Please try again.');
}

/**
 * Ends the server session, on every device, and signs the client out even if that fails. Throws when
 * the server couldn't be reached, because the session cookie is then still there.
 *
 * From a page behind a server gate, leave with `window.location.assign`, not `router.push`: clearing
 * the cookie makes Next re-render that page, and the gate's redirect colliding with a client
 * navigation can leave a blank page.
 */
export async function signOutEverywhere(): Promise<void> {
  try {
    const result = await destroySession();
    if (!result.ok) console.error('Ending the server session failed:', result.error);
  } finally {
    await signOut(auth);
  }
}

/**
 * For a page whose action or query returned `unauthenticated`: the server session is over, so end the
 * client's sign-in too and ask the user to sign in again.
 */
export async function handleUnauthenticated(router: { push(href: string): void }): Promise<void> {
  await signOut(auth);
  router.push('/login');
}
