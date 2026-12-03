import { Award, Gamepad2, Heart, Moon, Ruler, Search, Sunrise, Trophy, FolderOpen, type LucideIcon } from "lucide-react";
import type { BadgeId } from "@/types/domain";

/** Easter Egg #9: versteckte Abzeichen. Hinweise sind bewusst vage. */
export const BADGES: Record<BadgeId, { title: string; description: string; hint: string; icon: LucideIcon }> = {
  "erster-sieg": { title: "Erster Sieg", description: "Deinen ersten Fall erfolgreich gelöst.", hint: "Bring einen Fall zu einem guten Ende.", icon: Trophy },
  konami: { title: "Retro-Rechte", description: "Den klassischen Code eingegeben.", hint: "Oben, oben, unten, unten …", icon: Gamepad2 },
  "logo-liebhaber": { title: "Logo-Liebhaber:in", description: "Dem Logo ordentlich Aufmerksamkeit geschenkt.", hint: "Manche Marken mögen es, angeklickt zu werden. Oft.", icon: Heart },
  nachteule: { title: "Nachteule", description: "KLARFALL nach Mitternacht genutzt.", hint: "Klarheit kennt keine Uhrzeit.", icon: Moon },
  fruehaufsteher: { title: "Früher Vogel", description: "KLARFALL vor 7 Uhr morgens genutzt.", hint: "Der frühe Vogel kündigt fristgerecht.", icon: Sunrise },
  detektiv: { title: "Detektiv:in", description: "Die Nachricht im Fußbereich gefunden.", hint: "Ganz unten lohnt sich genaues Hinsehen.", icon: Search },
  blaupause: { title: "Blaupause", description: "Den Blueprint-Modus entdeckt.", hint: "Manchmal muss man einfach den Plan tippen.", icon: Ruler },
  spielkind: { title: "Spielkind", description: "Auf der 404-Seite 10 Punkte erreicht.", hint: "Verlaufen lohnt sich manchmal.", icon: Award },
  ordnung: { title: "Ordnungsliebe", description: "10 Dokumente abgelegt.", hint: "Ein gut gefülltes Archiv ist ein gutes Archiv.", icon: FolderOpen },
};
