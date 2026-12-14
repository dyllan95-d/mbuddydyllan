import React, { useEffect, useRef, useState } from "react";
import {
  ArrowUp,
  Flashlight,
  Lock,
  Mic,
  MicOff,
  Music,
  Pause,
  Phone,
  PhoneOff,
  Play,
  Plus,
  SkipForward,
  Trash2,
  Unlock,
  UserPlus,
  Volume2,
  VolumeX,
} from "lucide-react";
import { backingBeatPlayer, SongMood } from "../utils/audioSynth";
import {
  DEFAULT_CONTACTS,
  LanguageVibe,
  QuickContact,
} from "../types/mbuddy";

function isSwahiliOrShengCommand(text: string, vibe: LanguageVibe): boolean {
  if (vibe === "swahili" || vibe === "sheng") return true;
  if (vibe === "english") return false;
  return /\b(washa|zima|cheza|pigia|simu|mwanga|taa|mziki|ngoma|sasa|niaje|habari|mambo|sawa|tafadhali)\b/i.test(
    text
  );
}

interface LockScreenModeProps {
  isOpen: boolean;
  languageVibe: LanguageVibe;
  onExit: () => void;
}

interface SpeechRecognitionResultEvent {
  results: {
    [index: number]: {
      [index: number]: {
        transcript: string;
      };
    };
  };
}

interface SpeechRecognitionInstance {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  start: () => void;
  stop: () => void;
  onresult: ((event: SpeechRecognitionResultEvent) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
}

const CONTACTS_STORAGE_KEY = "mbuddy_contacts_v1";

const MUSIC_TRACKS: { title: string; bpm: number; mood: SongMood }[] = [
  { title: "Nairobi Afrobeats Groove", bpm: 106, mood: "upbeat" },
  { title: "Kahawa Late Night Chill", bpm: 86, mood: "chill" },
  { title: "Westlands Weekend Hype", bpm: 118, mood: "hype" },
];

export const LockScreenMode: React.FC<LockScreenModeProps> = ({
  isOpen,
  languageVibe,
  onExit,
}) => {
  const [now, setNow] = useState(() => new Date());
  const [flashlightOn, setFlashlightOn] = useState(false);
  const [musicPlaying, setMusicPlaying] = useState(false);
  const [trackIndex, setTrackIndex] = useState(0);
  const [activeCall, setActiveCall] = useState<QuickContact | null>(null);
  const [callSeconds, setCallSeconds] = useState(0);

  const [contacts, setContacts] = useState<QuickContact[]>(() => {
    try {
      const saved = localStorage.getItem(CONTACTS_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as QuickContact[];
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // Fallback
    }
    return DEFAULT_CONTACTS;
  });

  const [showContactsEditor, setShowContactsEditor] = useState(false);
  const [newName, setNewName] = useState("");
  const [newPhone, setNewPhone] = useState("");

  const [isListening, setIsListening] = useState(false);
  const [voiceSpeakBack, setVoiceSpeakBack] = useState(true);
  const [bubbleReply, setBubbleReply] = useState(
    "Tap the blue bubble and say: Turn on flashlight, Play music, or Call Mum."
  );
  const [commandInput, setCommandInput] = useState("");
  const [isProcessing, setIsProcessing] = useState(false);

  const torchStreamRef = useRef<MediaStream | null>(null);
  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    const id = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(id);
  }, [isOpen]);

  useEffect(() => {
    if (!activeCall) {
      setCallSeconds(0);
      return;
    }
    const id = window.setInterval(() => {
      setCallSeconds((s) => s + 1);
    }, 1000);
    return () => window.clearInterval(id);
  }, [activeCall]);

  useEffect(() => {
    try {
      localStorage.setItem(CONTACTS_STORAGE_KEY, JSON.stringify(contacts));
    } catch {
      // Ignore
    }
  }, [contacts]);

