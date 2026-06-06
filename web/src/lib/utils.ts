import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatPrice(price: number) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(price);
}

export function formatDateTime(value: string) {
  return new Intl.DateTimeFormat("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}

export function formatRelativeTime(value: string) {
  const diffMs = Date.now() - new Date(value).getTime();
  const seconds = Math.floor(diffMs / 1000);
  if (seconds < 60) return `${seconds}s ago`;
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  return formatDateTime(value);
}

export function formatAppointmentLabel(value: string) {
  const date = new Date(value);
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  const isTomorrow =
    date.getDate() === tomorrow.getDate() &&
    date.getMonth() === tomorrow.getMonth() &&
    date.getFullYear() === tomorrow.getFullYear();
  if (isTomorrow) {
    return `Tomorrow ${date.toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" })}`;
  }
  return formatDateTime(value);
}

export const STAGE_ORDER = [
  "new",
  "contacted",
  "qualified",
  "appointment_scheduled",
  "completed",
  "lost",
] as const;

export const STAGE_LABELS: Record<string, string> = {
  new: "New",
  contacted: "Contacted",
  qualified: "Qualified",
  appointment_scheduled: "Appt Scheduled",
  completed: "Completed",
  lost: "Lost",
};

export const STAGE_COLORS: Record<string, string> = {
  new: "bg-slate-500",
  contacted: "bg-blue-500",
  qualified: "bg-violet-500",
  appointment_scheduled: "bg-green-600",
  completed: "bg-emerald-600",
  lost: "bg-red-500",
};

export function vehicleLabel(make?: string, model?: string, year?: number) {
  if (!make || !model) return "—";
  return year ? `${year} ${make} ${model}` : `${make} ${model}`;
}

export function appointmentTypeLabel(type: string) {
  return type === "home_visit" ? "Home visit" : "Dealership";
}
