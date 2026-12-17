import { Link } from "@tanstack/react-router";

import { SiteBrand } from "@/components/site-brand";
import { useAuth } from "@/lib/auth-context";
import { DEFAULT_BROWSE_SEARCH } from "@/lib/resource-query";

// Homepage sections that actually exist in the markup of src/routes/_app/index.tsx.
const SECTION_LINKS = [
  { label: "Discover", hash: "discover" },
  { label: "Resource categories", hash: "categories" },
  { label: "Resource library", hash: "library" },
  { label: "Contributor recognition", hash: "recognition" },
] as const;

const FOOTER_LINK_CLASS =
  "inline-flex w-fit rounded-sm text-sm text-[color:var(--brand-navy-foreground)] transition-colors hover:text-white focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-brand-teal focus-visible:ring-offset-2 focus-visible:ring-offset-brand-navy";

const FOOTER_HEADING_CLASS = "text-xs font-semibold uppercase tracking-wide text-[color:var(--brand-navy-foreground)]/65";

const CURRENT_YEAR = new Date().getFullYear();

export function SiteFooter() {
  return (
    <footer className="site-footer bg-brand-navy text-[color:var(--brand-navy-foreground)]">
      <div className="mx-auto w-full max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 sm:grid-cols-2 lg:grid-cols-4">
          <div className="max-w-sm sm:col-span-2 lg:col-span-1">
            <SiteBrand withTagline className="text-white" />
            <p className="mt-4 text-sm leading-relaxed text-[color:var(--brand-navy-foreground)]/65">
              SemShare is a curriculum-aware study-material library. Browse and contribute notes,
              previous-year papers, assignments and practical material — filed by university,
              college, branch, semester and subject.
            </p>
          </div>

          <nav className="flex flex-col gap-3" aria-label="Explore">
            <h2 className={FOOTER_HEADING_CLASS}>Explore</h2>
            <Link to="/browse" search={DEFAULT_BROWSE_SEARCH} className={FOOTER_LINK_CLASS}>
              Browse resources
            </Link>
            {SECTION_LINKS.map((link) => (
              <Link key={link.hash} to="/" hash={link.hash} className={FOOTER_LINK_CLASS}>
                {link.label}
              </Link>
            ))}
          </nav>

          <nav className="flex flex-col gap-3" aria-label="Information">
            <h2 className={FOOTER_HEADING_CLASS}>Information</h2>
            <Link to="/about" className={FOOTER_LINK_CLASS}>About SemShare</Link>
            <Link to="/privacy" className={FOOTER_LINK_CLASS}>Privacy Policy</Link>
          </nav>

          <AccountFooterLinks />
        </div>

        <div className="mt-10 flex flex-col gap-2 border-t border-white/15 pt-6 text-xs text-[color:var(--brand-navy-foreground)]/65 sm:flex-row sm:items-center sm:justify-between">
          <p>© {CURRENT_YEAR} SemShare</p>
          <p>Built for students, by students.</p>
        </div>
      </div>
    </footer>
  );
}

/**
 * Account shortcuts in the footer. Gated on `status === "ready"` so the server
 * render and the first client render stay identical (the provider starts in the
 * loading state whenever a Supabase project is configured).
 */
function AccountFooterLinks() {
  const { status, user } = useAuth();

  if (status !== "ready") {
    return null;
  }

  return (
    <nav className="flex flex-col gap-3" aria-label="Account">
      <h2 className={FOOTER_HEADING_CLASS}>Account</h2>
      {user ? (
        <>
          <Link to="/dashboard" className={FOOTER_LINK_CLASS}>
            Dashboard
          </Link>
          <Link to="/profile" className={FOOTER_LINK_CLASS}>
            My profile
          </Link>
          <Link to="/settings" className={FOOTER_LINK_CLASS}>
            Account settings
          </Link>
        </>
      ) : (
        <>
          <Link to="/signup" className={FOOTER_LINK_CLASS}>
            Create account
          </Link>
          <Link to="/login" search={{ redirect: "/profile" }} className={FOOTER_LINK_CLASS}>
            Sign in
          </Link>
          <Link to="/forgot-password" className={FOOTER_LINK_CLASS}>
            Forgot password
          </Link>
        </>
      )}
    </nav>
  );
}