  // Clean up hardware torch, audio, and speech recognition on close
  useEffect(() => {
    if (isOpen) return;
    stopHardwareTorch();
    setFlashlightOn(false);
    if (backingBeatPlayer.getActiveId() === "lockscreen-music") {
      backingBeatPlayer.stop();
    }
    setMusicPlaying(false);
    setActiveCall(null);
    recognitionRef.current?.stop();
    setIsListening(false);
    if ("speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
  }, [isOpen]);

  const speakText = (text: string) => {
    if (!voiceSpeakBack || !("speechSynthesis" in window)) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.rate = 1.02;
    window.speechSynthesis.speak(utterance);
  };

  const stopHardwareTorch = () => {
    if (torchStreamRef.current) {
      torchStreamRef.current.getTracks().forEach((track) => track.stop());
      torchStreamRef.current = null;
    }
  };

  const setTorchState = async (enable: boolean) => {
    if (enable) {
      setFlashlightOn(true);
      try {
        if (navigator.mediaDevices?.getUserMedia) {
          const stream = await navigator.mediaDevices.getUserMedia({
            video: { facingMode: "environment" },
          });
          torchStreamRef.current = stream;
          const track = stream.getVideoTracks()[0];
          const caps = track.getCapabilities?.() as
            | { torch?: boolean }
            | undefined;
          if (caps?.torch) {
            await track.applyConstraints({
              advanced: [{ torch: true } as MediaTrackConstraintSet],
            });
          }
        }
      } catch {
        // Screen torch visual still activates cleanly when camera torch is unavailable
      }
    } else {
      stopHardwareTorch();
      setFlashlightOn(false);
    }
  };

  const startMusicTrack = (idx: number) => {
    const safeIdx = ((idx % MUSIC_TRACKS.length) + MUSIC_TRACKS.length) % MUSIC_TRACKS.length;
    const track = MUSIC_TRACKS[safeIdx];
    setTrackIndex(safeIdx);
    backingBeatPlayer.start("lockscreen-music", track.bpm, track.mood, () => {
      setMusicPlaying(false);
    });
    setMusicPlaying(true);
    return track;
  };

  const stopMusic = () => {
    backingBeatPlayer.stop();
    setMusicPlaying(false);
  };

  const processVoiceCommand = async (rawCommand: string) => {
    const cmd = rawCommand.trim();
    if (!cmd) return;
    const lower = cmd.toLowerCase();

    const isEn = !isSwahiliOrShengCommand(cmd, languageVibe);

    // 1. Flashlight commands (English + Swahili + Sheng)
    if (
      /(flashlight|torch|mwanga|taa|light)/.test(lower) &&
      /(off|zima|stop|close|funga)/.test(lower)
    ) {
      await setTorchState(false);
      const reply = isEn
        ? "Got it, flashlight is turned off."
        : "Sawa, nimezima flashlight.";
      setBubbleReply(reply);
      speakText(reply);
      return;
    }

    if (
      /(flashlight|torch|mwanga|taa)/.test(lower) ||
      (/(turn on|washa|on)/.test(lower) && /light/.test(lower))
    ) {
      await setTorchState(true);
      const reply = isEn
        ? "Flashlight is now ON."
        : "Chonjo! Flashlight iko ON sasa.";
      setBubbleReply(reply);
      speakText(reply);
      return;
    }

    // 2. Music commands
    if (
      /(stop|pause|zima|acha)/.test(lower) &&
      /(music|song|ngoma|beat|track|mziki)/.test(lower)
    ) {
      stopMusic();
      const reply = isEn ? "Music paused." : "Sawa, nimepause mziki.";
      setBubbleReply(reply);
      speakText(reply);
      return;
    }

    if (
      /(next|skip|badilisha)/.test(lower) &&
      /(music|song|ngoma|track|mziki)/.test(lower)
    ) {
      const next = startMusicTrack(trackIndex + 1);
      const reply = isEn
        ? `Playing next track: ${next.title}.`
        : `Inacheza wimbo unaofuata: ${next.title}.`;
      setBubbleReply(reply);
      speakText(reply);
      return;
    }

    if (
      /(play|cheza|start|washa)/.test(lower) &&
      /(music|song|ngoma|beat|track|mziki)/.test(lower)
    ) {
      const track = startMusicTrack(trackIndex);
      const reply = isEn
        ? `Playing ${track.title}.`
        : `Twende kazi! Inacheza ${track.title}.`;
      setBubbleReply(reply);
      speakText(reply);
      return;
    }

    // 3. Call Contact commands
    if (/(end call|hang up|kata simu|stop call)/.test(lower)) {
      setActiveCall(null);
      const reply = isEn ? "Call ended." : "Sawa, nimekata simu.";
      setBubbleReply(reply);
      speakText(reply);
      return;
    }

    if (/(call|pigia|dial|ring)/.test(lower)) {
      const matched = contacts.find((c) =>
        lower.includes(c.name.toLowerCase())
      );
      if (matched) {
        setActiveCall(matched);
        const reply = isEn
          ? `Calling ${matched.name} (${matched.phone}) now.`
          : `Sawa, ninapigia ${matched.name} (${matched.phone}) sasa hivi!`;
        setBubbleReply(reply);
        speakText(reply);
        return;
      }

      const fallbackName = cmd
        .replace(/^(please\s+)?(call|pigia|dial|ring)\s+/i, "")
        .trim();
      if (fallbackName) {
        const tempContact: QuickContact = {
          id: "temp",
          name: fallbackName,
          phone: "No number saved",
        };
        setActiveCall(tempContact);
        const reply = isEn
          ? `Calling ${fallbackName}. You can save their number in Contacts.`
          : `Ninapigia ${fallbackName}. Unaweza kuhifadhi namba yake kwa Contacts.`;
        setBubbleReply(reply);
        speakText(reply);
        return;
      }
    }

    // 4. General Mbuddy quick voice query via live Gemini AI
    setIsProcessing(true);
    setBubbleReply("Mbuddy is thinking...");

    const runLockscreenRequest = async (): Promise<string> => {
      let savedUserName = "";
      try {
        savedUserName = localStorage.getItem("mbuddy_user_name_v1") || "";
      } catch {
        // Ignore
      }

      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: "lockscreen",
          languageVibe,
          userName: savedUserName || undefined,
          messages: [{ role: "user", content: cmd }],
        }),
      });

      if (!res.ok || !res.body) {
        throw new Error("Give me a sec — couldn't connect right now.");
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      let answer = "";

      const handleEventBlock = (chunk: string) => {
        const lines = chunk.split("\n").filter((l) => l.startsWith("data: "));
        for (const line of lines) {
          const jsonStr = line.slice(6).trim();
          if (!jsonStr) continue;
          const evt = JSON.parse(jsonStr) as {
            type: string;
            text?: string;
            error?: string;
          };
          if (evt.type === "reset") {
            answer = "";
            setBubbleReply("Give me a sec... trying again ✨");
          } else if (evt.type === "status" && evt.text && !answer) {
            setBubbleReply(evt.text);
          } else if (evt.type === "delta" && evt.text) {
            answer += evt.text;
            setBubbleReply(answer);
          } else if (evt.type === "error") {
            throw new Error(evt.error || "Voice error");
          }
        }
      };

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const chunks = buffer.split("\n\n");
        buffer = chunks.pop() || "";
        for (const chunk of chunks) {
          handleEventBlock(chunk);
        }
      }
      if (buffer.trim()) {
        handleEventBlock(buffer);
      }

      if (!answer) {
        throw new Error("Give me a sec — let's try that again.");
      }
      return answer;
    };

    try {
      let finalAnswer = "";
      for (let attempt = 0; attempt < 2; attempt++) {
        try {
          finalAnswer = await runLockscreenRequest();
          break;
        } catch (err) {
          const msg = err instanceof Error ? err.message : "";
          const isBusy = /give me a sec|busy|503|429|timeout|fetch/i.test(msg);
          if (!isBusy || attempt === 1) throw err;
          setBubbleReply("Give me a sec, trying again...");
          await new Promise((resolve) => setTimeout(resolve, 1200));
        }
      }
      if (finalAnswer) {
        speakText(finalAnswer);
      }
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : "Give me a sec — please try again!";
      setBubbleReply(msg);
    } finally {
      setIsProcessing(false);
    }
  };

  const toggleVoiceListening = () => {
    if (isListening) {
      recognitionRef.current?.stop();
      setIsListening(false);
      return;
    }

    const win = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionInstance;
      webkitSpeechRecognition?: new () => SpeechRecognitionInstance;
    };
    const SpeechRec = win.SpeechRecognition || win.webkitSpeechRecognition;

    if (!SpeechRec) {
      setBubbleReply(
        "Voice mic isn't supported in this browser — type or tap a quick command below!"
      );
      return;
    }

    const recognition = new SpeechRec();
    recognition.lang = "en-KE";
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;

    recognition.onresult = (event) => {
      const transcript = event.results?.[0]?.[0]?.transcript || "";
      setIsListening(false);
      if (transcript) {
        setBubbleReply(`You said: "${transcript}"`);
        processVoiceCommand(transcript);
      }
    };

    recognition.onerror = () => {
      setIsListening(false);
      setBubbleReply(
        "Mic unavailable or permission denied. Tap a command or type below."
      );
    };

    recognition.onend = () => {
      setIsListening(false);
    };

    recognitionRef.current = recognition;
    setIsListening(true);
    setBubbleReply("Listening... Sema kitu!");
    recognition.start();
  };

  const handleAddContact = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim() || !newPhone.trim()) return;
    setContacts((prev) => [
      ...prev,
      {
        id: `c-${Date.now()}`,
        name: newName.trim(),
        phone: newPhone.trim(),
      },
    ]);
    setNewName("");
    setNewPhone("");
  };

  if (!isOpen) return null;

  const formattedTime = now.toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
  const formattedDate = now.toLocaleDateString([], {
    weekday: "long",
    month: "short",
    day: "numeric",
  });
  const callTimer = `${String(Math.floor(callSeconds / 60)).padStart(2, "0")}:${String(
    callSeconds % 60
  ).padStart(2, "0")}`;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Mbuddy Lock Screen Mode"
      className="fixed inset-0 z-50 flex flex-col justify-between overflow-y-auto bg-[#060911] text-white"
    >
      {/* Simulated Flashlight Top Glow when Flashlight is ON */}
      {flashlightOn && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-x-0 top-0 h-72 bg-gradient-to-b from-amber-100/25 via-blue-100/10 to-transparent"
        />
      )}

      {/* Lock Screen Top Utility Bar */}
      <div className="relative z-10 flex items-center justify-between px-5 pt-4 sm:px-8">
        <div className="flex items-center gap-2 text-xs font-medium text-slate-400">
          <Lock className="h-3.5 w-3.5 text-blue-400" />
          <span>Lock Screen Mode</span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setVoiceSpeakBack((v) => !v)}
            aria-label={voiceSpeakBack ? "Mute voice reply" : "Enable voice reply"}
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 bg-white/5 text-slate-300 transition-colors hover:bg-white/10"
          >
            {voiceSpeakBack ? (
              <Volume2 className="h-4 w-4 text-blue-400" />
            ) : (
              <VolumeX className="h-4 w-4" />
            )}
          </button>

          <button
            type="button"
            onClick={onExit}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-white/10 bg-white/8 px-3.5 py-2 text-xs font-medium text-white transition-colors hover:bg-white/15 whitespace-nowrap shrink-0"
          >
            <Unlock className="h-3.5 w-3.5" />
            <span>Unlock to Chat</span>
          </button>
        </div>
      </div>

      {/* Center Lock Screen Clock + Active Widgets */}
      <div className="relative z-10 mx-auto flex w-full max-w-md flex-col items-center px-5 py-6 text-center">
        <p className="text-sm font-medium text-slate-400">{formattedDate}</p>
        <div className="mt-1 font-display text-6xl sm:text-7xl font-bold tracking-tight text-white tabular-nums">
          {formattedTime}
        </div>

        {/* Active Call Lock Screen Card */}
        {activeCall && (
          <div className="mt-6 w-full rounded-2xl border border-blue-500/30 bg-[#101829] p-4 text-left">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#2563EB] text-white">
                  <Phone className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <p className="truncate font-display text-base font-semibold text-white">
                    {activeCall.name}
                  </p>
                  <p className="text-xs text-blue-300 tabular-nums">
                    Calling · {callTimer} · {activeCall.phone}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {activeCall.phone.startsWith("+") ||
                /^\d/.test(activeCall.phone) ? (
                  <a
                    href={`tel:${activeCall.phone}`}
                    className="inline-flex min-h-[38px] items-center rounded-xl bg-[#2563EB] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#1D4ED8] whitespace-nowrap"
                  >
                    Dial
                  </a>
                ) : null}
                <button
                  type="button"
                  onClick={() => setActiveCall(null)}
                  aria-label="End call"
                  className="flex h-10 w-10 items-center justify-center rounded-xl bg-red-600 text-white transition-colors hover:bg-red-700"
                >
                  <PhoneOff className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Active Music Lock Screen Mini Player */}
        {musicPlaying && (
          <div className="mt-4 flex w-full items-center justify-between gap-3 rounded-2xl border border-white/10 bg-[#101726] px-4 py-3 text-left">
            <div className="flex items-center gap-3 min-w-0">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-600/20 text-blue-400">
                <Music className="h-4.5 w-4.5" />
              </div>
              <div className="min-w-0">
                <p className="truncate text-sm font-medium text-white">
                  {MUSIC_TRACKS[trackIndex].title}
                </p>
                <p className="text-xs text-slate-400 tabular-nums">
                  {MUSIC_TRACKS[trackIndex].bpm} BPM · Playing
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={stopMusic}
                aria-label="Pause music"
                className="flex h-9 w-9 items-center justify-center rounded-lg bg-white/10 text-white hover:bg-white/20"
              >
                <Pause className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => startMusicTrack(trackIndex + 1)}
                aria-label="Next track"
                className="flex h-9 w-9 items-center justify-center rounded-lg bg-white/10 text-white hover:bg-white/20"
              >
                <SkipForward className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}

        {/* Quick Hardware / Contact Action Row */}
        <div className="mt-6 grid w-full grid-cols-3 gap-2.5">
          <button
            type="button"
            onClick={() => setTorchState(!flashlightOn)}
            className={`flex min-h-[56px] flex-col items-center justify-center gap-1.5 rounded-2xl border px-3 py-2.5 text-xs font-medium transition-colors ${
              flashlightOn
                ? "border-amber-300/60 bg-amber-400/20 text-amber-100"
                : "border-white/10 bg-[#101726] text-slate-300 hover:bg-[#162035]"
            }`}
          >
            <Flashlight className="h-4.5 w-4.5" />
            <span>{flashlightOn ? "Torch ON" : "Flashlight"}</span>
          </button>

          <button
            type="button"
            onClick={() =>
              musicPlaying ? stopMusic() : startMusicTrack(trackIndex)
            }
            className={`flex min-h-[56px] flex-col items-center justify-center gap-1.5 rounded-2xl border px-3 py-2.5 text-xs font-medium transition-colors ${
              musicPlaying
                ? "border-blue-500/60 bg-blue-600/25 text-blue-100"
                : "border-white/10 bg-[#101726] text-slate-300 hover:bg-[#162035]"
            }`}
          >
            {musicPlaying ? (
              <Pause className="h-4.5 w-4.5" />
            ) : (
              <Play className="h-4.5 w-4.5" />
            )}
            <span>{musicPlaying ? "Pause" : "Play Music"}</span>
          </button>

          <button
            type="button"
            onClick={() => setShowContactsEditor((v) => !v)}
            className={`flex min-h-[56px] flex-col items-center justify-center gap-1.5 rounded-2xl border px-3 py-2.5 text-xs font-medium transition-colors ${
              showContactsEditor
                ? "border-blue-500/60 bg-blue-600/25 text-blue-100"
                : "border-white/10 bg-[#101726] text-slate-300 hover:bg-[#162035]"
            }`}
          >
            <UserPlus className="h-4.5 w-4.5" />
            <span>Contacts</span>
          </button>
        </div>

        {/* Quick Contacts Drawer */}
        {showContactsEditor && (
          <div className="mt-3 w-full rounded-2xl border border-white/10 bg-[#0E1421] p-4 text-left">
            <p className="font-display text-xs font-semibold text-slate-300">
              Quick Call Contacts (Say “Call [Name]” or tap)
            </p>
            <div className="mt-2.5 space-y-2">
              {contacts.map((c) => (
                <div
                  key={c.id}
                  className="flex items-center justify-between gap-2 rounded-xl border border-white/8 bg-[#131B2C] px-3 py-2"
                >
                  <button
                    type="button"
                    onClick={() => processVoiceCommand(`Call ${c.name}`)}
                    className="flex min-w-0 flex-1 items-center gap-2.5 text-left"
                  >
                    <Phone className="h-3.5 w-3.5 shrink-0 text-blue-400" />
                    <span className="truncate text-sm font-medium text-white">
                      {c.name}
                    </span>
                    <span className="truncate text-xs text-slate-400 tabular-nums">
                      {c.phone}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setContacts((prev) => prev.filter((item) => item.id !== c.id))
                    }
                    aria-label={`Remove ${c.name}`}
                    className="flex h-7 w-7 items-center justify-center rounded-lg text-slate-500 hover:bg-white/10 hover:text-red-400"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>

            <form
              onSubmit={handleAddContact}
              className="mt-3 flex flex-col gap-2 sm:flex-row"
            >
              <input
                type="text"
                placeholder="Name"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                className="min-h-[38px] flex-1 rounded-xl border border-white/10 bg-[#0A0E17] px-3 text-xs text-white placeholder:text-slate-500 focus:border-blue-500 focus:outline-none"
              />
              <input
                type="tel"
                placeholder="+254..."
                value={newPhone}
                onChange={(e) => setNewPhone(e.target.value)}
                className="min-h-[38px] flex-1 rounded-xl border border-white/10 bg-[#0A0E17] px-3 text-xs text-white placeholder:text-slate-500 focus:border-blue-500 focus:outline-none"
              />
              <button
                type="submit"
                aria-label="Add contact"
                className="inline-flex min-h-[38px] items-center justify-center gap-1 rounded-xl bg-[#2563EB] px-3 text-xs font-medium text-white hover:bg-[#1D4ED8] whitespace-nowrap shrink-0"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Add</span>
              </button>
            </form>
          </div>
        )}
      </div>

      {/* Bottom Small Blue Bubble Voice Dock */}
      <div className="relative z-10 mx-auto w-full max-w-md px-5 pb-6 pt-2">
        {/* Small Blue Bubble Response Pill / Card */}
        <div className="mb-3 flex items-center justify-center">
          <div className="inline-flex max-w-full items-center gap-3 rounded-full bg-[#2563EB] px-4 py-2.5 text-left text-xs sm:text-sm font-medium text-white shadow-lg shadow-blue-950/60">
            <button
              type="button"
              onClick={toggleVoiceListening}
              aria-label={isListening ? "Stop voice listening" : "Start voice command"}
              className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full transition-colors ${
                isListening
                  ? "bg-white text-[#2563EB]"
                  : "bg-white/20 text-white hover:bg-white/30"
              }`}
            >
              {isListening ? (
                <MicOff className="h-4 w-4" />
              ) : (
                <Mic className="h-4 w-4" />
              )}
            </button>
            <span className="line-clamp-2 leading-snug">
              {isProcessing ? "Mbuddy is thinking..." : bubbleReply}
            </span>
          </div>
        </div>

        {/* Voice Command Type / Tap Fallback */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!commandInput.trim()) return;
            processVoiceCommand(commandInput);
            setCommandInput("");
          }}
          className="flex items-center gap-2 rounded-2xl border border-white/10 bg-[#101726] p-1.5"
        >
          <input
            type="text"
            value={commandInput}
            onChange={(e) => setCommandInput(e.target.value)}
            placeholder='Try: "Turn on flashlight", "Play music", "Call Mum"...'
            className="min-h-[40px] flex-1 bg-transparent px-3 text-xs sm:text-sm text-white placeholder:text-slate-500 focus:outline-none"
          />
          <button
            type="submit"
            disabled={!commandInput.trim() || isProcessing}
            aria-label="Run voice command"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#2563EB] text-white transition-colors hover:bg-[#1D4ED8] disabled:bg-white/10 disabled:text-slate-500"
          >
            <ArrowUp className="h-4 w-4" />
          </button>
        </form>
      </div>
    </div>
  );
};
