/**
 * KLARFALL – Domänenmodell.
 * Spiegelt das Datenbankschema in supabase/migrations/0001_init.sql.
 * Beträge in Cent, Datumswerte als ISO-8601-Strings.
 */

export type PlanId = "free" | "starter" | "pro";

export type CaseStatus =
  | "neu"
  | "in_bearbeitung"
  | "schreiben_vorbereitet"
  | "versendet"
  | "antwort_ausstehend"
  | "geloest"
  | "geschlossen";

export type CaseCategory =
  | "reklamation"
  | "kuendigung"
  | "rechnung"
  | "betrug"
  | "widerruf"
  | "reise"
  | "sonstiges";

export type Priority = "niedrig" | "mittel" | "hoch";

export type DeadlineKind = "gesetzlich" | "gesetzt" | "vertrag" | "eigene";

export interface Deadline {
  id: string;
  title: string;
  dueDate: string;
  kind: DeadlineKind;
  done: boolean;
  note?: string;
  caseId?: string;
  contractId?: string;
}

export type TimelineEventType =
  | "created"
  | "status"
  | "document"
  | "letter"
  | "comment"
  | "deadline"
  | "message_in"
  | "message_out"
  | "note";

export interface TimelineEvent {
  id: string;
  type: TimelineEventType;
  title: string;
  description?: string;
  at: string;
}

export interface CaseComment {
  id: string;
  body: string;
  at: string;
  author: string;
}

export interface LetterDraft {
  id: string;
  title: string;
  recipient: string;
  subject: string;
  body: string;
  createdAt: string;
  sentAt?: string;
}

export interface CaseItem {
  id: string;
  title: string;
  category: CaseCategory;
  company: string;
  description: string;
  purchaseDate?: string;
  amount?: number;
  status: CaseStatus;
  priority: Priority;
  createdAt: string;
  updatedAt: string;
  resolvedAt?: string;
  documentIds: string[];
  deadlines: Deadline[];
  events: TimelineEvent[];
  comments: CaseComment[];
  letters: LetterDraft[];
  /** true = Beispieldaten aus dem Demo-Seed */
  demo?: boolean;
}

export type DocumentKind = "rechnung" | "vertrag" | "kaufbeleg" | "schreiben" | "foto" | "sonstiges";
export type AnalysisStatus = "none" | "pending" | "done";

export interface DocumentFact {
  label: string;
  value: string;
}

export interface DocumentItem {
  id: string;
  name: string;
  kind: DocumentKind;
  mimeType: string;
  size: number;
  uploadedAt: string;
  caseId?: string;
  contractId?: string;
  analysis: {
    status: AnalysisStatus;
    summary?: string;
    facts?: DocumentFact[];
    simulated?: boolean;
  };
  /** Originaldatei konnte lokal nicht gespeichert werden */
  storeFailed?: boolean;
  /** Für die gerenderte Vorschau von Beispieldokumenten */
  preview?: {
    issuer: string;
    title: string;
    lines: { label: string; value: string }[];
    total?: string;
  };
  demo?: boolean;
}

export type ContractCategory =
  | "mobilfunk"
  | "internet"
  | "streaming"
  | "fitness"
  | "versicherung"
  | "energie"
  | "zeitschrift"
  | "sonstiges";

export type ContractStatus = "aktiv" | "gekuendigt" | "beendet";

export interface Contract {
  id: string;
  provider: string;
  name: string;
  category: ContractCategory;
  monthlyCost: number;
  startDate: string;
  /** Mindestlaufzeit in Monaten (0 = keine) */
  minTermMonths: number;
  /** Kündigungsfrist in Monaten */
  noticeMonths: number;
  /** Verlängerung nach Ablauf der Mindestlaufzeit */
  renewal: "monatlich" | "jaehrlich";
  customerNumber?: string;
  status: ContractStatus;
  cancellation?: { requestedAt: string; effectiveDate: string; confirmed: boolean; caseId?: string };
  documentIds: string[];
  demo?: boolean;
}

export type NotificationKind = "frist" | "fall" | "system" | "tarif" | "sicherheit";

export interface AppNotification {
  id: string;
  kind: NotificationKind;
  title: string;
  body: string;
  at: string;
  read: boolean;
  href?: string;
}

export interface Activity {
  id: string;
  icon: "case" | "document" | "letter" | "deadline" | "contract" | "assistant" | "plan" | "status";
  title: string;
  detail?: string;
  at: string;
  href?: string;
}

export type ThemePreference = "light" | "dark" | "system";
export type MotionPreference = "system" | "reduce";
export type Role = "owner" | "member";

export interface FamilyMember {
  id: string;
  name: string;
  email: string;
  status: "eingeladen" | "aktiv";
}

export interface UserProfile {
  firstName: string;
  lastName: string;
  email: string;
  avatarHue: number;
  role: Role;
  plan: PlanId;
  planSince: string;
  /** Geplanter Tarifwechsel zum Periodenende (Downgrade) */
  pendingPlan?: PlanId;
  onboarding: { completed: boolean; goals: string[]; topics: string[] };
  preferences: {
    motion: MotionPreference;
    emailNotifications: boolean;
    pushNotifications: boolean;
    deadlineReminderDays: number;
    weeklySummary: boolean;
    analyticsOptIn: boolean;
    productNews: boolean;
  };
  family: FamilyMember[];
}

export interface Usage {
  periodStart: string;
  analysesUsed: number;
  lettersUsed: number;
  storageBytes: number;
}

export type BadgeId =
  | "erster-sieg"
  | "konami"
  | "logo-liebhaber"
  | "nachteule"
  | "fruehaufsteher"
  | "detektiv"
  | "blaupause"
  | "spielkind"
  | "ordnung";

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  at: string;
  attachments?: { name: string; size: number; documentId?: string }[];
  blocks?: import("@/lib/assistant/types").AssistantBlock[];
  /** Antwort wurde abgebrochen oder ist fehlgeschlagen */
  status?: "stopped" | "error";
}

export interface Conversation {
  id: string;
  title: string;
  scenario?: string;
  facts: Record<string, string>;
  messages: ChatMessage[];
  createdAt: string;
  updatedAt: string;
  savedCaseId?: string;
}

export interface AppState {
  version: number;
  profile: UserProfile;
  cases: CaseItem[];
  documents: DocumentItem[];
  contracts: Contract[];
  notifications: AppNotification[];
  activities: Activity[];
  usage: Usage;
  badges: Partial<Record<BadgeId, string>>;
  conversations: Conversation[];
  flags: {
    celebratedFirstResolve: boolean;
    usageWarnings: string[];
    logoClicks: number;
    /** Bereits erinnerte Fristen als „id@datum“ – verhindert doppelte Hinweise. */
    remindedDeadlines?: string[];
  };
}
