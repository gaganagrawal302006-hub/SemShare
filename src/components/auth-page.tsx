import { Link } from "@tanstack/react-router";
import { Eye, EyeOff, GraduationCap, Info } from "lucide-react";
import { useState, type ComponentProps, type ReactNode } from "react";

import { ResourceTypeIcon } from "@/components/resource-type-icon";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Input } from "@/components/ui/input";
import type { ResourceType } from "@/lib/resource-data";
import { cn } from "@/lib/utils";

interface AuthPageProps {
  /** Brand-panel heading (desktop) and page heading (mobile). */
  heading: string;
  /** Short explanation shown under the heading. */
  intro: string;
  /** Heading for the form itself, e.g. "Welcome back". */
  formTitle: string;
  /** Optional sentence under the form heading. */
  formDescription?: string;
  children: ReactNode;
}

/**
 * Shared shell for the authentication screens: a two-column composition on
 * desktop (brand panel left, form right) that collapses to a single column on
 * mobile, where the decorative panel is dropped and the heading sits compactly
 * above the form.
 */
export function AuthPage({ heading, intro, formTitle, formDescription, children }: AuthPageProps) {
  return (
    <section className="border-b border-border bg-background">
      <div className="mx-auto w-full max-w-6xl px-4 py-10 sm:px-6 lg:px-8 lg:py-16">
        <div className="lg:hidden">
          <BrandMark />
          <h1 className="font-display mt-5 text-2xl leading-snug text-foreground">{heading}</h1>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{intro}</p>
        </div>

        <div className="mt-6 grid gap-8 lg:mt-0 lg:grid-cols-[minmax(0,1fr)_26rem] lg:items-stretch lg:gap-12">
          <BrandPanel heading={heading} intro={intro} />

          <div className="w-full">
            <div className="mx-auto w-full max-w-md rounded-2xl border border-border bg-card p-6 shadow-sm sm:p-8">
              <h2 className="font-display text-2xl text-foreground">{formTitle}</h2>
              {formDescription ? (
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                  {formDescription}
                </p>
              ) : null}
              <div className="mt-6">{children}</div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function BrandMark({ className }: { className?: string }) {
  return (
    <Link to="/" className={cn("inline-flex items-center gap-2.5", className)}>
      <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground">
        <GraduationCap className="size-5" aria-hidden="true" />
      </span>
      <span className="font-display text-lg font-semibold tracking-tight text-foreground">
        SemShare
      </span>
    </Link>
  );
}

const SHOWCASE_CARDS: Array<{ type: ResourceType; subject: string; meta: string }> = [
  { type: "Notes", subject: "Data Structures", meta: "Semester 3 · Unit 2" },
  { type: "PYQ", subject: "Operating Systems", meta: "Semester 5 · previous paper" },
  { type: "Practical Material", subject: "Digital Electronics", meta: "Semester 4 · lab file" },
];

/** Desktop-only brand panel with a restrained academic composition. */
function BrandPanel({ heading, intro }: { heading: string; intro: string }) {
  return (
    <aside className="relative hidden overflow-hidden rounded-2xl bg-brand-navy p-8 text-brand-navy-foreground lg:flex lg:flex-col lg:justify-between lg:p-10">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-16 -top-20 size-56 rounded-full bg-brand-teal/20 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-24 -left-20 size-64 rounded-full bg-primary/30 blur-3xl"
      />

      <div className="relative">
        <Link to="/" className="inline-flex items-center gap-2.5">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-white/10 text-white">
            <GraduationCap className="size-5" aria-hidden="true" />
          </span>
          <span className="font-display text-lg font-semibold tracking-tight text-white">
            SemShare
          </span>
        </Link>

        <h1 className="font-display mt-8 text-3xl leading-tight text-white">{heading}</h1>
        <span aria-hidden="true" className="mt-5 block h-0.5 w-10 rounded-full bg-brand-teal" />
        <p className="mt-5 max-w-sm text-sm leading-relaxed text-brand-navy-foreground/75">
          {intro}
        </p>
      </div>

      <div className="relative mt-10">
        <p className="text-[11px] font-semibold uppercase tracking-wide text-brand-navy-foreground/55">
          What you will find inside
        </p>
        <ul className="mt-3 space-y-2.5">
          {SHOWCASE_CARDS.map((card) => (
            <li
              key={card.subject}
              className="flex items-center gap-3 rounded-xl border border-white/10 bg-white/[0.07] p-3"
            >
              <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-white/10 text-white">
                <ResourceTypeIcon type={card.type} />
              </span>
              <span className="min-w-0">
                <span className="block truncate text-sm font-medium text-white">
                  {card.subject}
                </span>
                <span className="block truncate text-xs text-brand-navy-foreground/65">
                  {card.meta}
                </span>
              </span>
              <span className="ml-auto shrink-0 rounded-md border border-white/15 px-2 py-0.5 text-[11px] font-medium text-brand-navy-foreground/80">
                {card.type}
              </span>
            </li>
          ))}
        </ul>
      </div>
    </aside>
  );
}

/** Password field with a show/hide control. */
export function PasswordInput({ className, ...props }: ComponentProps<"input">) {
  const [visible, setVisible] = useState(false);

  return (
    <div className="relative">
      <Input type={visible ? "text" : "password"} className={cn("pr-11", className)} {...props} />
      <button
        type="button"
        onClick={() => setVisible((current) => !current)}
        aria-label={visible ? "Hide password" : "Show password"}
        aria-pressed={visible}
        className="absolute right-1 top-1/2 flex size-8 -translate-y-1/2 items-center justify-center rounded-md text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-hidden focus-visible:ring-1 focus-visible:ring-ring"
      >
        {visible ? (
          <EyeOff className="size-4" aria-hidden="true" />
        ) : (
          <Eye className="size-4" aria-hidden="true" />
        )}
      </button>
    </div>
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
