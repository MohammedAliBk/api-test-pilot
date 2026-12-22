import React, { useState, useEffect, useMemo, createContext, useContext } from 'react';
import {
  createRootRoute,
  createRoute,
  createRouter,
  Outlet,
  RouterProvider,
} from '@tanstack/react-router';
import { HomePage, AuthPage, CasesPage, ComingSoonPage, ImportPage, RunsPage } from './pages';
import { AppShell } from './components/layout/AppShell';
import { authApi, type User } from './features/auth';
import type { CasesSearch } from './features/cases';
import { LegalPage, type LegalPageId } from './features/legal';
import type { RunsSearch } from './features/runs';
import { clearSession, getSession, setSession } from './lib/session';
import { navigateTo, registerNavigateHandler, type AppRoutePath } from './lib/navigation';

interface AuthSessionContextValue {
  currentUser: User | null;
  onAuthSuccess: (user: User) => void;
  onSignOut: () => void;
}

const AuthSessionContext = createContext<AuthSessionContextValue>({
  currentUser: null,
  onAuthSuccess: () => {},
  onSignOut: () => {},
});

const RootComponent: React.FC = () => {
  return <Outlet />;
};

/** Guards every app screen and keeps the shell mounted between them. */
const ShellRouteComponent: React.FC = () => {
  const { currentUser, onSignOut } = useContext(AuthSessionContext);

  useEffect(() => {
    if (!currentUser) {
      navigateTo('/login', { replace: true });
    }
  }, [currentUser]);

  if (!currentUser) return null;

  return (
    <AppShell
      onSignOut={onSignOut}
      userName={
        currentUser.displayName ||
        (currentUser.email ? currentUser.email.split('@')[0] : 'Developer')
      }
      userEmail={currentUser.email}
    >
      <Outlet />
    </AppShell>
  );
};

const LoginRouteComponent: React.FC = () => {
  const { currentUser, onAuthSuccess } = useContext(AuthSessionContext);

  useEffect(() => {
    if (currentUser) {
      navigateTo('/', { replace: true });
    }
  }, [currentUser]);

  if (currentUser) return null;

  return <AuthPage onAuthSuccess={onAuthSuccess} />;
};

const LegalRoute: React.FC<{ page: LegalPageId }> = ({ page }) => {
  const { currentUser } = useContext(AuthSessionContext);
  return (
    <LegalPage
      // Remount, so the contents list starts from the first section again.
      key={page}
      page={page}
      backLabel={currentUser ? 'Back to overview' : 'Back to sign in'}
      onBack={() => navigateTo(currentUser ? '/' : '/login')}
    />
  );
};

function normalizeInitialUrl(): void {
  if (typeof window === 'undefined') return;
  const hash = window.location.hash.toLowerCase();
  if (hash === '#terms') {
    window.history.replaceState({}, '', '/terms');
  } else if (hash === '#privacy') {
    window.history.replaceState({}, '', '/privacy');
  } else if (hash === '#auth' || hash === '#login') {
    window.history.replaceState({}, '', '/login');
  } else if (window.location.href.includes('#')) {
    window.history.replaceState(
      {},
      '',
      window.location.pathname + window.location.search
    );
  }
}

const text = (value: unknown) => (typeof value === 'string' ? value : undefined);

