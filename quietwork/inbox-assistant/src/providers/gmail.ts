import { google, type gmail_v1 } from "googleapis";
import { requireEnv } from "../config.ts";
import type { InboxEmail, MailProvider } from "../types.ts";

type Part = gmail_v1.Schema$MessagePart;

function decodeBase64Url(data: string): string {
  return Buffer.from(data.replace(/-/g, "+").replace(/_/g, "/"), "base64").toString("utf8");
}

export function htmlToText(html: string): string {
  return html
    .replace(/<(script|style)[\s\S]*?<\/\1>/gi, "")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/(p|div|li|tr|h\d)>/gi, "\n")
    .replace(/<[^>]+>/g, "")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

/** Plain text of a message: the text/plain part if any, else the HTML part as text. */
export function extractBody(part: Part | undefined): string {
  if (!part) return "";
  const find = (p: Part, mime: string): string | undefined => {
    if (p.mimeType === mime && p.body?.data) return decodeBase64Url(p.body.data);
    for (const child of p.parts ?? []) {
      const found = find(child, mime);
      if (found !== undefined) return found;
    }
    return undefined;
  };
  const plain = find(part, "text/plain");
  if (plain !== undefined) return plain.trim();
  const html = find(part, "text/html");
  return html !== undefined ? htmlToText(html) : "";
}

/** RFC 2047 encoding for a header value that may hold non-ASCII text. */
function encodeHeader(value: string): string {
  return /^[\x20-\x7e]*$/.test(value) ? value : `=?UTF-8?B?${Buffer.from(value, "utf8").toString("base64")}?=`;
}

/** Builds the raw RFC 822 reply Gmail expects for a draft, base64url-encoded. */
export function buildReplyRaw(email: InboxEmail, body: string): string {
  const subject = /^re:/i.test(email.subject) ? email.subject : `Re: ${email.subject}`;
  const references = [email.references, email.messageIdHeader].filter(Boolean).join(" ");
  const lines = [
    `To: ${email.from}`,
    `Subject: ${encodeHeader(subject)}`,
    ...(email.messageIdHeader ? [`In-Reply-To: ${email.messageIdHeader}`] : []),
    ...(references ? [`References: ${references}`] : []),
    "MIME-Version: 1.0",
    "Content-Type: text/plain; charset=UTF-8",
    "Content-Transfer-Encoding: base64",
    "",
    Buffer.from(body, "utf8").toString("base64"),
  ];
  return Buffer.from(lines.join("\r\n"), "utf8").toString("base64url");
}

export class GmailProvider implements MailProvider {
  readonly name = "gmail";
  private readonly gmail: gmail_v1.Gmail;
  private readonly user: string;
  private readonly processedLabel: string;
  private readonly lookbackDays: number;
  private labelIds: Map<string, string> | undefined;

  constructor(opts: { user: string; processedLabel: string; lookbackDays: number }) {
    const auth = new google.auth.OAuth2(requireEnv("GMAIL_CLIENT_ID"), requireEnv("GMAIL_CLIENT_SECRET"));
    auth.setCredentials({ refresh_token: requireEnv("GMAIL_REFRESH_TOKEN") });
    this.gmail = google.gmail({ version: "v1", auth });
    this.user = opts.user;
    this.processedLabel = opts.processedLabel;
    this.lookbackDays = opts.lookbackDays;
  }

  async listNew(limit: number): Promise<InboxEmail[]> {
    const list = await this.gmail.users.messages.list({
      userId: this.user,
      maxResults: limit,
      // Gmail search writes a nested label "A/B" as "a-b". The local state file is the
      // real guard against processing a message twice; this only saves API calls.
      q: `in:inbox newer_than:${this.lookbackDays}d -label:${this.processedLabel.toLowerCase().replace(/[\s/]+/g, "-")}`,
    });
    const emails: InboxEmail[] = [];
    for (const { id } of list.data.messages ?? []) {
      if (!id) continue;
      const msg = await this.gmail.users.messages.get({ userId: this.user, id, format: "full" });
      const headers = new Map(
        (msg.data.payload?.headers ?? []).map((h) => [(h.name ?? "").toLowerCase(), h.value ?? ""]),
      );
      emails.push({
        id,
        threadId: msg.data.threadId ?? id,
        from: headers.get("reply-to") || headers.get("from") || "",
        to: headers.get("to") ?? "",
        subject: headers.get("subject") ?? "",
        date: headers.get("date") ?? "",
        messageIdHeader: headers.get("message-id") ?? "",
        references: headers.get("references") ?? "",
        body: extractBody(msg.data.payload),
      });
    }
    return emails;
  }

  async createDraftReply(email: InboxEmail, body: string): Promise<string> {
    const draft = await this.gmail.users.drafts.create({
      userId: this.user,
      requestBody: { message: { raw: buildReplyRaw(email, body), threadId: email.threadId } },
    });
    return draft.data.id ?? "";
  }

  async addLabels(email: InboxEmail, labels: string[]): Promise<void> {
    const ids = await Promise.all(labels.map((l) => this.labelId(l)));
    await this.gmail.users.messages.modify({
      userId: this.user,
      id: email.id,
      requestBody: { addLabelIds: ids },
    });
  }

  private async labelId(name: string): Promise<string> {
    if (!this.labelIds) {
      const res = await this.gmail.users.labels.list({ userId: this.user });
      this.labelIds = new Map((res.data.labels ?? []).map((l) => [l.name ?? "", l.id ?? ""]));
    }
    const existing = this.labelIds.get(name);
    if (existing) return existing;
    const created = await this.gmail.users.labels.create({
      userId: this.user,
      requestBody: { name, labelListVisibility: "labelShow", messageListVisibility: "show" },
    });
    const id = created.data.id ?? "";
    this.labelIds.set(name, id);
    return id;
  }
}
