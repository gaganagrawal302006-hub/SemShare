import { Info } from "lucide-react";
import type { ReactNode } from "react";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";

/** Shared shell for the authentication screens. */
export function AuthPage({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children: ReactNode;
}) {
  return (
    <section className="border-b border-border">
      <div className="mx-auto w-full max-w-md px-4 py-12 sm:px-6 lg:py-16">
        <h1 className="font-display text-3xl text-foreground">{title}</h1>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{description}</p>
        <div className="mt-6 rounded-xl border bg-card p-5 shadow-sm sm:p-6">{children}</div>
      </div>
    </section>
  );
}

/** Shown instead of the forms when no Supabase project is configured. */
export function AuthUnconfiguredNotice() {
  return (
    <Alert>
      <Info className="size-4" aria-hidden="true" />
      <AlertTitle>Authentication isn't connected yet</AlertTitle>
      <AlertDescription>
        No Supabase project is configured for this build, so accounts can't be created or signed in
        right now. Set <code className="font-mono text-xs">VITE_SUPABASE_URL</code> and{" "}
        <code className="font-mono text-xs">VITE_SUPABASE_ANON_KEY</code> (or{" "}
        <code className="font-mono text-xs">VITE_SUPABASE_PUBLISHABLE_KEY</code>) to enable email
        and password sign-in.
      </AlertDescription>
    </Alert>
  );
}
