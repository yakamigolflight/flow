import FlowApp from '@/components/flow-app';
import Login from '@/components/forms/login-form';
import { getSessionUser } from '@/lib/auth';

export default async function Page() {
  const user = await getSessionUser();
  if (!user) return <Login />;
  const { passwordHash: _hash, ...me } = user;
  return <FlowApp me={me} />;
}
