import { Link } from "react-router-dom";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import type { Lead, Vehicle } from "@/api/client";
import { StageBadge } from "@/components/shared/StageBadge";
import { EmptyState } from "@/components/shared/EmptyState";
import { formatRelativeTime, vehicleLabel } from "@/lib/utils";

type LeadsTableProps = {
  leads: Lead[];
  totalLeads: number;
  vehicles: Vehicle[];
  stageFilter: string;
  onStageFilterChange: (stage: string) => void;
  highlightLeadId?: string | null;
  page: number;
  pageSize: number;
  onPageChange: (page: number) => void;
};

const FILTER_STAGES = ["all", "new", "contacted", "qualified", "appointment_scheduled", "completed", "lost"];

export function LeadsTable({
  leads,
  totalLeads,
  vehicles,
  stageFilter,
  onStageFilterChange,
  highlightLeadId,
  page,
  pageSize,
  onPageChange,
}: LeadsTableProps) {
  const vehicleMap = new Map(vehicles.map((v) => [v.id, v]));
  const totalPages = Math.max(1, Math.ceil(totalLeads / pageSize));

  return (
    <Card>
      <CardHeader className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <CardTitle>Leads</CardTitle>
          <p className="text-sm text-muted-foreground">{totalLeads.toLocaleString()} total in pipeline</p>
        </div>
        <Tabs value={stageFilter} onValueChange={onStageFilterChange}>
          <TabsList className="flex h-auto flex-wrap">
            {FILTER_STAGES.map((stage) => (
              <TabsTrigger key={stage} value={stage} className="text-xs">
                {stage === "all" ? "All" : stage.replace(/_/g, " ")}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
      </CardHeader>
      <CardContent>
        {leads.length === 0 ? (
          <EmptyState
            title="No leads yet"
            description="Add inventory and click Get leads — agents will capture and qualify buyers for you."
          />
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Customer</TableHead>
                <TableHead>Phone</TableHead>
                <TableHead>Vehicle</TableHead>
                <TableHead>Stage</TableHead>
                <TableHead>Interest</TableHead>
                <TableHead>Intent</TableHead>
                <TableHead>Last action</TableHead>
                <TableHead>Updated</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {leads.map((lead) => {
                const vehicle = lead.vehicle_id ? vehicleMap.get(lead.vehicle_id) : undefined;
                return (
                  <TableRow
                    key={lead.id}
                    className={highlightLeadId === lead.id ? "bg-accent/5" : undefined}
                  >
                    <TableCell>
                      <Link to={`/leads/${lead.id}`} className="font-medium text-accent hover:underline">
                        {lead.name ?? "—"}
                      </Link>
                    </TableCell>
                    <TableCell>{lead.phone}</TableCell>
                    <TableCell>
                      {vehicle ? vehicleLabel(vehicle.make, vehicle.model, vehicle.year) : "—"}
                    </TableCell>
                    <TableCell>
                      <StageBadge stage={lead.stage} pulse={highlightLeadId === lead.id} />
                    </TableCell>
                    <TableCell>{lead.interest_score?.toFixed(2) ?? "—"}</TableCell>
                    <TableCell>{lead.intent_score?.toFixed(2) ?? "—"}</TableCell>
                    <TableCell className="max-w-[180px] truncate text-muted-foreground">
                      {lead.last_action ?? "—"}
                    </TableCell>
                    <TableCell className="text-muted-foreground">{formatRelativeTime(lead.updated_at)}</TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        )}
        {totalLeads > pageSize && (
          <div className="mt-4 flex items-center justify-between">
            <p className="text-sm text-muted-foreground">
              Page {page + 1} of {totalPages}
            </p>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" disabled={page === 0} onClick={() => onPageChange(page - 1)}>
                <ChevronLeft className="h-4 w-4" />
                Previous
              </Button>
              <Button
                variant="outline"
                size="sm"
                disabled={page >= totalPages - 1}
                onClick={() => onPageChange(page + 1)}
              >
                Next
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
