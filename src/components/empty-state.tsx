import { LucideIcon } from "lucide-react";

export function EmptyState({
  icon: Icon,
  title,
  description,
}: {
  icon?: LucideIcon;
  title: string;
  description?: string;
}) {
  return (
    <div className="py-16 text-center text-muted-foreground bg-card/40 rounded-3xl border border-border border-dashed">
      {Icon && <Icon className="w-10 h-10 mx-auto mb-3 opacity-40" />}
      <div className="font-semibold text-foreground mb-1">{title}</div>
      {description && <div className="text-sm">{description}</div>}
    </div>
  );
}