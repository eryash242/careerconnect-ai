import React, { useEffect, useRef, useState } from "react";
import { Bot, Send, Sparkles, Trash2, User as UserIcon } from "lucide-react";
import { useToast } from "../../context/ToastContext";
import { api } from "../../lib/api";
import type { ChatMessage } from "../../types";
import { Badge, EngineBadge } from "../ui/Badge";
import { Button } from "../ui/Button";
import { Card } from "../ui/Card";

const QUICK_PROMPTS = [
  "Rank my top matching jobs right now",
  "How can I boost my resume score?",
  "Build my skill gap roadmap",
  "Give me an interview prep plan",
];

export function CareerAssistant() {
  const { toast } = useToast();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [loadingHistory, setLoadingHistory] = useState(true);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const load = async () => {
      try {
        const res = await api.get<{ messages: ChatMessage[] }>("/api/ai/assistant/history");
        setMessages(res.messages);
      } catch {
        // silent
      } finally {
        setLoadingHistory(false);
      }
    };
    void load();
  }, []);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const sendMessage = async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed) return;
    setInput("");
    const optimistic: ChatMessage = {
      id: `local-${Date.now()}`,
      sender: "user",
      content: trimmed,
      created_at: new Date().toISOString(),
    };
    setMessages((prev) => [...prev, optimistic]);
    setSending(true);

    try {
      const reply = await api.post<ChatMessage>("/api/ai/assistant/chat", { message: trimmed });
      setMessages((prev) => [...prev, reply]);
    } catch (err) {
      toast(err instanceof Error ? err.message : "Assistant request failed", "error");
    } finally {
      setSending(false);
    }
  };

  const handleClear = async () => {
    try {
      await api.delete("/api/ai/assistant/history");
      setMessages([]);
      toast("Conversation cleared", "info");
    } catch {
      // ignore
    }
  };

  return (
    <Card padding="none" className="flex h-[580px] flex-col overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800/80 px-5 py-4">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-violet-600 to-cyan-500 text-white">
            <Bot className="h-4 w-4" />
          </div>
          <div>
            <h2 className="font-display text-base font-semibold text-white">
              CareerConnect AI Copilot
            </h2>
            <p className="text-xs text-slate-400">
              Grounded in your MongoDB profile, resume audit, and live openings
            </p>
          </div>
        </div>
        {messages.length > 0 && (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => void handleClear()}
            icon={<Trash2 className="h-3.5 w-3.5" />}
          >
            Clear
          </Button>
        )}
      </div>

      {/* Messages */}
      <div className="flex-1 space-y-4 overflow-y-auto px-5 py-4">
        {loadingHistory ? (
          <p className="text-xs text-slate-400">Loading conversation...</p>
        ) : messages.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center text-center">
            <Sparkles className="mb-3 h-7 w-7 text-violet-400" />
            <p className="font-display text-sm font-semibold text-white">
              Ask your personalized career strategist
            </p>
            <p className="mt-1 max-w-md text-xs text-slate-400">
              Every reply inspects your verified skills, resume readiness, and active roles in real time.
            </p>
            <div className="mt-5 flex flex-wrap justify-center gap-2">
              {QUICK_PROMPTS.map((qp) => (
                <button
                  key={qp}
                  type="button"
                  onClick={() => void sendMessage(qp)}
                  className="rounded-xl border border-slate-700/80 bg-slate-900/70 px-3 py-1.5 text-xs text-slate-200 transition hover:border-violet-400/50 hover:text-white"
                >
                  {qp}
                </button>
              ))}
            </div>
          </div>
        ) : (
          messages.map((m) => (
            <div
              key={m.id}
              className={`flex gap-3 ${m.sender === "user" ? "justify-end" : "justify-start"}`}
            >
              {m.sender === "assistant" && (
                <div className="mt-1 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-violet-500/20 text-violet-300">
                  <Bot className="h-3.5 w-3.5" />
                </div>
              )}
              <div
                className={`max-w-[82%] space-y-2 rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                  m.sender === "user"
                    ? "bg-gradient-to-r from-violet-600 to-indigo-600 text-white"
                    : "border border-slate-800 bg-slate-950/80 text-slate-200"
                }`}
              >
                <div className="whitespace-pre-line">{m.content}</div>
                {m.suggested_jobs && m.suggested_jobs.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 border-t border-slate-800 pt-2">
                    {m.suggested_jobs.map((sj) => (
                      <Badge key={sj.id} tone="cyan">
                        {sj.title} · {sj.match_score}%
                      </Badge>
                    ))}
                  </div>
                )}
                {m.engine && (
                  <div className="pt-1">
                    <EngineBadge engine={m.engine} />
                  </div>
                )}
              </div>
              {m.sender === "user" && (
                <div className="mt-1 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-slate-800 text-slate-300">
                  <UserIcon className="h-3.5 w-3.5" />
                </div>
              )}
            </div>
          ))
        )}
        <div ref={endRef} />
      </div>

      {/* Input */}
      <form
        onSubmit={(e: React.FormEvent) => {
          e.preventDefault();
          void sendMessage(input);
        }}
        className="flex items-center gap-2 border-t border-slate-800/80 bg-slate-950/60 px-4 py-3"
      >
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask about resume edits, top job matches, skill gaps, or interview prep..."
          className="h-10 flex-1 rounded-xl border border-slate-700/80 bg-slate-900/70 px-3.5 text-sm text-white placeholder-slate-500 focus:border-violet-400 focus:outline-none"
        />
        <Button
          type="submit"
          variant="primary"
          loading={sending}
          icon={<Send className="h-4 w-4" />}
        >
          Send
        </Button>
      </form>
    </Card>
  );
}
