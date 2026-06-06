import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ScrollArea } from "@/components/ui/scroll-area";

type ConversationSummaryProps = {
  summary: string | null;
};

export function ConversationSummary({ summary }: ConversationSummaryProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Conversation summary</CardTitle>
      </CardHeader>
      <CardContent>
        <ScrollArea className="max-h-64">
          <pre className="whitespace-pre-wrap rounded-md bg-muted/50 p-4 text-sm font-sans">
            {summary ?? "No conversation summary yet."}
          </pre>
        </ScrollArea>
      </CardContent>
    </Card>
  );
}
