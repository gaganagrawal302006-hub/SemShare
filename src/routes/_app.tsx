import { Outlet, createFileRoute, useLocation } from "@tanstack/react-router";

import { RequireAuth } from "@/components/require-auth";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";

export const Route = createFileRoute("/_app")({
  component: AppLayout,
});

// Only account-entry and recovery routes are available while signed out.
// Every other route, including the home page, is behind the session guard.
const PUBLIC_AUTH_PATHS = new Set([
  "/login",
  "/signup",
  "/forgot-password",
  "/reset-password",
  "/auth/callback",
]);

function AppLayout() {
  const pathname = useLocation({ select: (location) => location.pathname });

  const app = (
    <div className="flex min-h-screen flex-col bg-background">
      <SiteHeader />
      <main className="flex-1">
        <Outlet />
      </main>
      <SiteFooter />
    </div>
  );

  return PUBLIC_AUTH_PATHS.has(pathname) ? app : <RequireAuth>{app}</RequireAuth>;
}
