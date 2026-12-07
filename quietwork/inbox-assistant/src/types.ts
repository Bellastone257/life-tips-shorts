/** A message as the pipeline sees it, whichever mailbox it came from. */
export interface InboxEmail {
  id: string;
  threadId: string;
  from: string;
  to: string;
  subject: string;
  date: string;
  /** RFC 822 Message-ID, used to thread the draft reply. */
  messageIdHeader: string;
  references: string;
  body: string;
}

export const CATEGORIES = [
  "client_request",
  "new_lead",
  "billing_admin",
  "scheduling",
  "internal",
  "newsletter_or_notification",
  "spam",
  "other",
] as const;
export type Category = (typeof CATEGORIES)[number];

export interface Triage {
  category: Category;
  urgency: "high" | "normal" | "low";
  /** One sentence for the agency team. */
  summary: string;
  needs_reply: boolean;
  /** Money, contracts, complaints, legal or anything the agency must decide itself. */
  sensitive: boolean;
  /** Draft reply body (no signature), or "" when no reply is needed. */
  reply_draft: string;
  /** Short reason for the category, for the audit log. */
  reason: string;
}

/** What every mailbox connector must do. Nothing here sends email. */
export interface MailProvider {
  readonly name: string;
  listNew(limit: number): Promise<InboxEmail[]>;
  createDraftReply(email: InboxEmail, body: string): Promise<string>;
  addLabels(email: InboxEmail, labels: string[]): Promise<void>;
}

export interface Triager {
  triage(email: InboxEmail): Promise<Triage>;
}
