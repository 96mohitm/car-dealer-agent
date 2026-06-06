import { Sidebar } from "@/components/layout/Sidebar";
import { useDemoPresentation } from "@/demo/DemoPresentationProvider";
import { cn, formatDateTime } from "@/lib/utils";

type AppShellProps = {
  children: React.ReactNode;
  title?: string;
  subtitle?: string;
  lastUpdated?: Date | null;
  action?: React.ReactNode;
};

export function AppShell({ children, title, subtitle, lastUpdated, action }: AppShellProps) {
  const { active } = useDemoPresentation();

  return (
    <div className="flex min-h-screen bg-slate-50">
      <Sidebar />
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="border-b bg-white px-8 py-5">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              {title && <h1 className="text-2xl font-bold tracking-tight text-slate-900">{title}</h1>}
              <p className="text-sm text-muted-foreground">
                {subtitle ?? "Dealership operations console"}
                {lastUpdated && (
                  <span className="ml-2 inline-flex items-center gap-1.5">
                    <span className="inline-block h-2 w-2 rounded-full bg-green-500" />
                    Live · {formatDateTime(lastUpdated.toISOString())}
                  </span>
                )}
              </p>
            </div>
            {action}
          </div>
        </header>
        <main className={cn("flex-1 px-8 py-6", active && "pb-36")}>{children}</main>
      </div>
    </div>
  );
}
