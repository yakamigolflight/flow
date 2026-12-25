import FlowApp from '@/components/FlowApp';
import Login from '@/components/Login';
import { getSessionUser } from '@/lib/auth';

export default async function Page() {
  const user = await getSessionUser();
  if (!user) return <Login />;
  const { passwordHash: _hash, ...me } = user;
  return <FlowApp me={me} />;
}
