import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowUp,
  Check,
  Copy,
  Menu,
  RotateCcw,
  Square,
} from "lucide-react";
import { ChatSidebar } from "./components/ChatSidebar";
import { LockScreenMode } from "./components/LockScreenMode";
import { RichMessageContent } from "./components/RichMessageContent";
import {
  ChatMessage,
  ChatSession,
  LANGUAGE_VIBES,
  LanguageVibe,
  MODE_DEFINITIONS,
  QuickMode,
} from "./types/mbuddy";

const STORAGE_SESSIONS_KEY = "mbuddy_sessions_v1";
const STORAGE_VIBE_KEY = "mbuddy_vibe_v1";
const STORAGE_USER_NAME_KEY = "mbuddy_user_name_v1";

function detectNameFromText(text: string): string | null {
  const match = text.match(
    /(?:my name is|i am|i'm|call me|jina langu ni|naitwa)\s+([A-Za-z][A-Za-z'-]{1,24})/i
  );
  if (match?.[1]) {
    const candidate = match[1].trim();
    if (
      !/^(a|an|the|going|doing|looking|asking|trying|here|good|fine|ready|happy|sad|tired|hungry|kenyan|mbuddy|ok|okay|well)$/i.test(
        candidate
      )
    ) {
      return candidate;
    }
  }
  return null;
}

