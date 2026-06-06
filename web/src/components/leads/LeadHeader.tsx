import { ArrowLeft } from "lucide-react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import type { LeadDetail } from "@/api/client";
import { StageBadge } from "@/components/shared/StageBadge";
import { ScoreBar } from "@/components/shared/ScoreBar";

type LeadHeaderProps = {
  lead: LeadDetail;
};

export function LeadHeader({ lead }: LeadHeaderProps) {
  return (
    <div className="space-y-4">
      <Button variant="ghost" size="sm" asChild>
        <Link to="/">
          <ArrowLeft className="h-4 w-4" />
          Back to dashboard
        </Link>
      </Button>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-2xl font-bold">{lead.name ?? "Unknown lead"}</h1>
            <StageBadge stage={lead.stage} />
          </div>
          <p className="mt-1 text-muted-foreground">{lead.phone}</p>
        </div>
        <div className="grid w-full max-w-sm gap-3">
          <ScoreBar label="Interest score" value={lead.interest_score} />
          <ScoreBar label="Intent score" value={lead.intent_score} />
        </div>
      </div>
    </div>
  );
}
