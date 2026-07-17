import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

interface Props {
  title: string;
  icon?: LucideIcon;
  right?: ReactNode;
  className?: string;
}

export function SectionHeader({ title, icon: Icon, right, className }: Props) {
  return (
    <div className={cn("mb-3 flex items-center justify-between", className)}>
      <div className="flex items-center gap-2">
        {Icon && <Icon size={14} className="text-muted" />}
        <h2 className="text-xs font-medium uppercase tracking-[0.14em] text-muted">{title}</h2>
      </div>
      {right}
    </div>
  );
}
