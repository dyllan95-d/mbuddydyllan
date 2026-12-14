import React, { useEffect, useState } from "react";
import QRCode from "qrcode";
import {
  BookOpen,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Download,
  Film,
  FileText,
  Gamepad2,
  GraduationCap,
  Languages,
  Music,
  PiggyBank,
  Play,
  QrCode,
  Square,
  Volume2,
} from "lucide-react";
import { backingBeatPlayer, SongMood } from "../utils/audioSynth";

interface RichMessageContentProps {
  content: string;
  messageId: string;
  isStreaming?: boolean;
  statusText?: string;
}

interface ParsedBlock {
  type:
    | "markdown"
    | "code"
    | "svg"
    | "qr-card"
    | "saving-card"
    | "song-meta"
    | "letter"
    | "storyboard"
    | "gaming-card"
    | "study-card"
    | "bible-card"
    | "language-card";
  lang?: string;
  content: string;
  complete: boolean;
}

interface QrCardData {
  value?: string;
  label?: string;
  note?: string;
}

interface SavingCardData {
  goal?: string;
  targetKsh?: number;
  deadline?: string;
  dailyKsh?: number;
  weeklyKsh?: number;
  tips?: string[];
}

interface SongMeta {
  title?: string;
  genre?: string;
  bpm?: number;
  key?: string;
  mood?: SongMood;
}

interface StoryboardScene {
  scene: number;
  duration: string;
  title: string;
  visual: string;
  camera: string;
  voiceover: string;
  caption: string;
}

interface StoryboardData {
  title?: string;
  format?: string;
  totalDuration?: string;
  scenes?: StoryboardScene[];
}

interface GamingCardData {
  game?: string;
  topic?: string;
  quickSpecs?: { label: string; value: string }[];
}

interface StudyCardData {
  subject?: string;
  level?: string;
  keyRule?: string;
}

interface BibleCardData {
  reference?: string;
  verse?: string;
  verseSwahili?: string;
  prayerTitle?: string;
  prayer?: string;
}

interface LanguageCardData {
  sourceLanguage?: string;
  targetLanguage?: string;
  phrase?: string;
  translation?: string;
  pronunciation?: string;
  notes?: string;
}

function sanitizeSvg(rawSvg: string): string {
  let cleaned = rawSvg
    .replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, "")
    .replace(/<foreignObject[\s\S]*?>[\s\S]*?<\/foreignObject>/gi, "")
    .replace(/\son\w+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, "")
    .replace(/javascript:/gi, "")
    .replace(/stdDeviation\s*=\s*"(\d+(?:\.\d+)?)"/gi, (_m, val) => {
      const n = Number(val);
      return `stdDeviation="${Number.isFinite(n) && n > 3.5 ? 2.5 : n}"`;
    });

  if (cleaned.includes("<svg") && !/shape-rendering=/i.test(cleaned)) {
    cleaned = cleaned.replace(
      /<svg\b/i,
      '<svg shape-rendering="geometricPrecision"'
    );
  }
  return cleaned;
}

function parseContentBlocks(raw: string): ParsedBlock[] {
  const blocks: ParsedBlock[] = [];
  const fenceRegex = /```([a-zA-Z0-9_-]*)\n([\s\S]*?)(?:```|$)/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = fenceRegex.exec(raw)) !== null) {
    if (match.index > lastIndex) {
      const textBefore = raw.slice(lastIndex, match.index);
      if (textBefore.trim()) {
        blocks.push({ type: "markdown", content: textBefore, complete: true });
      }
    }

    const lang = (match[1] || "").toLowerCase();
    const inner = match[2];
    const isComplete = match[0].endsWith("```");

    if (lang === "svg") {
      blocks.push({ type: "svg", lang, content: inner, complete: isComplete });
    } else if (lang === "qr-card") {
      blocks.push({
        type: "qr-card",
        lang,
        content: inner,
        complete: isComplete,
      });
    } else if (lang === "saving-card") {
      blocks.push({
        type: "saving-card",
        lang,
        content: inner,
        complete: isComplete,
      });
    } else if (lang === "song-meta") {
      blocks.push({
        type: "song-meta",
        lang,
        content: inner,
        complete: isComplete,
      });
    } else if (lang === "letter") {
      blocks.push({
        type: "letter",
        lang,
        content: inner,
        complete: isComplete,
      });
    } else if (lang === "storyboard") {
      blocks.push({
        type: "storyboard",
        lang,
        content: inner,
        complete: isComplete,
      });
    } else if (lang === "gaming-card") {
      blocks.push({
        type: "gaming-card",
        lang,
        content: inner,
        complete: isComplete,
      });
    } else if (lang === "study-card") {
      blocks.push({
        type: "study-card",
        lang,
        content: inner,
        complete: isComplete,
      });
    } else if (lang === "bible-card") {
      blocks.push({
        type: "bible-card",
        lang,
        content: inner,
        complete: isComplete,
      });
    } else if (lang === "language-card") {
      blocks.push({
        type: "language-card",
        lang,
        content: inner,
        complete: isComplete,
      });
    } else {
      blocks.push({
        type: "code",
        lang: lang || "text",
        content: inner,
        complete: isComplete,
      });
    }

    lastIndex = fenceRegex.lastIndex;
  }

  if (lastIndex < raw.length) {
    const remaining = raw.slice(lastIndex);
    if (remaining.trim()) {
      blocks.push({ type: "markdown", content: remaining, complete: true });
    }
  }

  return blocks;
}

