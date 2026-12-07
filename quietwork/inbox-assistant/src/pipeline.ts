import type { ClientConfig } from "./config.ts";
import type { AuditLog, ProcessedStore } from "./state.ts";
import type { InboxEmail, MailProvider, Triage, Triager } from "./types.ts";

export interface RunOptions {
  limit: number;
  dryRun: boolean;
}

export interface RunResult {
  email: InboxEmail;
  triage?: Triage;
  labels: string[];
  draftId?: string;
  error?: string;
}

const CATEGORY_LABELS: Record<Triage["category"], string> = {
  client_request: "Client request",
  new_lead: "New lead",
  billing_admin: "Billing-admin",
  scheduling: "Scheduling",
  internal: "Internal",
  newsletter_or_notification: "Newsletter",
  spam: "Spam",
  other: "Other",
};

export function labelsFor(cfg: ClientConfig, t: Triage): string[] {
  const p = cfg.labelPrefix;
  const labels = [`${p}/Processed`, `${p}/${CATEGORY_LABELS[t.category]}`];
  if (t.urgency === "high") labels.push(`${p}/Urgent`);
  if (t.sensitive) labels.push(`${p}/Needs review`);
  return labels;
}

export function shouldDraft(cfg: ClientConfig, t: Triage): boolean {
  return t.needs_reply && t.reply_draft.trim() !== "" && cfg.draftCategories.includes(t.category);
}

export function withSignature(cfg: ClientConfig, t: Triage): string {
  const note = t.sensitive
    ? "[Quietwork: sensitive topic — check every word before sending, and remove this line.]\n\n"
    : "";
  return `${note}${t.reply_draft.trim()}\n\n${cfg.signature}`;
}

/**
 * Triage new mail, label it, and save draft replies. Nothing is ever sent:
 * a person at the agency reviews each draft in their own mailbox.
 */
export async function runOnce(
  cfg: ClientConfig,
  provider: MailProvider,
  triager: Triager,
  store: ProcessedStore,
  audit: AuditLog,
  opts: RunOptions,
): Promise<RunResult[]> {
  const emails = await provider.listNew(opts.limit);
  const results: RunResult[] = [];

  for (const email of emails) {
    if (store.has(email.id)) continue;
    const result: RunResult = { email, labels: [] };
    results.push(result);
    try {
      const t = await triager.triage(email);
      result.triage = t;
      result.labels = labelsFor(cfg, t);

      if (!opts.dryRun) {
        if (shouldDraft(cfg, t)) result.draftId = await provider.createDraftReply(email, withSignature(cfg, t));
        await provider.addLabels(email, result.labels);
        store.add(email.id);
      }

      audit.write({
        client: cfg.clientId,
        dryRun: opts.dryRun,
        messageId: email.id,
        from: email.from,
        subject: email.subject,
        category: t.category,
        urgency: t.urgency,
        sensitive: t.sensitive,
        needsReply: t.needs_reply,
        drafted: Boolean(result.draftId),
        labels: result.labels,
        summary: t.summary,
        reason: t.reason,
      });
    } catch (err) {
      // Not marked processed, so the next run tries this message again.
      result.error = err instanceof Error ? err.message : String(err);
      audit.write({ client: cfg.clientId, messageId: email.id, subject: email.subject, error: result.error });
    }
  }
  return results;
}
