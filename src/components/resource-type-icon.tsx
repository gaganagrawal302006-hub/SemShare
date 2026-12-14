import {
  ClipboardList,
  FileClock,
  FileText,
  FlaskConical,
  FolderOpen,
  Youtube,
  type LucideIcon,
} from "lucide-react";

import type { ResourceType } from "@/lib/resource-data";
import { cn } from "@/lib/utils";

const RESOURCE_TYPE_ICONS: Record<ResourceType, LucideIcon> = {
  Notes: FileText,
  PYQ: FileClock,
  Assignment: ClipboardList,
  "Practical Material": FlaskConical,
  "YouTube Video/Playlist": Youtube,
  Other: FolderOpen,
};

interface ResourceTypeIconProps {
  type: ResourceType;
  className?: string;
}

export function ResourceTypeIcon({ type, className }: ResourceTypeIconProps) {
  const Icon = RESOURCE_TYPE_ICONS[type];

  return <Icon className={cn("size-4", className)} aria-hidden="true" />;
}
