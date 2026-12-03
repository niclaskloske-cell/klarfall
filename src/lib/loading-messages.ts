/**
 * Easter Egg #7: Gelegentlich (ca. jedes 4. Mal) erscheint statt des
 * Standardtexts eine humorvolle, aber seriöse Ladebotschaft.
 */
const SERIOUS = ["Wird geladen …", "Einen Moment …", "Daten werden vorbereitet …"];

const PLAYFUL = [
  "Lese das Kleingedruckte – auch das ganz kleine …",
  "Sortiere Paragrafen nach Wichtigkeit …",
  "Poliere die Lupe für Vertragsklauseln …",
  "Frage höflich beim Server nach …",
  "Zähle Fristen. Alle da. Noch mal zählen …",
  "Übersetze Juristendeutsch in Klartext …",
  "Lege Ordner an, die du nie suchen musst …",
  "Prüfe, ob § 1 noch an seinem Platz ist …",
];

export function pickLoadingMessage(seed = Math.random()) {
  if (seed < 0.25) return PLAYFUL[Math.floor(Math.random() * PLAYFUL.length)];
  return SERIOUS[Math.floor(Math.random() * SERIOUS.length)];
}

export const THINKING_MESSAGES = [
  "Erfasse den Sachverhalt",
  "Gleiche mit Verbraucherrechten ab",
  "Formuliere verständlich",
];

export const PLAYFUL_THINKING = [
  "Blättere im BGB (die dicke Ausgabe)",
  "Spitze den Bleistift",
  "Entwirre Juristendeutsch",
];
