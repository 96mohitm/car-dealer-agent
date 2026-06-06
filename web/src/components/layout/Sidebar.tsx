import { NavLink } from "react-router-dom";
import {
  CalendarDays,
  Car,
  Inbox,
  LayoutDashboard,
} from "lucide-react";
import { useDemoPresentation } from "@/demo/DemoPresentationProvider";
import { cn } from "@/lib/utils";

const navItems = [
  { to: "/", label: "Dashboard", icon: LayoutDashboard },
  { to: "/inventory", label: "Inventory", icon: Car },
  { to: "/inbox", label: "Inbox", icon: Inbox },
  { to: "/calendar", label: "Calendar", icon: CalendarDays },
];

export function Sidebar() {
  const { active, section } = useDemoPresentation();

  return (
    <aside className="flex w-64 shrink-0 flex-col border-r bg-primary text-primary-foreground">
      <div className="border-b border-white/10 px-6 py-6">
        <div className="flex items-center gap-2">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-white/15 text-sm font-bold">
            AB
          </div>
          <div>
            <p className="font-semibold tracking-tight">AutoBDC</p>
            <p className="text-xs text-primary-foreground/60">Business Development Center</p>
          </div>
        </div>
      </div>
      <nav className="flex flex-1 flex-col gap-1 p-3">
        {navItems.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            end={to === "/"}
            className={({ isActive }) =>
              cn(
                "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
                isActive
                  ? "bg-white/15 text-white"
                  : "text-primary-foreground/70 hover:bg-white/10 hover:text-white",
                active && section.route === to && !isActive && "ring-2 ring-emerald-400/60 animate-pulse",
              )
            }
          >
            <Icon className="h-4 w-4" />
            {label}
          </NavLink>
        ))}
      </nav>
    </aside>
  );
}
