import { BadgeCheck, ShieldAlert, ShieldQuestion, ShieldX } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { VERIFICATION_LABELS, type VerificationStatus } from "@/lib/auth-context";
import { cn } from "@/lib/utils";

interface VerificationBadgeProps {
  status?: VerificationStatus | undefined;
  className?: string;
}

/**
 * Read-only view of a student's verification status. Verification is an
 * administrative decision, so this badge only ever reflects the stored status —
 * it is never editable by the account owner.
 */
export function VerificationBadge({ status = "unverified", className }: VerificationBadgeProps) {
  const label = VERIFICATION_LABELS[status];

  if (status === "verified") {
    return (
      <Badge variant="outline" className={cn("gap-1 bg-primary/10 text-primary", className)}>
        <BadgeCheck className="size-3.5" aria-hidden="true" />
        {label}
      </Badge>
    );
  }

  if (status === "pending") {
    return (
      <Badge
        variant="outline"
        className={cn("gap-1 bg-secondary text-secondary-foreground", className)}
      >
        <ShieldQuestion className="size-3.5" aria-hidden="true" />
        {label}
      </Badge>
    );
  }

  if (status === "rejected") {
    return (
      <Badge variant="outline" className={cn("gap-1 text-destructive", className)}>
        <ShieldX className="size-3.5" aria-hidden="true" />
        {label}
      </Badge>
    );
  }

  return (
    <Badge variant="outline" className={cn("gap-1 text-muted-foreground", className)}>
      <ShieldAlert className="size-3.5" aria-hidden="true" />
      {label}
    </Badge>
  );
}