function createEmptySession(): ChatSession {
  return {
    id: `chat-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    title: "New Chat",
    updatedAt: Date.now(),
    messages: [],
  };
}

function formatClockTime(timestamp: number): string {
  return new Date(timestamp).toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  });
}

function MbuddyMark({ size = 28 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 36 36"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className="shrink-0"
    >
      <path
        d="M18 3C9.716 3 3 9.163 3 16.765c0 4.028 1.883 7.648 4.892 10.173l-.99 5.36a.75.75 0 0 0 1.113.784l5.158-2.927A16.2 16.2 0 0 0 18 30.53c8.284 0 15-6.163 15-13.765C33 9.163 26.284 3 18 3Z"
        fill="#2563EB"
      />
      <path
        d="M12.5 16.5a1.5 1.5 0 1 1 0-3 1.5 1.5 0 0 1 0 3Zm11 0a1.5 1.5 0 1 1 0-3 1.5 1.5 0 0 1 0 3Zm-9.2 3.8c1.1 1.35 2.4 2 3.7 2s2.6-.65 3.7-2"
        stroke="#FFFFFF"
        strokeWidth="2.1"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export default function App() {
  const [sessions, setSessions] = useState<ChatSession[]>(() => {
    const fresh = createEmptySession();
    try {
      const saved = localStorage.getItem(STORAGE_SESSIONS_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as ChatSession[];
        if (Array.isArray(parsed) && parsed.length > 0) {
          const validSaved = parsed
            .map((s) => ({
              ...s,
              messages: (s.messages || []).filter(
                (m) =>
                  m.role === "user" ||
                  Boolean(m.content?.trim()) ||
                  Boolean(m.error)
              ),
            }))
            .filter((s) => s.messages.length > 0);
          return [fresh, ...validSaved];
        }
      }
    } catch {
      // Fallback to fresh session
    }
    return [fresh];
  });

  const [activeSessionId, setActiveSessionId] = useState<string>(() => {
    return sessions[0]?.id || "";
  });

  const [activeMode, setActiveMode] = useState<QuickMode>("chat");
  const [languageVibe, setLanguageVibe] = useState<LanguageVibe>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_VIBE_KEY) as LanguageVibe;
      if (saved && LANGUAGE_VIBES.some((v) => v.id === saved)) {
        return saved;
      }
    } catch {
      // Ignore storage errors
    }
    return "auto";
  });

  const [input, setInput] = useState("");
  const [isStreaming, setIsStreaming] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [lockScreenOpen, setLockScreenOpen] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [userName, setUserName] = useState<string>(() => {
    try {
      return localStorage.getItem(STORAGE_USER_NAME_KEY) || "";
    } catch {
      return "";
    }
  });

  const abortRef = useRef<AbortController | null>(null);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  const activeSession = useMemo(() => {
    return (
      sessions.find((s) => s.id === activeSessionId) ||
      sessions[0] ||
      createEmptySession()
    );
  }, [sessions, activeSessionId]);

  const activeModeDef = useMemo(() => {
    return (
      MODE_DEFINITIONS.find((m) => m.id === activeMode) || MODE_DEFINITIONS[0]
    );
  }, [activeMode]);

  useEffect(() => {
    try {
      const nonEmpty = sessions.filter((s) => s.messages.length > 0);
      localStorage.setItem(STORAGE_SESSIONS_KEY, JSON.stringify(nonEmpty.slice(0, 25)));
    } catch {
      // Ignore quota errors
    }
  }, [sessions]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_VIBE_KEY, languageVibe);
    } catch {
      // Ignore storage errors
    }
  }, [languageVibe]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [activeSession.messages.length, isStreaming]);

  useEffect(() => {
    if (!textareaRef.current) return;
    textareaRef.current.style.height = "auto";
    textareaRef.current.style.height = `${Math.min(
      textareaRef.current.scrollHeight,
      160
    )}px`;
  }, [input]);

  const handleNewChat = () => {
    if (isStreaming) {
      abortRef.current?.abort();
    }
    const existingEmpty = sessions.find((s) => s.messages.length === 0);
    if (existingEmpty) {
      setActiveSessionId(existingEmpty.id);
      setInput("");
      return;
    }
    const fresh = createEmptySession();
    setSessions((prev) => [fresh, ...prev]);
    setActiveSessionId(fresh.id);
    setInput("");
  };

  const handleDeleteSession = (id: string) => {
    setSessions((prev) => {
      const filtered = prev.filter((s) => s.id !== id);
      if (filtered.length === 0) {
        const fresh = createEmptySession();
        setActiveSessionId(fresh.id);
        return [fresh];
      }
      if (id === activeSessionId) {
        setActiveSessionId(filtered[0].id);
      }
      return filtered;
    });
  };

  const handleCopyMessage = async (id: string, text: string) => {
    await navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1800);
  };

  const handleStopStreaming = () => {
    abortRef.current?.abort();
    setIsStreaming(false);
  };

  const sendMessage = async (
    overrideText?: string,
    overrideMode?: QuickMode,
    priorMessagesOverride?: ChatMessage[]
  ) => {
    const textToSend = (overrideText ?? input).trim();
    const modeToUse = overrideMode ?? activeMode;
    if (!textToSend || isStreaming) return;

    const detected = detectNameFromText(textToSend);
    const activeName = detected || userName;
    if (detected) {
      setUserName(detected);
      try {
        localStorage.setItem(STORAGE_USER_NAME_KEY, detected);
      } catch {
        // Ignore storage errors
      }
    }

    const userMsg: ChatMessage = {
      id: `msg-${Date.now()}-u`,
      role: "user",
      content: textToSend,
      mode: modeToUse,
      createdAt: Date.now(),
    };

    const assistantMsgId = `msg-${Date.now() + 1}-a`;
    const placeholderAssistant: ChatMessage = {
      id: assistantMsgId,
      role: "assistant",
      content: "",
      mode: modeToUse,
      createdAt: Date.now(),
    };

    const targetSessionId = activeSession.id;
    const priorMessages = priorMessagesOverride ?? activeSession.messages;

    const nextTitle =
      priorMessages.length === 0
        ? textToSend.slice(0, 42) + (textToSend.length > 42 ? "..." : "")
        : activeSession.title;

    setSessions((prev) =>
      prev.map((s) =>
        s.id === targetSessionId
          ? {
              ...s,
              title: nextTitle,
              updatedAt: Date.now(),
              messages: [...priorMessages, userMsg, placeholderAssistant],
            }
          : s
      )
    );

    if (!overrideText) setInput("");
    setIsStreaming(true);

    const controller = new AbortController();
    abortRef.current = controller;

    const updateAssistantMessage = (patch: Partial<ChatMessage>) => {
      setSessions((prev) =>
        prev.map((s) =>
          s.id === targetSessionId
            ? {
                ...s,
                updatedAt: Date.now(),
                messages: s.messages.map((m) =>
                  m.id === assistantMsgId ? { ...m, ...patch } : m
                ),
              }
            : s
        )
      );
    };

    const runChatStream = async (): Promise<void> => {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify({
          mode: modeToUse,
          languageVibe,
          userName: activeName || undefined,
          messages: [...priorMessages, userMsg].map((m) => ({
            role: m.role,
            content: m.content,
          })),
        }),
      });

      if (!response.ok) {
        const errPayload = await response.json().catch(() => ({}));
        throw new Error(
          errPayload.error || `Server error (${response.status})`
        );
      }

      if (!response.body) {
        throw new Error("No response stream received from server.");
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      let accumulated = "";

      const processChunkBlock = (chunk: string) => {
        const dataLines = chunk
          .split("\n")
          .filter((line) => line.startsWith("data: "));
        for (const dataLine of dataLines) {
          const jsonStr = dataLine.slice(6).trim();
          if (!jsonStr) continue;

          const event = JSON.parse(jsonStr) as {
            type: "delta" | "status" | "reset" | "done" | "error";
            text?: string;
            error?: string;
          };

          if (event.type === "reset") {
            accumulated = "";
            updateAssistantMessage({
              content: "",
              statusText: "Give me a sec... trying again ✨",
            });
          } else if (event.type === "status" && event.text && !accumulated) {
            updateAssistantMessage({ statusText: event.text });
          } else if (event.type === "delta" && event.text) {
            accumulated += event.text;
            updateAssistantMessage({
              content: accumulated,
              statusText: undefined,
            });
          } else if (event.type === "error") {
            throw new Error(event.error || "Failed to generate response.");
          }
        }
      };

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n\n");
        buffer = lines.pop() || "";

        for (const chunk of lines) {
          processChunkBlock(chunk);
        }
      }

      if (buffer.trim()) {
        processChunkBlock(buffer);
      }

      if (!accumulated.trim()) {
        throw new Error("Give me a sec — let me try that again!");
      }
    };

    try {
      let lastErr: unknown = null;
      for (let clientAttempt = 0; clientAttempt < 2; clientAttempt++) {
        try {
          await runChatStream();
          lastErr = null;
          break;
        } catch (err: unknown) {
          lastErr = err;
          if ((err as { name?: string })?.name === "AbortError") {
            throw err;
          }
          const msg = err instanceof Error ? err.message : "";
          const isBusy =
            /give me a sec|busy|503|429|timeout|failed to fetch|network/i.test(
              msg
            );
          if (!isBusy || clientAttempt === 1) {
            throw err;
          }
          updateAssistantMessage({
            statusText: "Give me a sec, trying again... ✨",
          });
          await new Promise((resolve) => setTimeout(resolve, 1300));
          if (controller.signal.aborted) {
            throw err;
          }
        }
      }
      if (lastErr) throw lastErr;
    } catch (err: unknown) {
      if ((err as { name?: string })?.name === "AbortError") {
        setSessions((prev) =>
          prev.map((s) =>
            s.id === targetSessionId
              ? {
                  ...s,
                  messages: s.messages.map((m) =>
                    m.id === assistantMsgId && !m.content.trim()
                      ? { ...m, content: "Stopped.", statusText: undefined }
                      : m
                  ),
                }
              : s
          )
        );
      } else {
        const errMessage =
          err instanceof Error
            ? err.message
            : "Give me a sec — something glitched. Please tap Try Again!";
        updateAssistantMessage({
          content: errMessage,
          error: true,
          statusText: undefined,
        });
      }
    } finally {
      setIsStreaming(false);
      abortRef.current = null;
    }
  };

  const handleRetryLast = () => {
    const msgs = activeSession.messages;
    const lastUserIndex = [...msgs]
      .map((m, idx) => ({ m, idx }))
      .reverse()
      .find((item) => item.m.role === "user")?.idx;
    if (lastUserIndex === undefined || isStreaming) return;

    const lastUser = msgs[lastUserIndex];
    const trimmedPrior = msgs.slice(0, lastUserIndex);
    sendMessage(lastUser.content, lastUser.mode, trimmedPrior);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  return (
    <div className="flex h-dvh w-full overflow-hidden bg-[#0B0F17] text-slate-100">
      <ChatSidebar
        sessions={sessions}
        activeSessionId={activeSession.id}
        activeMode={activeMode}
        languageVibe={languageVibe}
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        onSelectSession={(id) => setActiveSessionId(id)}
        onNewChat={handleNewChat}
        onDeleteSession={handleDeleteSession}
        onSelectMode={(mode) => {
          setActiveMode(mode);
          setTimeout(() => textareaRef.current?.focus(), 30);
        }}
        onSelectLanguageVibe={setLanguageVibe}
        onOpenLockScreen={() => setLockScreenOpen(true)}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Clean Minimal Top Bar with only Hamburger Menu (3 lines) at Top-Left */}
        <header className="flex h-14 shrink-0 items-center justify-start gap-3 border-b border-white/8 bg-[#0B0F17] px-4 sm:px-6">
          <button
            type="button"
            onClick={() => setSidebarOpen((v) => !v)}
            aria-label="Open Mbuddy menu"
            className="flex h-10 w-10 items-center justify-center rounded-xl text-slate-300 transition-colors hover:bg-white/8 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
          >
            <Menu className="h-5 w-5" />
          </button>
          <div className="flex items-center gap-2.5 whitespace-nowrap shrink-0">
            <MbuddyMark size={26} />
            <span className="font-display text-lg font-bold tracking-tight text-white">
              Mbuddy AI
            </span>
          </div>
        </header>

        {/* Main Scrollable Chat Viewport */}
        <main className="flex-1 overflow-y-auto px-4 sm:px-6">
          <div className="mx-auto flex min-h-full w-full max-w-3xl flex-col py-6 sm:py-8">
            {activeSession.messages.length === 0 ? (
              <section className="mx-auto my-auto flex w-full max-w-xl flex-col items-center text-center">
                <MbuddyMark size={58} />
                <h1 className="mt-5 font-display text-3xl sm:text-4xl font-bold tracking-tight text-white text-balance">
                  Hello, I&apos;m Mbuddy AI
                </h1>
              </section>
            ) : (
              <div className="space-y-6">
                {activeSession.messages.map((msg, index) => {
                  const isUser = msg.role === "user";
                  const isLastMessage =
                    index === activeSession.messages.length - 1;
                  const modeLabel =
                    MODE_DEFINITIONS.find((m) => m.id === msg.mode)?.label ||
                    "AI Mode";

                  if (isUser) {
                    return (
                      <div
                        key={msg.id}
                        className="flex flex-col items-end"
                      >
                        <div className="max-w-[85%] sm:max-w-[75%] rounded-2xl rounded-br-sm bg-[#2563EB] px-4 py-3 text-[15px] leading-relaxed text-white shadow-sm shadow-blue-950/40">
                          <p className="whitespace-pre-wrap">{msg.content}</p>
                        </div>
                        <div className="mt-1.5 flex items-center gap-1.5 text-[11px] text-slate-500 tabular-nums">
                          <span>{modeLabel}</span>
                          <span aria-hidden="true">·</span>
                          <span>{formatClockTime(msg.createdAt)}</span>
                        </div>
                      </div>
                    );
                  }

                  return (
                    <div
                      key={msg.id}
                      className="flex items-start gap-3 sm:gap-3.5"
                    >
                      <div className="mt-1 hidden sm:block">
                        <MbuddyMark size={28} />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div
                          className={`rounded-2xl rounded-bl-sm border px-4 py-3.5 sm:px-5 sm:py-4 ${
                            msg.error
                              ? "border-red-500/30 bg-red-950/20 text-red-200"
                              : "border-white/8 bg-[#141B29] text-slate-100"
                          }`}
                        >
                          {msg.error ? (
                            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                              <p className="text-sm leading-relaxed">
                                {msg.content}
                              </p>
                              <button
                                type="button"
                                onClick={handleRetryLast}
                                className="inline-flex min-h-[36px] items-center gap-1.5 self-start rounded-lg bg-white/10 px-3 py-1.5 text-xs font-medium text-white transition-colors hover:bg-white/20 whitespace-nowrap shrink-0"
                              >
                                <RotateCcw className="h-3.5 w-3.5" />
                                <span>Try Again</span>
                              </button>
                            </div>
                          ) : (
                            <RichMessageContent
                              content={msg.content}
                              messageId={msg.id}
                              isStreaming={isStreaming && isLastMessage}
                              statusText={msg.statusText}
                            />
                          )}
                        </div>

                        <div className="mt-1.5 flex items-center justify-between gap-4 px-1">
                          <div className="flex items-center gap-1.5 text-[11px] text-slate-500 tabular-nums">
                            <span>Mbuddy</span>
                            <span aria-hidden="true">·</span>
                            <span>{modeLabel}</span>
                            <span aria-hidden="true">·</span>
                            <span>{formatClockTime(msg.createdAt)}</span>
                          </div>

                          {msg.content && !msg.error && (
                            <button
                              type="button"
                              onClick={() =>
                                handleCopyMessage(msg.id, msg.content)
                              }
                              className="inline-flex items-center gap-1 text-[11px] text-slate-500 transition-colors hover:text-slate-300"
                            >
                              {copiedId === msg.id ? (
                                <>
                                  <Check className="h-3 w-3 text-blue-400" />
                                  <span>Copied</span>
                                </>
                              ) : (
                                <>
                                  <Copy className="h-3 w-3" />
                                  <span>Copy</span>
                                </>
                              )}
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
                <div ref={messagesEndRef} />
              </div>
            )}
          </div>
        </main>

        {/* Clean Bottom Chat Box */}
        <footer className="shrink-0 border-t border-white/8 bg-[#0B0F17] px-4 py-3 sm:px-6 sm:py-4">
          <div className="mx-auto w-full max-w-3xl">
            <div className="flex items-end gap-2 rounded-2xl border border-white/10 bg-[#141B29] p-2 transition-colors focus-within:border-blue-500/60">
              <textarea
                ref={textareaRef}
                rows={1}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder={
                  activeMode === "chat"
                    ? "Ask Mbuddy AI anything..."
                    : activeModeDef.placeholder
                }
                aria-label="Message Mbuddy"
                className="max-h-[160px] min-h-[44px] flex-1 resize-none bg-transparent px-3 py-2.5 text-[15px] leading-relaxed text-white placeholder:text-slate-500 focus:outline-none"
              />

              {isStreaming ? (
                <button
                  type="button"
                  onClick={handleStopStreaming}
                  aria-label="Stop generating"
                  className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white/12 text-white transition-colors hover:bg-white/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400"
                >
                  <Square className="h-4 w-4 fill-current" />
                </button>
              ) : (
                <button
                  type="button"
                  disabled={!input.trim()}
                  onClick={() => sendMessage()}
                  aria-label="Send message"
                  className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#2563EB] text-white transition-colors hover:bg-[#1D4ED8] disabled:bg-white/8 disabled:text-slate-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400"
                >
                  <ArrowUp className="h-5 w-5" />
                </button>
              )}
            </div>
          </div>
        </footer>
      </div>

      <LockScreenMode
        isOpen={lockScreenOpen}
        languageVibe={languageVibe}
        onExit={() => setLockScreenOpen(false)}
      />
    </div>
  );
}
