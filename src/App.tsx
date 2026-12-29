import { createBrowserRouter, RouterProvider, Outlet, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from '@/lib/auth';
import Doors from '@/components/Doors';
import Shell, { RequireAuth } from '@/components/Shell';
import AuthPage from '@/pages/AuthPage';
import MuseumPage from '@/pages/MuseumPage';
import TributesPage from '@/pages/TributesPage';
import FamePage from '@/pages/FamePage';
import FuturePage from '@/pages/FuturePage';
import LoungePage from '@/pages/LoungePage';
import ForeverPage from '@/pages/ForeverPage';
import AdminPage from '@/pages/AdminPage';
import { ConfigGate, StartupGuard } from '@/components/StartupGuard';
import { Spinner } from '@/components/ui';

function AdminGate() {
  const { profile, isAdmin, userId } = useAuth();
  if (!userId) return <Navigate to="/auth" replace />;
  if (!isAdmin) {
    return (
      <div className="flex min-h-screen items-center justify-center px-4 text-center">
        <div>
          <p className="eyebrow">Restricted wing</p>
          <h1 className="mt-3 font-display text-3xl text-ivory">Administrators only</h1>
          <p className="mt-3 font-serif text-lg text-ivory/60">
            This part of the museum is reserved for the keeper of the keys.
          </p>
        </div>
      </div>
    );
  }
  return <AdminPage profile={profile!} />;
}

const router = createBrowserRouter([
  {
    path: '/',
    element: (
      <Doors>
        <Outlet />
      </Doors>
    ),
    children: [
      { index: true, element: <HomeRedirect /> },
      { path: 'auth', element: <AuthPage /> },
      {
        element: <RequireAuth />,
        children: [
          {
            element: <Shell />,
            children: [
              { path: 'museum', element: <MuseumPage /> },
              { path: 'tributes', element: <TributesPage /> },
              { path: 'hall-of-fame', element: <FamePage /> },
              { path: 'future', element: <FuturePage /> },
              { path: 'lounge', element: <LoungePage /> },
              { path: 'forever', element: <ForeverPage /> },
            ],
          },
          { path: 'admin', element: <AdminGate /> },
        ],
      },
      { path: '*', element: <Navigate to="/" replace /> },
    ],
  },
]);

function HomeRedirect() {
  const { loading, userId } = useAuth();
  if (loading) return <Spinner label="Opening your museum" />;
  return userId ? <Navigate to="/museum" replace /> : <Navigate to="/auth" replace />;
}

export default function App() {
  return (
    <StartupGuard>
      <ConfigGate>
        <AuthProvider>
          <RouterProvider router={router} />
        </AuthProvider>
      </ConfigGate>
    </StartupGuard>
  );
}