function renderInlineMarkdown(text: string): React.ReactNode[] {
  const tokens: React.ReactNode[] = [];
  const pattern = /(`[^`]+`|\*\*[^*]+\*\*|\*[^*]+\*)/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let keyIdx = 0;

  while ((match = pattern.exec(text)) !== null) {
    if (match.index > lastIndex) {
      tokens.push(text.slice(lastIndex, match.index));
    }
    const token = match[0];
    if (token.startsWith("`") && token.endsWith("`")) {
      tokens.push(
        <code
          key={`c-${keyIdx++}`}
          className="rounded bg-white/10 px-1.5 py-0.5 font-mono text-[13px] text-blue-200"
        >
          {token.slice(1, -1)}
        </code>
      );
    } else if (token.startsWith("**") && token.endsWith("**")) {
      tokens.push(
        <strong key={`b-${keyIdx++}`} className="font-semibold text-white">
          {token.slice(2, -2)}
        </strong>
      );
    } else if (token.startsWith("*") && token.endsWith("*")) {
      tokens.push(
        <em key={`i-${keyIdx++}`} className="italic text-slate-200">
          {token.slice(1, -1)}
        </em>
      );
    }
    lastIndex = pattern.lastIndex;
  }

  if (lastIndex < text.length) {
    tokens.push(text.slice(lastIndex));
  }

  return tokens;
}

function MarkdownProse({ text }: { text: string }) {
  const lines = text.trim().split("\n");
  const elements: React.ReactNode[] = [];
  let listItems: { ordered: boolean; text: string }[] = [];
  let listType: "ul" | "ol" | null = null;

  const flushList = (keyPrefix: string) => {
    if (listItems.length === 0) return;
    if (listType === "ol") {
      elements.push(
        <ol
          key={`${keyPrefix}-ol`}
          className="my-2.5 ml-5 list-decimal space-y-1.5 text-[15px] leading-relaxed text-slate-200"
        >
          {listItems.map((item, idx) => (
            <li key={idx}>{renderInlineMarkdown(item.text)}</li>
          ))}
        </ol>
      );
    } else {
      elements.push(
        <ul
          key={`${keyPrefix}-ul`}
          className="my-2.5 ml-5 list-disc space-y-1.5 text-[15px] leading-relaxed text-slate-200"
        >
          {listItems.map((item, idx) => (
            <li key={idx}>{renderInlineMarkdown(item.text)}</li>
          ))}
        </ul>
      );
    }
    listItems = [];
    listType = null;
  };

  lines.forEach((rawLine, index) => {
    const line = rawLine.trimEnd();
    const trimmed = line.trim();

    if (!trimmed) {
      flushList(`line-${index}`);
      return;
    }

    const headingMatch = trimmed.match(/^(#{1,3})\s+(.*)$/);
    if (headingMatch) {
      flushList(`line-${index}`);
      const level = headingMatch[1].length;
      const content = headingMatch[2];
      if (level === 1) {
        elements.push(
          <h3
            key={`h-${index}`}
            className="mt-4 mb-2 font-display text-lg font-semibold text-white"
          >
            {renderInlineMarkdown(content)}
          </h3>
        );
      } else {
        elements.push(
          <h4
            key={`h-${index}`}
            className="mt-3.5 mb-1.5 font-display text-base font-semibold text-blue-200"
          >
            {renderInlineMarkdown(content)}
          </h4>
        );
      }
      return;
    }

    const ulMatch = trimmed.match(/^[-*•]\s+(.*)$/);
    if (ulMatch) {
      if (listType === "ol") flushList(`line-${index}`);
      listType = "ul";
      listItems.push({ ordered: false, text: ulMatch[1] });
      return;
    }

    const olMatch = trimmed.match(/^\d+\.\s+(.*)$/);
    if (olMatch) {
      if (listType === "ul") flushList(`line-${index}`);
      listType = "ol";
      listItems.push({ ordered: true, text: olMatch[1] });
      return;
    }

    flushList(`line-${index}`);
    elements.push(
      <p
        key={`p-${index}`}
        className="my-2 text-[15px] leading-[1.65] tracking-[0.005em] text-slate-100 first:mt-0 last:mb-0"
      >
        {renderInlineMarkdown(trimmed)}
      </p>
    );
  });

  flushList("end");
  return <div>{elements}</div>;
}

function CodeBlockCard({ lang, code }: { lang: string; code: string }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    await navigator.clipboard.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="my-3 overflow-hidden rounded-xl border border-white/10 bg-[#0A0E17]">
      <div className="flex items-center justify-between border-b border-white/8 bg-[#0F1522] px-4 py-2.5">
        <span className="font-mono text-xs text-slate-400">{lang}</span>
        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex min-h-[32px] items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium text-slate-300 transition-colors hover:bg-white/10 hover:text-white whitespace-nowrap shrink-0"
        >
          {copied ? (
            <>
              <Check className="h-3.5 w-3.5 text-blue-400" />
              <span>Copied</span>
            </>
          ) : (
            <>
              <Copy className="h-3.5 w-3.5" />
              <span>Copy code</span>
            </>
          )}
        </button>
      </div>
      <pre className="overflow-x-auto p-4 font-mono text-[13px] leading-relaxed text-slate-200">
        <code>{code.trimEnd()}</code>
      </pre>
    </div>
  );
}

function SvgPictureCard({
  svgCode,
  complete,
}: {
  svgCode: string;
  complete: boolean;
}) {
  const [downloaded, setDownloaded] = useState<"svg" | "png" | null>(null);

  if (!complete) {
    return (
      <div className="my-3 flex h-56 items-center justify-center rounded-xl border border-white/10 bg-[#0E1421] text-sm text-slate-400">
        Drawing your picture...
      </div>
    );
  }

  const cleanSvg = sanitizeSvg(svgCode.trim());
  const hasValidSvg = cleanSvg.includes("<svg");

  if (!hasValidSvg) {
    return <CodeBlockCard lang="svg" code={svgCode} />;
  }

  const downloadSvg = () => {
    const blob = new Blob([cleanSvg], { type: "image/svg+xml;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `mbuddy-picture-${Date.now()}.svg`;
    a.click();
    URL.revokeObjectURL(url);
    setDownloaded("svg");
    setTimeout(() => setDownloaded(null), 1800);
  };

  const downloadPng = () => {
    const svgBlob = new Blob([cleanSvg], {
      type: "image/svg+xml;charset=utf-8",
    });
    const url = URL.createObjectURL(svgBlob);
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement("canvas");
      canvas.width = 1600;
      canvas.height = 1000;
      const ctx = canvas.getContext("2d");
      if (ctx) {
        ctx.fillStyle = "#0B0F17";
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        const pngUrl = canvas.toDataURL("image/png");
        const a = document.createElement("a");
        a.href = pngUrl;
        a.download = `mbuddy-picture-${Date.now()}.png`;
        a.click();
      }
      URL.revokeObjectURL(url);
      setDownloaded("png");
      setTimeout(() => setDownloaded(null), 1800);
    };
    img.src = url;
  };

  return (
    <div className="my-3 overflow-hidden rounded-xl border border-white/10 bg-[#0A0E17]">
      <div
        className="w-full overflow-hidden bg-[#0E1421] [&_svg]:block [&_svg]:h-auto [&_svg]:w-full"
        dangerouslySetInnerHTML={{ __html: cleanSvg }}
      />
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/8 bg-[#0F1522] px-4 py-2.5">
        <span className="text-xs font-medium text-slate-300">
          Made in Mbuddy Cartoon Style
        </span>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={downloadSvg}
            className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-white/10 bg-white/5 px-3 py-1.5 text-xs font-medium text-slate-200 transition-colors hover:bg-white/10 whitespace-nowrap shrink-0"
          >
            <Download className="h-3.5 w-3.5" />
            <span>{downloaded === "svg" ? "Saved SVG" : "Save SVG"}</span>
          </button>
          <button
            type="button"
            onClick={downloadPng}
            className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg bg-[#2563EB] px-3 py-1.5 text-xs font-medium text-white transition-colors hover:bg-[#1D4ED8] whitespace-nowrap shrink-0"
          >
            <Download className="h-3.5 w-3.5" />
            <span>{downloaded === "png" ? "Saved PNG" : "Save PNG"}</span>
          </button>
        </div>
      </div>
    </div>
  );
}

function SongMetaCard({
  metaJson,
  complete,
  messageId,
  fullText,
}: {
  metaJson: string;
  complete: boolean;
  messageId: string;
  fullText: string;
}) {
  const [isPlaying, setIsPlaying] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    return () => {
      if (backingBeatPlayer.getActiveId() === messageId) {
        backingBeatPlayer.stop();
      }
    };
  }, [messageId]);

  if (!complete) {
    return (
      <div className="my-3 rounded-xl border border-white/10 bg-[#0E1421] px-4 py-3 text-sm text-slate-400">
        Setting up the beat & studio track...
      </div>
    );
  }

  let parsed: SongMeta = {};
  try {
    parsed = JSON.parse(metaJson.trim()) as SongMeta;
  } catch {
    return null;
  }

  const bpm = parsed.bpm ?? 104;
  const mood: SongMood = parsed.mood ?? "upbeat";

  const toggleBeat = () => {
    if (isPlaying) {
      backingBeatPlayer.stop();
      setIsPlaying(false);
    } else {
      backingBeatPlayer.start(messageId, bpm, mood, () => {
        setIsPlaying(false);
      });
      setIsPlaying(true);
    }
  };

  const copyLyrics = async () => {
    const cleaned = fullText.replace(/```song-meta[\s\S]*?```/g, "").trim();
    await navigator.clipboard.writeText(cleaned);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="my-3 flex flex-wrap items-center justify-between gap-4 rounded-xl border border-white/10 bg-[#0E1421] px-4 py-3.5">
      <div className="flex items-center gap-3 min-w-0">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-blue-600/20 text-blue-400">
          <Music className="h-5 w-5" />
        </div>
        <div className="min-w-0">
          <p className="truncate font-display text-sm font-semibold text-white">
            {parsed.title || "Untitled Track"}
          </p>
          <p className="mt-0.5 text-xs text-slate-400 tabular-nums">
            {parsed.genre || "Kenyan Groove"} · {bpm} BPM ·{" "}
            {parsed.key || "C minor"}
          </p>
        </div>
      </div>

      <div className="flex items-center gap-2 shrink-0">
        <button
          type="button"
          onClick={toggleBeat}
          className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
            isPlaying
              ? "bg-white/15 text-white hover:bg-white/20"
              : "bg-[#2563EB] text-white hover:bg-[#1D4ED8]"
          }`}
        >
          {isPlaying ? (
            <>
              <Square className="h-3.5 w-3.5 fill-current" />
              <span>Stop Beat</span>
            </>
          ) : (
            <>
              <Play className="h-3.5 w-3.5 fill-current" />
              <span>Play Beat</span>
            </>
          )}
        </button>

        <button
          type="button"
          onClick={copyLyrics}
          className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-white/10 bg-white/5 px-3 py-1.5 text-xs font-medium text-slate-200 transition-colors hover:bg-white/10 whitespace-nowrap shrink-0"
        >
          {copied ? (
            <>
              <Check className="h-3.5 w-3.5 text-blue-400" />
              <span>Copied</span>
            </>
          ) : (
            <>
              <Copy className="h-3.5 w-3.5" />
              <span>Copy Lyrics</span>
            </>
          )}
        </button>
      </div>
    </div>
  );
}

