import { FlaskConical } from "lucide-react";

import type { ResourceSource } from "@/lib/resources-service";
import { isSupabaseConfigured } from "@/lib/supabase";
import { cn } from "@/lib/utils";

export function DemoDataNotice({
  className,
  source,
}: {
  className?: string;
  source?: ResourceSource | undefined;
}) {
  // Once the page is served straight from the database there is nothing to
  // disclose, so the notice stays out of the way.
  if (source === "supabase") {
    return null;
  }

  return (
    <div
      className={cn(
        "flex items-start gap-2 rounded-lg border border-dashed border-border bg-muted/60 px-3 py-2 text-xs leading-relaxed text-muted-foreground",
        className,
      )}
    >
      <FlaskConical className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
      <p>
        <span className="font-medium text-foreground">Sample data.</span>{" "}
        {isSupabaseConfigured
          ? "The live library could not be reached, so bundled sample resources are shown instead."
          : "The resources, colleges and academic details on this page are sample placeholders. Connect a Supabase project to load real resources and student accounts."}
      </p>
    </div>
  );
}
