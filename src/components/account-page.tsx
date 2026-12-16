import type { ReactNode } from "react";

import { RequireAuth } from "@/components/require-auth";

interface AccountPageProps {
  eyebrow: string;
  title: string;
  description?: string;
  children: ReactNode;
}

/**
 * Shared chrome for signed-in account pages (dashboard, profile, settings).
 * It owns the page heading; the session itself is enforced by {@link RequireAuth},
 * so each page can assume a user exists inside `children`.
 */
export function AccountPage({ eyebrow, title, description, children }: AccountPageProps) {
  return (
    <section className="account-page border-b border-border">
      <div className="mx-auto w-full max-w-6xl px-4 py-10 sm:px-6 lg:px-8 lg:py-12">
        <p className="text-xs font-semibold uppercase tracking-wide text-primary">{eyebrow}</p>
        <h1 className="font-display mt-1 text-3xl text-foreground sm:text-4xl">{title}</h1>
        {description ? (
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted-foreground">
            {description}
          </p>
        ) : null}

        <div className="mt-6">
          <RequireAuth>{children}</RequireAuth>
        </div>
      </div>
    </section>
  );
}
