import React from "react";
import {
  BookOpen,
  Check,
  Code2,
  FileText,
  Gamepad2,
  GraduationCap,
  Image as ImageIcon,
  Languages,
  Lock,
  MessageCircle,
  MessageSquare,
  Music,
  PiggyBank,
  Plus,
  QrCode,
  Trash2,
  Video,
  X,
} from "lucide-react";
import {
  ChatSession,
  LANGUAGE_VIBES,
  LanguageVibe,
  MODE_DEFINITIONS,
  QuickMode,
} from "../types/mbuddy";

interface ChatSidebarProps {
  sessions: ChatSession[];
  activeSessionId: string;
  activeMode: QuickMode;
  languageVibe: LanguageVibe;
  isOpen: boolean;
  onClose: () => void;
  onSelectSession: (id: string) => void;
  onNewChat: () => void;
  onDeleteSession: (id: string) => void;
  onSelectMode: (mode: QuickMode) => void;
  onSelectLanguageVibe: (vibe: LanguageVibe) => void;
  onOpenLockScreen: () => void;
}

const MODE_ICONS: Record<
  QuickMode,
  React.ComponentType<{ className?: string }>
> = {
  chat: MessageCircle,
  picture: ImageIcon,
  qrcode: QrCode,
  saving: PiggyBank,
  song: Music,
  letter: FileText,
  code: Code2,
  video: Video,
  gaming: Gamepad2,
  study: GraduationCap,
  bible: BookOpen,
  languages: Languages,
};

function formatRelativeTime(timestamp: number): string {
  const diffMs = Date.now() - timestamp;
  const mins = Math.floor(diffMs / 60000);
  if (mins < 1) return "Just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  return `${days}d ago`;
}

export const ChatSidebar: React.FC<ChatSidebarProps> = ({
  sessions,
  activeSessionId,
  activeMode,
  languageVibe,
  isOpen,
  onClose,
  onSelectSession,
  onNewChat,
  onDeleteSession,
  onSelectMode,
  onSelectLanguageVibe,
  onOpenLockScreen,
}) => {
  const nonEmptySessions = sessions.filter((s) => s.messages.length > 0);

  return (
    <>
      {isOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/60 backdrop-blur-xs"
          onClick={onClose}
          aria-hidden="true"
        />
      )}

      <aside
        aria-label="Mbuddy menu"
        className={`fixed inset-y-0 left-0 z-50 flex w-[288px] flex-col border-r border-white/8 bg-[#0D121C] transition-transform duration-200 ease-out ${
          isOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex h-14 shrink-0 items-center justify-between border-b border-white/8 px-4">
          <span className="font-display text-sm font-semibold text-slate-200">
            Mbuddy Menu
          </span>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close menu"
            className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-white/10 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex shrink-0 gap-2 p-3">
          <button
            type="button"
            onClick={() => {
              onNewChat();
              onSelectMode("chat");
              onClose();
            }}
            className="flex min-h-[40px] flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#2563EB] px-3 py-2 text-xs font-medium text-white transition-colors hover:bg-[#1D4ED8] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400 whitespace-nowrap"
          >
            <Plus className="h-4 w-4" />
            <span>New Chat</span>
          </button>
          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenLockScreen();
            }}
            className="flex min-h-[40px] flex-1 items-center justify-center gap-1.5 rounded-xl border border-white/10 bg-[#141B29] px-3 py-2 text-xs font-medium text-slate-200 transition-colors hover:border-blue-500/40 hover:text-white whitespace-nowrap"
          >
            <Lock className="h-3.5 w-3.5 text-blue-400" />
            <span>Lock Screen</span>
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-3 pb-5">
          {/* All Features */}
          <div className="mb-4">
            <p className="px-2 py-1.5 text-[11px] font-medium uppercase tracking-wider text-slate-500">
              Features
            </p>
            <div className="space-y-0.5">
              {MODE_DEFINITIONS.map((m) => {
                const Icon = MODE_ICONS[m.id];
                const isSelected = activeMode === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => {
                      onSelectMode(m.id);
                      onClose();
                    }}
                    className={`flex w-full items-center justify-between gap-2.5 rounded-xl px-2.5 py-2 text-left text-xs sm:text-[13px] font-medium transition-colors ${
                      isSelected
                        ? "bg-[#2563EB]/20 text-blue-300"
                        : "text-slate-300 hover:bg-white/6 hover:text-white"
                    }`}
                  >
                    <span className="flex items-center gap-2.5 min-w-0">
                      <Icon
                        className={`h-4 w-4 shrink-0 ${
                          isSelected ? "text-blue-400" : "text-slate-400"
                        }`}
                      />
                      <span className="truncate">{m.label}</span>
                    </span>
                    {isSelected && (
                      <Check className="h-3.5 w-3.5 shrink-0 text-blue-400" />
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Language Selector */}
          <div className="mb-4 border-t border-white/8 pt-3">
            <p className="px-2 pb-2 text-[11px] font-medium uppercase tracking-wider text-slate-500">
              Language
            </p>
            <div className="grid grid-cols-2 gap-1.5 px-1">
              {LANGUAGE_VIBES.map((vibe) => (
                <button
                  key={vibe.id}
                  type="button"
                  onClick={() => onSelectLanguageVibe(vibe.id)}
                  className={`rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors ${
                    languageVibe === vibe.id
                      ? "bg-[#2563EB] text-white"
                      : "bg-white/5 text-slate-300 hover:bg-white/10"
                  }`}
                >
                  {vibe.label}
                </button>
              ))}
            </div>
          </div>

          {/* Recent Chats */}
          <div className="border-t border-white/8 pt-3">
            <p className="px-2 pb-2 text-[11px] font-medium uppercase tracking-wider text-slate-500">
              Recent Chats
            </p>
            {nonEmptySessions.length === 0 ? (
              <div className="px-2 py-4 text-center text-xs leading-relaxed text-slate-500">
                Your conversations with Mbuddy will appear here.
              </div>
            ) : (
              <div className="space-y-1">
                {nonEmptySessions.map((session) => {
                  const isActive = session.id === activeSessionId;
                  return (
                    <div
                      key={session.id}
                      className={`group flex items-center justify-between gap-2 rounded-xl px-2.5 py-2 transition-colors ${
                        isActive
                          ? "bg-white/10 text-white"
                          : "text-slate-300 hover:bg-white/5 hover:text-white"
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => {
                          onSelectSession(session.id);
                          onClose();
                        }}
                        className="flex min-w-0 flex-1 items-start gap-2.5 text-left"
                      >
                        <MessageSquare className="mt-0.5 h-4 w-4 shrink-0 text-blue-400" />
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-xs sm:text-sm font-medium">
                            {session.title}
                          </p>
                          <p className="mt-0.5 text-[11px] text-slate-500 tabular-nums">
                            {session.messages.length} msgs ·{" "}
                            {formatRelativeTime(session.updatedAt)}
                          </p>
                        </div>
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteSession(session.id)}
                        aria-label={`Delete ${session.title}`}
                        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-slate-500 opacity-0 transition-opacity hover:bg-white/10 hover:text-red-400 group-hover:opacity-100 focus-visible:opacity-100"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </aside>
    </>
  );
};
