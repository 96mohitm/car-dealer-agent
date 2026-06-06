import { useState } from "react";
import { Link } from "react-router-dom";
import { Loader2, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import type { Campaign, Vehicle } from "@/api/client";
import { startLeads } from "@/api/client";
import { useToast } from "@/hooks/use-toast";

type GetLeadsButtonProps = {
  vehicle: Vehicle;
  campaign: Campaign | undefined;
  onStarted: () => void;
};

export function GetLeadsButton({ vehicle, campaign, onStarted }: GetLeadsButtonProps) {
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);

  const isRunning = campaign?.status === "active";
  const isDone = campaign?.status === "completed";

  async function handleClick() {
    setLoading(true);
    try {
      const result = await startLeads(vehicle.id);
      toast({
        title: "Agents activated",
        description: result.message,
      });
      onStarted();
    } catch (e) {
      toast({
        variant: "destructive",
        title: "Could not start agents",
        description: e instanceof Error ? e.message : "Unknown error",
      });
    } finally {
      setLoading(false);
    }
  }

  if (isRunning || loading) {
    return (
      <Button className="w-full" disabled>
        <Loader2 className="h-4 w-4 animate-spin" />
        Agents working…
      </Button>
    );
  }

  if (isDone) {
    return (
      <div className="flex flex-col gap-2">
        <Badge variant="success" className="justify-center py-1">
          Pipeline complete
        </Badge>
        <Button variant="outline" className="w-full" asChild>
          <Link to="/inbox">View leads in Inbox</Link>
        </Button>
      </div>
    );
  }

  return (
    <Button className="w-full" variant="success" onClick={handleClick}>
      <Sparkles className="h-4 w-4" />
      Get leads
    </Button>
  );
}
