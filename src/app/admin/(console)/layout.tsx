import { redirect } from 'next/navigation';
import { ForbiddenError, requireAdmin, UnauthenticatedError } from '@sieve/core/infra/auth';
import { getPrincipal } from '@/server/auth';
import { AdminShell } from './admin-shell';

/**
 * Keeps everyone but admins out of the console's UI. It doesn't protect data: Next doesn't re-run a
 * layout on every navigation, so each admin action, query and page that loads data calls requireAdmin
 * itself.
 */
export default async function AdminConsoleLayout({ children }: { children: React.ReactNode }) {
  try {
    requireAdmin(await getPrincipal());
  } catch (error) {
    if (error instanceof UnauthenticatedError) redirect('/admin/login');
    if (error instanceof ForbiddenError) redirect(`/admin/login?error=${error.code}`);
    throw error;
  }
  return <AdminShell>{children}</AdminShell>;
}
