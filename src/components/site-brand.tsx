import { Link } from "@tanstack/react-router";

import { SemShareLogo, SemShareWordmark } from "@/components/semshare-logo";
import { cn } from "@/lib/utils";

interface SiteBrandProps {
  className?: string;
  withTagline?: boolean;
}

export function SiteBrand({ className, withTagline = false }: SiteBrandProps) {
  return (
    <Link to="/" className={cn("flex items-center gap-2.5 text-foreground", className)}>
      <SemShareLogo size={36} />
      <SemShareWordmark withTagline={withTagline} />
    </Link>
  );
}