function LetterCard({
  letterText,
  complete,
}: {
  letterText: string;
  complete: boolean;
}) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    await navigator.clipboard.writeText(letterText.trim());
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const handleDownload = () => {
    const blob = new Blob([letterText.trim()], {
      type: "text/plain;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `mbuddy-letter-${Date.now()}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="my-3 overflow-hidden rounded-xl border border-white/10 bg-[#0D1320]">
      <div className="flex items-center justify-between border-b border-white/8 bg-[#111827] px-4 py-2.5">
        <div className="flex items-center gap-2 text-xs font-medium text-slate-300">
          <FileText className="h-3.5 w-3.5 text-blue-400" />
          <span>Letter Draft</span>
        </div>
        {complete && (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex min-h-[32px] items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium text-slate-300 transition-colors hover:bg-white/10 hover:text-white whitespace-nowrap shrink-0"
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5 text-blue-400" />
                  <span>Copied</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" />
                  <span>Copy Letter</span>
                </>
              )}
            </button>
            <button
              type="button"
              onClick={handleDownload}
              className="inline-flex min-h-[32px] items-center gap-1.5 rounded-md bg-[#2563EB] px-2.5 py-1 text-xs font-medium text-white transition-colors hover:bg-[#1D4ED8] whitespace-nowrap shrink-0"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Save .txt</span>
            </button>
          </div>
        )}
      </div>
      <div className="whitespace-pre-wrap px-5 py-4 text-[15px] leading-[1.7] text-slate-100">
        {letterText.trim()}
      </div>
    </div>
  );
}

