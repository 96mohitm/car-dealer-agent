import { Inbox } from "lucide-react";

type EmptyStateProps = {
  title: string;
  description?: string;
};

export function EmptyState({ title, description }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center py-10 text-center text-muted-foreground">
      <Inbox className="mb-3 h-8 w-8 opacity-50" />
      <p className="font-medium text-foreground">{title}</p>
      {description && <p className="mt-1 text-sm">{description}</p>}
    </div>
  );
}
