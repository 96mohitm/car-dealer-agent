export const DEMO_DURATION_MS = 105_000;

export type DemoSectionId = "intro" | "pipeline" | "funnel" | "inventory" | "inbox" | "calendar" | "close";

export type DemoSection = {
  id: DemoSectionId;
  startMs: number;
  endMs: number;
  label: string;
  route: string;
  cue: string;
};

/** Timeline aligned to the ~1:45 presenter script */
export const DEMO_SECTIONS: DemoSection[] = [
  {
    id: "intro",
    startMs: 0,
    endMs: 18_000,
    label: "Intro",
    route: "/",
    cue: "AutoMonk — autonomous Business Development Center. Dealer adds inventory; agents run the funnel.",
  },
  {
    id: "pipeline",
    startMs: 18_000,
    endMs: 38_000,
    label: "Pipeline",
    route: "/",
    cue: "Multi-agent orchestration — Listing, Engagement, Call, and Appointment agents.",
  },
  {
    id: "funnel",
    startMs: 38_000,
    endMs: 52_000,
    label: "Funnel",
    route: "/",
    cue: "Leads flow from Marketplace to qualified appointments. Activity feed goes live.",
  },
  {
    id: "inventory",
    startMs: 52_000,
    endMs: 68_000,
    label: "Inventory",
    route: "/inventory",
    cue: "Add a car — live on Marketplace. Campaigns spin up automatically.",
  },
  {
    id: "inbox",
    startMs: 68_000,
    endMs: 88_000,
    label: "Inbox",
    route: "/inbox",
    cue: "Chat first, then AI voice calls with live transcripts.",
  },
  {
    id: "calendar",
    startMs: 88_000,
    endMs: 102_000,
    label: "Calendar",
    route: "/calendar",
    cue: "Confirmed test drives land on the calendar — synced automatically.",
  },
  {
    id: "close",
    startMs: 102_000,
    endMs: DEMO_DURATION_MS,
    label: "Close",
    route: "/",
    cue: "AutoMonk turns inventory into revenue. Add cars. Get leads. Agents run the rest.",
  },
];

export type StagedMetrics = {
  total_leads?: number;
  total_vehicles?: number;
  active_campaigns?: number;
  calls_in_progress?: number;
  calls_ringing?: number;
  appointments_today?: number;
  conversion_rate?: number;
};

function easeOut(t: number) {
  return 1 - (1 - Math.min(1, Math.max(0, t))) ** 3;
}

function ramp(t: number, start: number, end: number, from: number, to: number) {
  if (t <= start) return from;
  if (t >= end) return to;
  return from + (to - from) * easeOut((t - start) / (end - start));
}

export function getCurrentSection(elapsedMs: number): DemoSection {
  const section =
    DEMO_SECTIONS.find((s) => elapsedMs >= s.startMs && elapsedMs < s.endMs) ??
    DEMO_SECTIONS[DEMO_SECTIONS.length - 1];
  return section;
}

export function getStagedMetrics(actual: StagedMetrics, elapsedMs: number): StagedMetrics {
  if (elapsedMs >= DEMO_DURATION_MS) return actual;

  const vehicles = Math.round(ramp(elapsedMs, 2_000, 14_000, 0, actual.total_vehicles ?? 0));
  const campaigns = Math.round(ramp(elapsedMs, 14_000, 20_000, 0, actual.active_campaigns ?? 0));
  const leads = Math.round(ramp(elapsedMs, 20_000, 34_000, 0, actual.total_leads ?? 0));
  const callsTotal = (actual.calls_in_progress ?? 0) + (actual.calls_ringing ?? 0);
  const calling = Math.round(ramp(elapsedMs, 30_000, 38_000, 0, callsTotal));
  const ringing = Math.round(calling * ((actual.calls_ringing ?? 0) / Math.max(callsTotal, 1)));
  const inProgress = Math.max(0, calling - ringing);
  const appts = Math.round(ramp(elapsedMs, 88_000, 98_000, 0, actual.appointments_today ?? 0));
  const conversion =
    elapsedMs >= 36_000
      ? (actual.conversion_rate ?? 0)
      : Math.round(ramp(elapsedMs, 34_000, 36_000, 0, actual.conversion_rate ?? 0) * 10) / 10;

  return {
    total_vehicles: vehicles,
    active_campaigns: campaigns,
    total_leads: leads,
    calls_ringing: ringing,
    calls_in_progress: inProgress,
    appointments_today: appts,
    conversion_rate: conversion,
  };
}

const STAGE_ORDER = [
  "new",
  "contacted",
  "qualified",
  "appointment_scheduled",
  "completed",
  "lost",
] as const;

export function getStagedStageCounts(
  actual: Record<string, number>,
  elapsedMs: number,
): Record<string, number> {
  if (elapsedMs >= DEMO_DURATION_MS) return actual;
  if (elapsedMs < 38_000) return {};

  const result: Record<string, number> = {};
  STAGE_ORDER.forEach((stage, index) => {
    const start = 38_000 + index * 2_300;
    const end = start + 1_800;
    result[stage] = Math.round(ramp(elapsedMs, start, end, 0, actual[stage] ?? 0));
  });
  return result;
}

export function getVisibleSlice<T>(items: T[], elapsedMs: number, startMs: number, endMs: number): T[] {
  if (elapsedMs < startMs) return [];
  if (elapsedMs >= endMs || elapsedMs >= DEMO_DURATION_MS) return items;
  const progress = (elapsedMs - startMs) / (endMs - startMs);
  const count = Math.max(1, Math.ceil(items.length * easeOut(progress)));
  return items.slice(0, count);
}

export function isPast(elapsedMs: number, atMs: number) {
  return elapsedMs >= atMs;
}

export function formatDemoTime(ms: number) {
  const totalSec = Math.floor(ms / 1000);
  const m = Math.floor(totalSec / 60);
  const s = totalSec % 60;
  return `${m}:${String(s).padStart(2, "0")}`;
}

export function isPresentationEnabled(): boolean {
  if (import.meta.env.VITE_DEMO_PRESENTATION === "false") return false;
  if (import.meta.env.VITE_DEMO_PRESENTATION === "true") return true;
  if (typeof window !== "undefined") {
    const params = new URLSearchParams(window.location.search);
    if (params.get("present") === "1") return true;
    if (params.get("present") === "0") return false;
  }
  return false;
}