function buildAppRouter() {
  const rootRoute = createRootRoute({
    component: RootComponent,
  });

  const shellRoute = createRoute({
    getParentRoute: () => rootRoute,
    id: 'shell',
    component: ShellRouteComponent,
  });

  const indexRoute = createRoute({
    getParentRoute: () => shellRoute,
    path: '/',
    component: HomePage,
  });

  const uploadRoute = createRoute({
    getParentRoute: () => shellRoute,
    path: '/upload',
    component: ImportPage,
  });

  const casesRoute = createRoute({
    getParentRoute: () => shellRoute,
    path: '/cases',
    validateSearch: (search: Record<string, unknown>): CasesSearch => ({
      project: text(search.project),
      suite: text(search.suite),
    }),
    component: () => {
      const search = casesRoute.useSearch();
      const navigate = casesRoute.useNavigate();
      return <CasesPage search={search} onSearch={(next) => void navigate({ search: next })} />;
    },
  });

  const runsRoute = createRoute({
    getParentRoute: () => shellRoute,
    path: '/runs',
    validateSearch: (search: Record<string, unknown>): RunsSearch => ({
      project: text(search.project),
      suite: text(search.suite),
      run: text(search.run),
    }),
    component: () => {
      const search = runsRoute.useSearch();
      const navigate = runsRoute.useNavigate();
      return <RunsPage search={search} onSearch={(next) => void navigate({ search: next })} />;
    },
  });

  const reportsRoute = createRoute({
    getParentRoute: () => shellRoute,
    path: '/reports',
    component: () => (
      <ComingSoonPage
        title="Reports"
        description="See what passed, what failed and why."
      />
    ),
  });

  const loginRoute = createRoute({
    getParentRoute: () => rootRoute,
    path: '/login',
    component: LoginRouteComponent,
  });

  const termsRoute = createRoute({
    getParentRoute: () => rootRoute,
    path: '/terms',
    component: () => <LegalRoute page="terms" />,
  });

  const privacyRoute = createRoute({
    getParentRoute: () => rootRoute,
    path: '/privacy',
    component: () => <LegalRoute page="privacy" />,
  });

  const catchAllRoute = createRoute({
    getParentRoute: () => shellRoute,
    path: '$',
    component: HomePage,
  });

  const routeTree = rootRoute.addChildren([
    shellRoute.addChildren([
      indexRoute,
      uploadRoute,
      casesRoute,
      runsRoute,
      reportsRoute,
      catchAllRoute,
    ]),
    loginRoute,
    termsRoute,
    privacyRoute,
  ]);

  return createRouter({
    routeTree,
    defaultPreload: 'intent',
    scrollRestoration: true,
  });
}

export default function App() {
  // Strip any legacy trailing '#' or '#terms'/'#privacy' before initializing router
  useMemo(() => {
    normalizeInitialUrl();
  }, []);

  const [currentUser, setCurrentUser] = useState<User | null>(() => getSession()?.user ?? null);
  const router = useMemo(() => buildAppRouter(), []);

  useEffect(() => {
    registerNavigateHandler((to: AppRoutePath, options?: { replace?: boolean }) => {
      void router.navigate({ to, replace: options?.replace });
    });
    return () => {
      registerNavigateHandler(null);
    };
  }, [router]);

  // Root-level theme synchronization: dynamically listen to system prefers-color-scheme
  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;

    const mediaQuery = window.matchMedia('(prefers-color-scheme: light)');
    const applySystemTheme = (isLight: boolean) => {
      if (isLight) {
        document.documentElement.setAttribute('data-theme', 'light');
      } else {
        document.documentElement.removeAttribute('data-theme');
      }
    };

    applySystemTheme(mediaQuery.matches);

    const handleChange = (e: MediaQueryListEvent) => {
      applySystemTheme(e.matches);
    };

    if (mediaQuery.addEventListener) {
      mediaQuery.addEventListener('change', handleChange);
      return () => mediaQuery.removeEventListener('change', handleChange);
    } else if ('addListener' in mediaQuery) {
      (mediaQuery as { addListener: (cb: (e: MediaQueryListEvent) => void) => void; removeListener: (cb: (e: MediaQueryListEvent) => void) => void }).addListener(handleChange);
      return () => (mediaQuery as { addListener: (cb: (e: MediaQueryListEvent) => void) => void; removeListener: (cb: (e: MediaQueryListEvent) => void) => void }).removeListener(handleChange);
    }
  }, []);

  // Refresh profile details from /api/Auth/me when a valid token exists
  useEffect(() => {
    const token = getSession()?.token;
    if (!token) return;

    let cancelled = false;
    authApi
      .getMe(token)
      .then((profile) => {
        // A sign-out while waiting has to win over this answer.
        if (cancelled || !profile?.email || getSession()?.token !== token) return;
        const updatedUser: User = {
          id: profile.id || currentUser?.id || profile.email,
          email: profile.email,
          displayName:
            profile.displayName ||
            currentUser?.displayName ||
            profile.email.split('@')[0],
          avatarUrl: profile.avatarUrl || currentUser?.avatarUrl,
        };
        void setSession({ user: updatedUser, token });
        setCurrentUser(updatedUser);
      })
      .catch(() => {
        // Keep existing local session if /me endpoint is unreachable
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const handleSignOut = () => {
    clearSession();
    setCurrentUser(null);
    navigateTo('/login', { replace: true });
  };

  const handleAuthSuccess = (user: User) => {
    setCurrentUser(user);
    navigateTo('/', { replace: true });
  };

  return (
    <AuthSessionContext.Provider
      value={{
        currentUser,
        onAuthSuccess: handleAuthSuccess,
        onSignOut: handleSignOut,
      }}
    >
      <RouterProvider router={router} />
    </AuthSessionContext.Provider>
  );
}
