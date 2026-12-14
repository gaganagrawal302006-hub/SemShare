import { Menu } from "lucide-react";

import { SiteBrand } from "@/components/site-brand";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";

const NAV_ITEMS = [
  { label: "Discover", hash: "discover" },
  { label: "Categories", hash: "categories" },
  { label: "Library", hash: "library" },
  { label: "Recognition", hash: "recognition" },
];

const NAV_LINK_CLASS =
  "cursor-pointer rounded-md px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground";

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-border bg-background">
      <div className="mx-auto flex h-16 w-full max-w-6xl items-center gap-4 px-4 sm:px-6 lg:px-8">
        <SiteBrand />

        <nav className="ml-4 hidden items-center gap-1 md:flex" aria-label="Main">
          {NAV_ITEMS.map((item) => (
            <a key={item.hash} href={`#${item.hash}`} className={NAV_LINK_CLASS}>
              {item.label}
            </a>
          ))}
        </nav>

        <div className="ml-auto flex items-center gap-2">
          <span className="hidden rounded-md border border-dashed border-border px-2 py-1 text-[11px] font-medium text-muted-foreground sm:inline-block">
            Prototype · demo data
          </span>

          <Sheet>
            <SheetTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                className="md:hidden"
                aria-label="Open navigation"
              >
                <Menu className="size-5" />
              </Button>
            </SheetTrigger>
            <SheetContent side="right" className="w-72">
              <SheetHeader className="text-left">
                <SheetTitle className="font-display">SemShare</SheetTitle>
                <SheetDescription>Jump to a section on this page.</SheetDescription>
              </SheetHeader>
              <nav className="mt-6 flex flex-col gap-1" aria-label="Main">
                {NAV_ITEMS.map((item) => (
                  <SheetClose asChild key={item.hash}>
                    <a href={`#${item.hash}`} className={NAV_LINK_CLASS}>
                      {item.label}
                    </a>
                  </SheetClose>
                ))}
              </nav>
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </header>
  );
}
