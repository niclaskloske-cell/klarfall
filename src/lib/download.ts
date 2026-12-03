import type { LetterDraft, UserProfile } from "@/types/domain";
import { isNativeApp } from "./platform";

/** Speichert Text als Datei (Standard: .txt). In der App über das Teilen-Menü. */
export function downloadText(filename: string, content: string, mime = "text/plain") {
  return downloadBlob(filename, new Blob([content], { type: `${mime};charset=utf-8` }));
}

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result).split(",")[1] ?? "");
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}

/**
 * Datei „herunterladen“. Im Browser per Download-Link. In der nativen App
 * (WKWebView kennt keine Downloads) wird die Datei in den Cache geschrieben
 * und das System-Teilen-Menü geöffnet – dort kann man sie in „Dateien“
 * sichern, per Mail senden oder drucken.
 */
export async function downloadBlob(filename: string, blob: Blob): Promise<void> {
  const name = filename.replace(/[\\/:*?"<>|]+/g, "-");
  if (isNativeApp()) {
    const [{ Filesystem, Directory }, { Share }] = await Promise.all([import("@capacitor/filesystem"), import("@capacitor/share")]);
    try {
      const { uri } = await Filesystem.writeFile({ path: name, data: await blobToBase64(blob), directory: Directory.Cache });
      await Share.share({ title: name, files: [uri] });
    } catch (error) {
      // Schließen des Teilen-Menüs ist kein Fehler.
      if (!/cancel/i.test(String((error as Error)?.message ?? error))) console.warn("Teilen fehlgeschlagen", error);
    }
    return;
  }
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function fullLetterText(l: Pick<LetterDraft, "recipient" | "subject" | "body">, profile?: Pick<UserProfile, "firstName" | "lastName">) {
  const sender = profile ? `${`${profile.firstName} ${profile.lastName}`.trim() || "[Dein Name]"}\n[Straße, PLZ Ort]\n\n` : "";
  return `${sender}An: ${l.recipient}\n\nBetreff: ${l.subject}\n\n${l.body}`;
}
