const API_BASE = import.meta.env.VITE_API_BASE ?? "http://localhost:8000";

export type Lead = {
  id: string;
  phone: string | null;
  name: string | null;
  vehicle_id: string | null;
  campaign_id: string | null;
  call_status: string;
  call_transcript: string | null;
  stage: string;
  interest_score: number | null;
  intent_score: number | null;
  budget: number | null;
  timeline: string | null;
  inbound_message: string | null;
  conversation_summary: string | null;
  last_action: string | null;
  next_action: string | null;
  call_attempts: number;
  notes: string | null;
  created_at: string;
  updated_at: string;
};

export type LeadDetail = Lead & {
  activities: Activity[];
  vehicle: Vehicle | null;
};

export type Activity = {
  id: string;
  lead_id: string;
  agent: string;
  action: string;
  detail: string | null;
  created_at: string;
};

export type Appointment = {
  id: string;
  lead_id: string;
  vehicle_id: string | null;
  type: string;
  scheduled_at: string;
  status: string;
  calendar_event_id: string | null;
  created_at?: string;
  lead_name?: string | null;
  vehicle_label?: string | null;
};

export type Vehicle = {
  id: string;
  make: string;
  model: string;
  year: number;
  price: number;
  status: string;
  images?: string[];
  marketplace_listing_id?: string | null;
};

export type Campaign = {
  id: string;
  name: string;
  vehicle_id: string;
  channel: string;
  status: string;
  listing_id: string | null;
  created_at: string;
  lead_count: number;
  vehicle: Vehicle | null;
};

export type Message = {
  id: string;
  lead_id: string;
  sender: string;
  content: string;
  message_type: string;
  created_at: string;
};

export type CallState = {
  lead_id: string;
  call_status: string;
  phone: string | null;
  transcript: string | null;
  messages: Message[];
};

export type Dashboard = {
  stage_counts: Record<string, number>;
  todays_appointments: Appointment[];
  recent_activities: Activity[];
  metrics: Record<string, number>;
};

export type LeadsPage = {
  total: number;
  items: Lead[];
};

export type VehicleCreate = {
  make: string;
  model: string;
  year: number;
  price: number;
  images?: string[];
};

export type CampaignCreate = {
  name: string;
  vehicle_id: string;
  channel?: string;
};

export type LeadUpdateRequest = {
  stage?: string;
  notes?: string;
  name?: string;
};

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, init);
  if (!res.ok) {
    const detail = await res.text();
    throw new Error(detail || `Request failed: ${res.status}`);
  }
  return res.json();
}

export async function fetchDashboard(): Promise<Dashboard> {
  return request("/api/dashboard");
}

export async function fetchLeads(options?: {
  stage?: string;
  limit?: number;
  offset?: number;
  activeCalls?: boolean;
}): Promise<LeadsPage> {
  const params = new URLSearchParams();
  if (options?.stage && options.stage !== "all") params.set("stage", options.stage);
  if (options?.limit) params.set("limit", String(options.limit));
  if (options?.offset) params.set("offset", String(options.offset));
  if (options?.activeCalls) params.set("active_calls", "true");
  const query = params.toString() ? `?${params.toString()}` : "";
  return request(`/api/leads${query}`);
}

export async function fetchLead(id: string): Promise<LeadDetail> {
  return request(`/api/leads/${id}`);
}

export async function patchLead(id: string, body: LeadUpdateRequest): Promise<Lead> {
  return request(`/api/leads/${id}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

export async function fetchVehicles(): Promise<Vehicle[]> {
  return request("/api/vehicles");
}

export async function createVehicle(body: VehicleCreate): Promise<Vehicle> {
  return request("/api/vehicles", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

export async function fetchAppointments(): Promise<Appointment[]> {
  return request("/api/appointments");
}

export async function fetchCampaigns(): Promise<Campaign[]> {
  return request("/api/campaigns");
}

export async function createCampaign(body: CampaignCreate): Promise<Campaign> {
  return request("/api/campaigns", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

export async function launchCampaign(id: string): Promise<Campaign> {
  return request(`/api/campaigns/${id}/launch`, { method: "POST" });
}

export async function startLeads(vehicleId: string): Promise<{
  campaign_id: string;
  vehicle_id: string;
  status: string;
  message: string;
}> {
  return request(`/api/vehicles/${vehicleId}/start-leads`, { method: "POST" });
}

export async function fetchMessages(leadId: string): Promise<Message[]> {
  return request(`/api/leads/${leadId}/messages`);
}

export async function fetchCall(leadId: string): Promise<CallState> {
  return request(`/api/leads/${leadId}/call`);
}

export async function fetchCalendar(month: string): Promise<{ month: string; appointments: Appointment[] }> {
  return request(`/api/calendar?month=${month}`);
}
