import { Link, useRouter } from "@tanstack/react-router";
import {
  ChevronDown,
  LayoutDashboard,
  LogOut,
  Menu,
  Settings,
  UserRound,
} from "lucide-react";

import { HeaderAvatarButton } from "@/components/avatar-upload";
import { SiteBrand } from "@/components/site-brand";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/lib/auth-context";
import { DEFAULT_BROWSE_SEARCH } from "@/lib/resource-query";
import { isSupabaseConfigured } from "@/lib/supabase";
import { cn } from "@/lib/utils";

// Homepage sections, reachable from any page via `to="/"` + hash.
const SECTION_LINKS = [
  { label: "Discover", hash: "discover" },
  { label: "Categories", hash: "categories" },
  { label: "Library", hash: "library" },
  { label: "Recognition", hash: "recognition" },
] as const;

const NAV_LINK_CLASS =
  "cursor-pointer rounded-md px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground";

const NAV_LINK_ACTIVE_CLASS = "bg-accent text-accent-foreground";

export function SiteHeader() {
  return (
    <header className="site-header sticky top-0 z-40 border-b border-border bg-background">
      <div className="mx-auto flex h-16 w-full max-w-6xl items-center gap-4 px-4 sm:px-6 lg:px-8">
        <SiteBrand />

        <nav className="ml-4 hidden items-center gap-1 md:flex" aria-label="Main">
          <Link
            to="/browse"
            search={DEFAULT_BROWSE_SEARCH}
            className={NAV_LINK_CLASS}
            activeProps={{ className: NAV_LINK_ACTIVE_CLASS }}
          >
            Browse
          </Link>
          <Link
            to="/leaderboard"
            className={NAV_LINK_CLASS}
            activeProps={{ className: NAV_LINK_ACTIVE_CLASS }}
          >
            Leaderboard
          </Link>
          <Link to="/guide" className={NAV_LINK_CLASS} activeProps={{ className: NAV_LINK_ACTIVE_CLASS }}>How to use</Link>
          <div className="hidden items-center gap-1 lg:flex">
            {SECTION_LINKS.map((item) => (
              <Link key={item.hash} to="/" hash={item.hash} className={NAV_LINK_CLASS}>
                {item.label}
              </Link>
            ))}
          </div>
        </nav>

        <div className="ml-auto flex items-center gap-2">
          {!isSupabaseConfigured ? (
            <span className="hidden rounded-md border border-dashed border-border px-2 py-1 text-[11px] font-medium text-muted-foreground xl:inline-block">
              Prototype build
            </span>
          ) : null}

          <AccountMenu />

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
                <SheetDescription>Browse resources or jump to a homepage section.</SheetDescription>
              </SheetHeader>
              <nav className="mt-6 flex flex-col gap-1" aria-label="Main">
                <SheetClose asChild>
                  <Link to="/browse" search={DEFAULT_BROWSE_SEARCH} className={NAV_LINK_CLASS}>
                    Browse
                  </Link>
                </SheetClose>
                <SheetClose asChild>
                  <Link to="/leaderboard" className={NAV_LINK_CLASS}>
                    Leaderboard
                  </Link>
                </SheetClose>
                <SheetClose asChild>
                  <Link to="/guide" className={NAV_LINK_CLASS}>
                    How to use SemShare
                  </Link>
                </SheetClose>
                {SECTION_LINKS.map((item) => (
                  <SheetClose asChild key={item.hash}>
                    <Link to="/" hash={item.hash} className={NAV_LINK_CLASS}>
                      {item.label}
                    </Link>
                  </SheetClose>
                ))}
                <MobileAccountLinks />
              </nav>
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </header>
  );
}

/**
 * Account area of the header. Signed-out visitors always get Sign in and a
 * prominent Create account button — including when no Supabase project is
 * configured, because the auth routes still explain that state honestly rather
 * than the links silently disappearing.
 */
function AccountMenu() {
  const { status, user, profile, signOut } = useAuth();
  const router = useRouter();

  if (status === "loading") {
    return <Skeleton className="hidden h-9 w-24 md:block" />;
  }

  if (!user) {
    return (
      <div className="hidden items-center gap-2 md:flex">
        <Button asChild variant="ghost" size="sm">
          <Link to="/login" search={{ redirect: "/profile" }}>
            Sign in
          </Link>
        </Button>
        <Button asChild size="sm">
          <Link to="/signup">Create account</Link>
        </Button>
      </div>
    );
  }

  const name = profile?.displayName ?? user.email ?? "Account";

  return (
    <div className="flex items-center gap-1">
      <HeaderAvatarButton />
      <span className="hidden max-w-[8rem] truncate text-sm font-medium text-foreground sm:inline">
        {name}
      </span>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" size="icon" aria-label="Account menu">
            <ChevronDown className="size-4" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-56">
          <DropdownMenuLabel className="font-normal">
            <span className="block truncate text-sm font-medium text-foreground">{name}</span>
            {user.email ? (
              <span className="block truncate text-xs text-muted-foreground">{user.email}</span>
            ) : null}
          </DropdownMenuLabel>
          <DropdownMenuSeparator />
          <DropdownMenuItem asChild>
            <Link to="/dashboard" className="cursor-pointer">
              <LayoutDashboard className="size-4" />
              My Dashboard
            </Link>
          </DropdownMenuItem>
          <DropdownMenuItem asChild>
            <Link to="/profile" className="cursor-pointer">
              <UserRound className="size-4" />
              My Profile
            </Link>
          </DropdownMenuItem>
          <DropdownMenuItem asChild>
            <Link to="/settings" className="cursor-pointer">
              <Settings className="size-4" />
              Account Settings
            </Link>
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem
            className="cursor-pointer"
            onSelect={() => {
              void signOut().then(() => router.history.push("/"));
            }}
          >
            <LogOut className="size-4" />
            Sign out
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}

/** Account links for the mobile navigation sheet. */
function MobileAccountLinks() {
  const { status, user, signOut } = useAuth();
  const router = useRouter();

  if (status === "loading") {
    return null;
  }

  if (!user) {
    return (
      <div className="mt-4 flex flex-col gap-2 border-t border-border pt-4">
        <SheetClose asChild>
          <Link
            to="/signup"
            className={cn(buttonVariants({ size: "lg" }), "h-11 w-full justify-center")}
          >
            Create account
          </Link>
        </SheetClose>
        <SheetClose asChild>
          <Link
            to="/login"
            search={{ redirect: "/profile" }}
            className={cn(
              buttonVariants({ variant: "outline", size: "lg" }),
              "h-11 w-full justify-center",
            )}
          >
            Sign in
          </Link>
        </SheetClose>
      </div>
    );
  }

  return (
    <>
      <SheetClose asChild>
        <Link to="/dashboard" className={NAV_LINK_CLASS}>
          My Dashboard
        </Link>
      </SheetClose>
      <SheetClose asChild>
        <Link to="/profile" className={NAV_LINK_CLASS}>
          My Profile
        </Link>
      </SheetClose>
      <SheetClose asChild>
        <Link to="/settings" className={NAV_LINK_CLASS}>
          Account Settings
        </Link>
      </SheetClose>
      <SheetClose asChild>
        <button
          type="button"
          className={`${NAV_LINK_CLASS} text-left`}
          onClick={() => {
            void signOut().then(() => router.history.push("/"));
          }}
        >
          Sign out
        </button>
      </SheetClose>
    </>
  );
}
