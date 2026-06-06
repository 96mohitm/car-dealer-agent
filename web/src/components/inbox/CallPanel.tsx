import { useEffect, useRef } from "react";
import { CheckCircle2, Phone, PhoneCall } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { CallState } from "@/api/client";
import { cn } from "@/lib/utils";

type CallPanelProps = {
  call: CallState | null;
  leadName: string;
};

function speakAgentLine(text: string) {
  if (!("speechSynthesis" in window)) return;
  const line = text.replace(/^Agent:\s*/i, "");
  const utterance = new SpeechSynthesisUtterance(line);
  utterance.rate = 1;
  utterance.pitch = 1;
  window.speechSynthesis.speak(utterance);
}

export function CallPanel({ call, leadName }: CallPanelProps) {
  const spokenRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    if (!call) return;
    call.messages.forEach((msg) => {
      if (spokenRef.current.has(msg.id)) return;
      if (msg.content.startsWith("Agent:")) {
        spokenRef.current.add(msg.id);
        speakAgentLine(msg.content);
      }
    });
  }, [call?.messages]);

  if (!call || call.call_status === "idle") {
    return (
      <Card className="border-dashed">
        <CardContent className="flex h-full min-h-[280px] flex-col items-center justify-center text-center text-muted-foreground">
          <Phone className="mb-3 h-10 w-10 opacity-40" />
          <p className="font-medium text-foreground">Voice outreach</p>
          <p className="mt-1 text-sm">AI call will begin once the buyer shares their number.</p>
        </CardContent>
      </Card>
    );
  }

  const ringing = call.call_status === "ringing";
  const inProgress = call.call_status === "in_progress";
  const completed = call.call_status === "completed";

  return (
    <Card className={cn("overflow-hidden border-0 shadow-md", completed && "ring-2 ring-green-200")}>
      <CardHeader className="bg-slate-900 text-white">
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2 text-base">
            {completed ? <CheckCircle2 className="h-5 w-5 text-green-400" /> : <PhoneCall className="h-5 w-5" />}
            {ringing && `Calling ${leadName}…`}
            {inProgress && `On call with ${leadName}`}
            {completed && "Call completed"}
          </CardTitle>
          <Badge variant="secondary" className="bg-white/15 text-white">
            {call.phone ?? "—"}
          </Badge>
        </div>
        {(ringing || inProgress) && (
          <div className="mt-4 flex items-end justify-center gap-1">
            {[...Array(12)].map((_, i) => (
              <span
                key={i}
                className="w-1 rounded-full bg-green-400 animate-pulse"
                style={{ height: `${12 + (i % 4) * 8}px`, animationDelay: `${i * 0.1}s` }}
              />
            ))}
          </div>
        )}
      </CardHeader>
      <CardContent className="max-h-80 space-y-2 overflow-y-auto p-4">
        {call.messages.length === 0 && ringing && (
          <p className="text-sm text-muted-foreground">Connecting outbound line…</p>
        )}
        {call.messages.map((msg) => (
          <p
            key={msg.id}
            className={cn(
              "rounded-lg px-3 py-2 text-sm",
              msg.content.startsWith("Agent:") ? "bg-slate-100" : "bg-green-50",
            )}
          >
            {msg.content}
          </p>
        ))}
        {completed && (
          <p className="pt-2 text-sm font-medium text-green-700">Appointment booking in progress…</p>
        )}
      </CardContent>
    </Card>
  );
}
