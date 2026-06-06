import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { patchLead } from "@/api/client";
import { STAGE_ORDER } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";

type LeadOverrideFormProps = {
  leadId: string;
  stage: string;
  notes: string | null;
  onUpdated: () => void;
};

export function LeadOverrideForm({ leadId, stage, notes, onUpdated }: LeadOverrideFormProps) {
  const { toast } = useToast();
  const [nextStage, setNextStage] = useState(stage);
  const [nextNotes, setNextNotes] = useState(notes ?? "");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    try {
      await patchLead(leadId, { stage: nextStage, notes: nextNotes });
      toast({ title: "Lead updated", description: "Manual override saved." });
      onUpdated();
    } catch (err) {
      toast({
        variant: "destructive",
        title: "Update failed",
        description: err instanceof Error ? err.message : "Unknown error",
      });
    } finally {
      setLoading(false);
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Manual override</CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="grid gap-4">
          <div className="grid gap-2">
            <Label>Stage</Label>
            <Select value={nextStage} onValueChange={setNextStage}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {STAGE_ORDER.map((s) => (
                  <SelectItem key={s} value={s}>
                    {s.replace(/_/g, " ")}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="grid gap-2">
            <Label htmlFor="notes">Notes</Label>
            <Textarea id="notes" value={nextNotes} onChange={(e) => setNextNotes(e.target.value)} />
          </div>
          <Button type="submit" disabled={loading}>
            {loading ? "Saving..." : "Save override"}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
