import { FlaskConical } from "lucide-react";

import { cn } from "@/lib/utils";

export function DemoDataNotice({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        "flex items-start gap-2 rounded-lg border border-dashed border-border bg-muted/60 px-3 py-2 text-xs leading-relaxed text-muted-foreground",
        className,
      )}
    >
      <FlaskConical className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
      <p>
        <span className="font-medium text-foreground">Demo data.</span> The resources, colleges and
        academic details on this page are sample placeholders. No database, student accounts or file
        storage are connected yet.
      </p>
    </div>
  );
}
