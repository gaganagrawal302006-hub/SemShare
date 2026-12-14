import { Link } from "@tanstack/react-router";

import { SiteBrand } from "@/components/site-brand";
import { DEFAULT_BROWSE_SEARCH } from "@/lib/resource-query";
import { isSupabaseConfigured } from "@/lib/supabase";

const FOOTER_LINKS = [
  { label: "Discover", hash: "discover" },
  { label: "Resource categories", hash: "categories" },
  { label: "Resource library", hash: "library" },
  { label: "Contributor recognition", hash: "recognition" },
] as const;

const CURRENT_YEAR = new Date().getFullYear();

export function SiteFooter() {
  return (
    <footer className="border-t border-border bg-secondary/40">
      <div className="mx-auto w-full max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-8 sm:flex-row sm:items-start sm:justify-between">
          <div className="max-w-sm">
            <SiteBrand withTagline />
            <p className="mt-4 text-sm leading-relaxed text-muted-foreground">
              A curriculum-aware resource library for college students. Browse by university,
              college, branch, semester and subject — then contribute what helped you.
            </p>
          </div>

          <nav className="flex flex-col gap-2" aria-label="Footer">
            <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              Explore
            </span>
            <Link
              to="/browse"
              search={DEFAULT_BROWSE_SEARCH}
              className="cursor-pointer text-sm text-foreground transition-colors hover:text-primary"
            >
              Browse resources
            </Link>
            {FOOTER_LINKS.map((link) => (
              <Link
                key={link.hash}
                to="/"
                hash={link.hash}
                className="cursor-pointer text-sm text-foreground transition-colors hover:text-primary"
              >
                {link.label}
              </Link>
            ))}
          </nav>
        </div>

        <div className="mt-8 flex flex-col gap-2 border-t border-border pt-6 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
          <p>© {CURRENT_YEAR} SemShare. Early prototype build.</p>
          <p>
            {isSupabaseConfigured
              ? "Student accounts and the resource library are backed by Supabase."
              : "Prototype build — sample data only, no database or student accounts connected yet."}
          </p>
        </div>
      </div>
    </footer>
  );
}
