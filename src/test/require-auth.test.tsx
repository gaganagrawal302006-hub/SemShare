import {
  RouterProvider,
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
} from "@tanstack/react-router";
import { render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { RequireAuth } from "@/components/require-auth";

// The guard only reads these fields. Controlling them here keeps the test off
// Supabase, so it runs without a project or a network.
const auth = vi.hoisted(() => ({
  status: "ready" as "loading" | "ready",
  configured: true,
  user: null as { id: string } | null,
}));

vi.mock("@/lib/auth-context", () => ({
  useAuth: () => auth,
}));

const rootRoute = createRootRoute();

const loginRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/login",
  validateSearch: (search: Record<string, unknown>): { redirect?: string } => {
    const redirect = typeof search["redirect"] === "string" ? search["redirect"] : "";
    return redirect ? { redirect } : {};
  },
  component: () => <p>Login screen</p>,
});

const secretRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/secret",
  component: () => (
    <RequireAuth>
      <p>Secret content</p>
    </RequireAuth>
  ),
});

const routeTree = rootRoute.addChildren([loginRoute, secretRoute]);

function createTestRouter(initialPath: string) {
  return createRouter({
    routeTree,
    history: createMemoryHistory({ initialEntries: [initialPath] }),
  });
}

describe("RequireAuth", () => {
  it("sends a signed-out visitor to /login with the page they asked for", async () => {
    auth.status = "ready";
    auth.user = null;

    const router = createTestRouter("/secret?q=notes");
    await router.load();
    render(<RouterProvider router={router} />);

    await waitFor(() => expect(router.state.location.pathname).toBe("/login"));
    expect(router.state.location.search).toEqual({ redirect: "/secret?q=notes" });
    expect(screen.getByText("Login screen")).toBeInTheDocument();
    expect(screen.queryByText("Secret content")).not.toBeInTheDocument();
  });

  it("renders the page once a session exists", async () => {
    auth.status = "ready";
    auth.user = { id: "user-1" };

    const router = createTestRouter("/secret");
    await router.load();
    render(<RouterProvider router={router} />);

    await waitFor(() => expect(screen.getByText("Secret content")).toBeInTheDocument());
    expect(router.state.location.pathname).toBe("/secret");
  });

  it("waits for the session lookup instead of redirecting early", async () => {
    auth.status = "loading";
    auth.user = null;

    const router = createTestRouter("/secret");
    await router.load();
    render(<RouterProvider router={router} />);

    expect(screen.getByRole("status")).toHaveAttribute("aria-label", "Checking your session");
    expect(router.state.location.pathname).toBe("/secret");
  });
});
