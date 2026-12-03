/** Minimale Typen für die Web Speech API (nicht in lib.dom enthalten). */
interface SpeechRecognitionResultLike {
  0: { transcript: string };
  isFinal: boolean;
}
interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: ArrayLike<SpeechRecognitionResultLike>;
}
export interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  start(): void;
  stop(): void;
  onresult: ((e: SpeechRecognitionEventLike) => void) | null;
  onend: (() => void) | null;
  onerror: ((e: { error: string }) => void) | null;
}

export function createSpeechRecognition(): SpeechRecognitionLike | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as {
    SpeechRecognition?: new () => SpeechRecognitionLike;
    webkitSpeechRecognition?: new () => SpeechRecognitionLike;
  };
  const Ctor = w.SpeechRecognition ?? w.webkitSpeechRecognition;
  if (!Ctor) return null;
  const rec = new Ctor();
  rec.lang = "de-DE";
  rec.interimResults = true;
  rec.continuous = false;
  return rec;
}

/** Übergabe einer Eingabe vom Dashboard an den Assistenten. */
export const PENDING_PROMPT_KEY = "klarfall:pending-prompt";

export interface PendingPrompt {
  text: string;
  attachments: { name: string; size: number; type: string }[];
}

/** Dateien lassen sich nicht in sessionStorage ablegen – sie wandern im Speicher mit. */
let pendingFiles: File[] = [];
export const stashPendingFiles = (files: File[]) => {
  pendingFiles = files;
};
export const takePendingFiles = () => {
  const files = pendingFiles;
  pendingFiles = [];
  return files;
};
