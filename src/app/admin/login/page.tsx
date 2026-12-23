import { AdminLoginForm } from './admin-login-form';

/** Why the console's layout sent a signed-in user here. */
const REFUSALS: Readonly<Record<string, string>> = {
  forbidden: 'This account is not an administrator.',
  'email-unverified': 'Verify your email address before opening the admin console.',
};

export default async function AdminLoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string | string[] }>;
}) {
  const { error } = await searchParams;
  return <AdminLoginForm refusal={typeof error === 'string' ? REFUSALS[error] : undefined} />;
}
