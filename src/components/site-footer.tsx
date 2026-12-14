import { SiteBrand } from "@/components/site-brand";

const FOOTER_LINKS = [
  { label: "Discover", hash: "discover" },
  { label: "Resource categories", hash: "categories" },
  { label: "Demo library", hash: "library" },
  { label: "Contributor recognition", hash: "recognition" },
];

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
            {FOOTER_LINKS.map((link) => (
              <a
                key={link.hash}
                href={`#${link.hash}`}
                className="cursor-pointer text-sm text-foreground transition-colors hover:text-primary"
              >
                {link.label}
              </a>
            ))}
          </nav>
        </div>

        <div className="mt-8 flex flex-col gap-2 border-t border-border pt-6 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
          <p>© {CURRENT_YEAR} SemShare. Early prototype build.</p>
          <p>Demo data only — no database, accounts or file storage connected yet.</p>
        </div>
      </div>
    </footer>
  );
}