function StoryboardCard({
  rawJson,
  complete,
}: {
  rawJson: string;
  complete: boolean;
}) {
  const [activeSceneIdx, setActiveSceneIdx] = useState(0);

  if (!complete) {
    return (
      <div className="my-3 rounded-xl border border-white/10 bg-[#0E1421] px-4 py-4 text-sm text-slate-400">
        Building video storyboard & scenes...
      </div>
    );
  }

  let data: StoryboardData = {};
  try {
    data = JSON.parse(rawJson.trim()) as StoryboardData;
  } catch {
    return <CodeBlockCard lang="json" code={rawJson} />;
  }

  const scenes = Array.isArray(data.scenes) ? data.scenes : [];
  if (scenes.length === 0) return null;

  const safeIndex = Math.min(activeSceneIdx, scenes.length - 1);
  const current = scenes[safeIndex];

  return (
    <div className="my-3 overflow-hidden rounded-xl border border-white/10 bg-[#0B101B]">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/8 bg-[#101726] px-4 py-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-blue-600/20 text-blue-400">
            <Film className="h-4 w-4" />
          </div>
          <div className="min-w-0">
            <p className="truncate font-display text-sm font-semibold text-white">
              {data.title || "Video Storyboard"}
            </p>
            <p className="text-xs text-slate-400 tabular-nums">
              {data.format || "Short-Form Video"} ·{" "}
              {data.totalDuration || `${scenes.length} scenes`}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            disabled={safeIndex === 0}
            onClick={() => setActiveSceneIdx((i) => Math.max(0, i - 1))}
            aria-label="Previous scene"
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/10 bg-white/5 text-slate-300 transition-colors hover:bg-white/10 disabled:opacity-40"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <span className="px-2 font-mono text-xs text-slate-300 tabular-nums">
            {safeIndex + 1} / {scenes.length}
          </span>
          <button
            type="button"
            disabled={safeIndex === scenes.length - 1}
            onClick={() =>
              setActiveSceneIdx((i) => Math.min(scenes.length - 1, i + 1))
            }
            aria-label="Next scene"
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/10 bg-white/5 text-slate-300 transition-colors hover:bg-white/10 disabled:opacity-40"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div className="p-4 sm:p-5">
        <div className="rounded-xl border border-white/8 bg-[#121A2B] p-4">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400 tabular-nums">
            <span className="font-medium text-blue-400">
              Scene {current.scene || safeIndex + 1} · {current.title}
            </span>
            <span>
              {current.duration} · {current.camera}
            </span>
          </div>

          <div className="mt-3 space-y-2.5 text-sm">
            <div>
              <p className="text-xs font-medium text-slate-400">Visual Shot</p>
              <p className="mt-0.5 text-slate-100 leading-relaxed">
                {current.visual}
              </p>
            </div>
            <div>
              <p className="text-xs font-medium text-slate-400">Voiceover</p>
              <p className="mt-0.5 text-blue-100 leading-relaxed">
                “{current.voiceover}”
              </p>
            </div>
            {current.caption && (
              <div>
                <p className="text-xs font-medium text-slate-400">
                  On-Screen Text
                </p>
                <p className="mt-0.5 font-display text-sm font-semibold text-white">
                  {current.caption}
                </p>
              </div>
            )}
          </div>
        </div>

        <div className="mt-3 flex gap-2 overflow-x-auto pb-1">
          {scenes.map((scene, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => setActiveSceneIdx(idx)}
              className={`min-h-[36px] rounded-lg border px-3 py-1.5 text-left text-xs transition-colors whitespace-nowrap shrink-0 ${
                idx === safeIndex
                  ? "border-blue-500 bg-[#2563EB] text-white"
                  : "border-white/10 bg-white/5 text-slate-300 hover:bg-white/10"
              }`}
            >
              Scene {scene.scene || idx + 1} · {scene.duration}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

function GamingAssistCard({
  rawJson,
  complete,
}: {
  rawJson: string;
  complete: boolean;
}) {
  if (!complete) {
    return (
      <div className="my-3 rounded-xl border border-white/10 bg-[#0E1421] px-4 py-3 text-sm text-slate-400">
        Loading tactical loadout & settings...
      </div>
    );
  }

  let data: GamingCardData = {};
  try {
    data = JSON.parse(rawJson.trim()) as GamingCardData;
  } catch {
    return null;
  }

  const specs = Array.isArray(data.quickSpecs) ? data.quickSpecs : [];

  return (
    <div className="my-3 overflow-hidden rounded-xl border border-white/10 bg-[#0D1320]">
      <div className="flex items-center justify-between gap-3 border-b border-white/8 bg-[#101829] px-4 py-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-blue-600/20 text-blue-400">
            <Gamepad2 className="h-4.5 w-4.5" />
          </div>
          <div className="min-w-0">
            <p className="truncate font-display text-sm font-semibold text-white">
              {data.topic || "Tactical Briefing"}
            </p>
            <p className="text-xs text-slate-400">
              {data.game || "Gaming Assist"}
            </p>
          </div>
        </div>
      </div>

      {specs.length > 0 && (
        <div className="grid grid-cols-1 divide-y divide-white/8 sm:grid-cols-3 sm:divide-x sm:divide-y-0">
          {specs.map((spec, idx) => (
            <div key={idx} className="px-4 py-3">
              <p className="text-[11px] font-medium text-slate-400">
                {spec.label}
              </p>
              <p className="mt-1 text-sm font-medium text-white">
                {spec.value}
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function StudyHelpCard({
  rawJson,
  complete,
}: {
  rawJson: string;
  complete: boolean;
}) {
  if (!complete) {
    return (
      <div className="my-3 rounded-xl border border-white/10 bg-[#0E1421] px-4 py-3 text-sm text-slate-400">
        Preparing study breakdown...
      </div>
    );
  }

  let data: StudyCardData = {};
  try {
    data = JSON.parse(rawJson.trim()) as StudyCardData;
  } catch {
    return null;
  }

  return (
    <div className="my-3 overflow-hidden rounded-xl border border-white/10 bg-[#0D1320]">
      <div className="flex items-center gap-3 border-b border-white/8 bg-[#101829] px-4 py-3">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-blue-600/20 text-blue-400">
          <GraduationCap className="h-4.5 w-4.5" />
        </div>
        <div className="min-w-0">
          <p className="truncate font-display text-sm font-semibold text-white">
            {data.subject || "Study Notes"}
          </p>
          <p className="text-xs text-slate-400">
            {data.level || "KCSE & Homework"}
          </p>
        </div>
      </div>
      {data.keyRule && (
        <div className="px-4 py-3">
          <p className="text-[11px] font-medium text-blue-400">
            Key Concept / Formula
          </p>
          <p className="mt-1 text-sm font-medium text-slate-100">
            {data.keyRule}
          </p>
        </div>
      )}
    </div>
  );
}

function BibleVerseCard({
  rawJson,
  complete,
}: {
  rawJson: string;
  complete: boolean;
}) {
  const [copied, setCopied] = useState(false);

  if (!complete) {
    return (
      <div className="my-3 rounded-xl border border-white/10 bg-[#0E1421] px-4 py-3 text-sm text-slate-400">
        Opening Scripture & prayer...
      </div>
    );
  }

  let data: BibleCardData = {};
  try {
    data = JSON.parse(rawJson.trim()) as BibleCardData;
  } catch {
    return null;
  }

  const handleCopy = async () => {
    const text = `${data.reference}\n"${data.verse}"\n${
      data.verseSwahili ? `\n"${data.verseSwahili}"\n` : ""
    }\n${data.prayerTitle || "Prayer"}:\n${data.prayer || ""}`;
    await navigator.clipboard.writeText(text.trim());
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="my-3 overflow-hidden rounded-xl border border-white/10 bg-[#0D1320]">
      <div className="flex items-center justify-between gap-3 border-b border-white/8 bg-[#101829] px-4 py-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-blue-600/20 text-blue-400">
            <BookOpen className="h-4 w-4" />
          </div>
          <p className="truncate font-display text-sm font-semibold text-white">
            {data.reference || "Daily Scripture"}
          </p>
        </div>
        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex min-h-[32px] items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium text-slate-300 transition-colors hover:bg-white/10 hover:text-white whitespace-nowrap shrink-0"
        >
          {copied ? (
            <>
              <Check className="h-3.5 w-3.5 text-blue-400" />
              <span>Copied</span>
            </>
          ) : (
            <>
              <Copy className="h-3.5 w-3.5" />
              <span>Copy</span>
            </>
          )}
        </button>
      </div>

      <div className="space-y-4 px-5 py-4">
        {data.verse && (
          <blockquote className="text-[15px] leading-relaxed text-white">
            “{data.verse}”
          </blockquote>
        )}
        {data.verseSwahili && (
          <p className="text-sm italic leading-relaxed text-blue-200">
            “{data.verseSwahili}”
          </p>
        )}
        {data.prayer && (
          <div className="border-t border-white/8 pt-3.5">
            <p className="text-xs font-semibold text-blue-400">
              {data.prayerTitle || "Prayer"}
            </p>
            <p className="mt-1.5 text-sm leading-relaxed text-slate-200">
              {data.prayer}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

function LanguageTeacherCard({
  rawJson,
  complete,
}: {
  rawJson: string;
  complete: boolean;
}) {
  const speakTranslation = (text: string) => {
    if (!("speechSynthesis" in window) || !text) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    window.speechSynthesis.speak(utterance);
  };

  if (!complete) {
    return (
      <div className="my-3 rounded-xl border border-white/10 bg-[#0E1421] px-4 py-3 text-sm text-slate-400">
        Preparing translation & pronunciation...
      </div>
    );
  }

  let data: LanguageCardData = {};
  try {
    data = JSON.parse(rawJson.trim()) as LanguageCardData;
  } catch {
    return null;
  }

  return (
    <div className="my-3 overflow-hidden rounded-xl border border-white/10 bg-[#0D1320]">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/8 bg-[#101829] px-4 py-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-blue-600/20 text-blue-400">
            <Languages className="h-4 w-4" />
          </div>
          <p className="truncate font-display text-sm font-semibold text-white">
            {data.sourceLanguage || "Source"} →{" "}
            {data.targetLanguage || "Target"}
          </p>
        </div>

        {data.translation && "speechSynthesis" in window && (
          <button
            type="button"
            onClick={() => speakTranslation(data.translation || "")}
            className="inline-flex min-h-[32px] items-center gap-1.5 rounded-md bg-[#2563EB] px-3 py-1 text-xs font-medium text-white transition-colors hover:bg-[#1D4ED8] whitespace-nowrap shrink-0"
          >
            <Volume2 className="h-3.5 w-3.5" />
            <span>Listen</span>
          </button>
        )}
      </div>

      <div className="space-y-3 px-4 py-4">
        {data.phrase && (
          <div>
            <p className="text-[11px] font-medium text-slate-400">Phrase</p>
            <p className="mt-0.5 text-sm text-slate-200">{data.phrase}</p>
          </div>
        )}
        {data.translation && (
          <div>
            <p className="text-[11px] font-medium text-blue-400">Translation</p>
            <p className="mt-0.5 font-display text-base font-semibold text-white">
              {data.translation}
            </p>
          </div>
        )}
        {data.pronunciation && (
          <div>
            <p className="text-[11px] font-medium text-slate-400">
              Pronunciation
            </p>
            <p className="mt-0.5 font-mono text-xs text-blue-200">
              /{data.pronunciation}/
            </p>
          </div>
        )}
        {data.notes && (
          <p className="border-t border-white/8 pt-2.5 text-xs leading-relaxed text-slate-400">
            {data.notes}
          </p>
        )}
      </div>
    </div>
  );
}

function QrCodeCard({
  rawJson,
  complete,
}: {
  rawJson: string;
  complete: boolean;
}) {
  const [qrDataUrl, setQrDataUrl] = useState<string>("");
  const [copied, setCopied] = useState(false);
  const [downloaded, setDownloaded] = useState(false);

  let data: QrCardData | null = null;
  if (complete) {
    try {
      data = JSON.parse(rawJson.trim()) as QrCardData;
    } catch {
      data = null;
    }
  }

  const qrValue = data?.value?.trim() || "";

  useEffect(() => {
    let active = true;
    if (!qrValue) {
      setQrDataUrl("");
      return;
    }
    QRCode.toDataURL(qrValue, {
      width: 512,
      margin: 3,
      errorCorrectionLevel: "M",
      color: {
        dark: "#0B0F17",
        light: "#FFFFFF",
      },
    })
      .then((url) => {
        if (active) setQrDataUrl(url);
      })
      .catch(() => {
        if (active) setQrDataUrl("");
      });
    return () => {
      active = false;
    };
  }, [qrValue]);

  if (!complete) {
    return (
      <div className="my-3 rounded-xl border border-white/10 bg-[#0E1421] px-4 py-3 text-sm text-slate-400">
        Generating scannable QR code...
      </div>
    );
  }

  if (!data || !qrValue) {
    return <CodeBlockCard lang="qr-card" code={rawJson} />;
  }

  const handleDownloadPng = () => {
    if (!qrDataUrl) return;
    const a = document.createElement("a");
    a.href = qrDataUrl;
    a.download = `mbuddy-qr-${Date.now()}.png`;
    a.click();
    setDownloaded(true);
    setTimeout(() => setDownloaded(false), 1800);
  };

  const handleCopyText = async () => {
    await navigator.clipboard.writeText(qrValue);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="my-3 overflow-hidden rounded-xl border border-white/10 bg-[#0E1421]">
      <div className="flex items-center justify-between gap-3 border-b border-white/8 bg-[#121A2B] px-4 py-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-blue-600/20 text-blue-400">
            <QrCode className="h-4 w-4" />
          </div>
          <div className="min-w-0">
            <p className="truncate font-display text-sm font-semibold text-white">
              {data.label || "Scannable QR Code"}
            </p>
            <p className="truncate text-xs text-slate-400">{qrValue}</p>
          </div>
        </div>
      </div>

      <div className="flex flex-col items-center justify-center gap-3 p-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="rounded-2xl bg-white p-3 shadow-md">
          {qrDataUrl ? (
            <img
              src={qrDataUrl}
              alt={`QR code for ${qrValue}`}
              className="h-44 w-44 sm:h-48 sm:w-48 object-contain"
            />
          ) : (
            <div className="flex h-44 w-44 items-center justify-center text-xs text-slate-500">
              Rendering QR...
            </div>
          )}
        </div>

        <div className="flex flex-1 flex-col gap-3 text-center sm:text-left">
          <div>
            <p className="text-xs font-medium uppercase tracking-wider text-blue-400">
              Ready to Scan
            </p>
            <p className="mt-1 break-all font-mono text-xs leading-relaxed text-slate-200">
              {qrValue}
            </p>
            {data.note && (
              <p className="mt-2 text-xs leading-relaxed text-slate-400">
                {data.note}
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-center gap-2 sm:justify-start">
            <button
              type="button"
              onClick={handleDownloadPng}
              disabled={!qrDataUrl}
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg bg-[#2563EB] px-3.5 py-1.5 text-xs font-medium text-white transition-colors hover:bg-[#1D4ED8] disabled:opacity-50 whitespace-nowrap shrink-0"
            >
              <Download className="h-3.5 w-3.5" />
              <span>{downloaded ? "Saved PNG" : "Download PNG"}</span>
            </button>
            <button
              type="button"
              onClick={handleCopyText}
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-white/10 bg-white/5 px-3 py-1.5 text-xs font-medium text-slate-200 transition-colors hover:bg-white/10 whitespace-nowrap shrink-0"
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5 text-blue-400" />
                  <span>Copied</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" />
                  <span>Copy Link / Text</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function SavingHelperCard({
  rawJson,
  complete,
}: {
  rawJson: string;
  complete: boolean;
}) {
  if (!complete) {
    return (
      <div className="my-3 rounded-xl border border-white/10 bg-[#0E1421] px-4 py-3 text-sm text-slate-400">
        Building your KSh saving plan...
      </div>
    );
  }

  let data: SavingCardData | null = null;
  try {
    data = JSON.parse(rawJson.trim()) as SavingCardData;
  } catch {
    data = null;
  }

  if (!data || (!data.targetKsh && !data.dailyKsh && !data.weeklyKsh)) {
    return <CodeBlockCard lang="saving-card" code={rawJson} />;
  }

  const formatKsh = (val?: number) =>
    typeof val === "number" && Number.isFinite(val)
      ? `KSh ${Math.round(val).toLocaleString()}`
      : "—";

  return (
    <div className="my-3 overflow-hidden rounded-xl border border-white/10 bg-[#0E1421]">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/8 bg-[#121A2B] px-4 py-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-blue-600/20 text-blue-400">
            <PiggyBank className="h-4 w-4" />
          </div>
          <div className="min-w-0">
            <p className="truncate font-display text-sm font-semibold text-white">
              {data.goal || "KSh Saving Plan"}
            </p>
            <p className="text-xs text-slate-400">
              Target: {formatKsh(data.targetKsh)}
              {data.deadline ? ` · By ${data.deadline}` : ""}
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-2.5 p-4 sm:grid-cols-2">
        <div className="rounded-xl border border-blue-500/25 bg-[#121B2E] px-4 py-3">
          <p className="text-[11px] font-medium uppercase tracking-wider text-blue-400">
            Save Daily
          </p>
          <p className="mt-1 font-display text-xl font-bold text-white tabular-nums">
            {formatKsh(data.dailyKsh)}
            <span className="text-xs font-normal text-slate-400"> / day</span>
          </p>
        </div>

        <div className="rounded-xl border border-white/10 bg-[#121927] px-4 py-3">
          <p className="text-[11px] font-medium uppercase tracking-wider text-slate-400">
            Or Save Weekly
          </p>
          <p className="mt-1 font-display text-xl font-bold text-white tabular-nums">
            {formatKsh(data.weeklyKsh)}
            <span className="text-xs font-normal text-slate-400"> / week</span>
          </p>
        </div>
      </div>

      {Array.isArray(data.tips) && data.tips.length > 0 && (
        <div className="border-t border-white/8 px-4 py-3">
          <p className="text-[11px] font-medium uppercase tracking-wider text-slate-400">
            Smart KSh Saving Tips
          </p>
          <ul className="mt-2 space-y-1.5 text-xs leading-relaxed text-slate-200">
            {data.tips.map((tip, i) => (
              <li key={i} className="flex items-start gap-2">
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-blue-400" />
                <span>{tip}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

export const RichMessageContent: React.FC<RichMessageContentProps> = ({
  content,
  messageId,
  isStreaming = false,
  statusText,
}) => {
  const blocks = parseContentBlocks(content);

  if (blocks.length === 0 && isStreaming) {
    return (
      <div className="flex items-center gap-1.5 py-1 text-sm text-slate-400">
        <span>{statusText || "Mbuddy is thinking..."}</span>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      {blocks.map((block, index) => {
        switch (block.type) {
          case "svg":
            return (
              <SvgPictureCard
                key={index}
                svgCode={block.content}
                complete={block.complete}
              />
            );
          case "qr-card":
            return (
              <QrCodeCard
                key={index}
                rawJson={block.content}
                complete={block.complete}
              />
            );
          case "saving-card":
            return (
              <SavingHelperCard
                key={index}
                rawJson={block.content}
                complete={block.complete}
              />
            );
          case "song-meta":
            return (
              <SongMetaCard
                key={index}
                metaJson={block.content}
                complete={block.complete}
                messageId={messageId}
                fullText={content}
              />
            );
          case "letter":
            return (
              <LetterCard
                key={index}
                letterText={block.content}
                complete={block.complete}
              />
            );
          case "storyboard":
            return (
              <StoryboardCard
                key={index}
                rawJson={block.content}
                complete={block.complete}
              />
            );
          case "gaming-card":
            return (
              <GamingAssistCard
                key={index}
                rawJson={block.content}
                complete={block.complete}
              />
            );
          case "study-card":
            return (
              <StudyHelpCard
                key={index}
                rawJson={block.content}
                complete={block.complete}
              />
            );
          case "bible-card":
            return (
              <BibleVerseCard
                key={index}
                rawJson={block.content}
                complete={block.complete}
              />
            );
          case "language-card":
            return (
              <LanguageTeacherCard
                key={index}
                rawJson={block.content}
                complete={block.complete}
              />
            );
          case "code":
            return (
              <CodeBlockCard
                key={index}
                lang={block.lang || "code"}
                code={block.content}
              />
            );
          case "markdown":
          default:
            return <MarkdownProse key={index} text={block.content} />;
        }
      })}
    </div>
  );
};
