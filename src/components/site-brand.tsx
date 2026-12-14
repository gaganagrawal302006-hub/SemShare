import { Link } from "@tanstack/react-router";
import { GraduationCap } from "lucide-react";

import { cn } from "@/lib/utils";

interface SiteBrandProps {
  className?: string;
  withTagline?: boolean;
}

export function SiteBrand({ className, withTagline = false }: SiteBrandProps) {
  return (
    <Link to="/" className={cn("flex items-center gap-2.5", className)}>
      <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground">
        <GraduationCap className="size-5" aria-hidden="true" />
      </span>
      <span className="flex flex-col leading-none">
        <span className="font-display text-lg font-semibold tracking-tight text-foreground">
          SemShare
        </span>
        {withTagline ? (
          <span className="mt-1 text-[11px] text-muted-foreground">
            Find what you need. Share what you know.
          </span>
        ) : null}
      </span>
    </Link>
  );
}
