import { useEffect, useRef } from "react";
import { Phone } from "lucide-react";
import type { Message } from "@/api/client";
import { cn } from "@/lib/utils";

type ChatThreadProps = {
  messages: Message[];
  leadName: string;
};

export function ChatThread({ messages, leadName }: ChatThreadProps) {
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length]);

  return (
    <div className="flex h-full flex-col rounded-xl border bg-white">
      <div className="border-b px-5 py-4">
        <h3 className="font-semibold">{leadName}</h3>
        <p className="text-sm text-muted-foreground">Facebook Marketplace conversation</p>
      </div>
      <div className="flex-1 space-y-3 overflow-y-auto p-5" style={{ maxHeight: "520px" }}>
        {messages.length === 0 ? (
          <p className="text-center text-sm text-muted-foreground">Waiting for buyer message...</p>
        ) : (
          messages.map((msg) => {
            const isLead = msg.sender === "lead";
            const isPhone = msg.message_type === "phone_reveal";
            return (
              <div key={msg.id} className={cn("flex", isLead ? "justify-start" : "justify-end")}>
                <div
                  className={cn(
                    "max-w-[85%] rounded-2xl px-4 py-2.5 text-sm shadow-sm",
                    isLead ? "rounded-bl-md bg-slate-100 text-slate-900" : "rounded-br-md bg-accent text-white",
                    isPhone && "ring-2 ring-green-400",
                  )}
                >
                  {isPhone && (
                    <div className="mb-1 flex items-center gap-1 text-xs font-semibold text-green-700">
                      <Phone className="h-3 w-3" />
                      Phone captured
                    </div>
                  )}
                  {msg.content}
                </div>
              </div>
            );
          })
        )}
        <div ref={bottomRef} />
      </div>
    </div>
  );
}
