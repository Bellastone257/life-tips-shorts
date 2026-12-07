import { requireEnv } from "../config.ts";
import type { InboxEmail, MailProvider } from "../types.ts";

const GRAPH = "https://graph.microsoft.com/v1.0";

interface GraphMessage {
  id: string;
  conversationId?: string;
  subject?: string;
  receivedDateTime?: string;
  internetMessageId?: string;
  categories?: string[];
  from?: { emailAddress?: { name?: string; address?: string } };
  replyTo?: { emailAddress?: { name?: string; address?: string } }[];
  toRecipients?: { emailAddress?: { address?: string } }[];
  body?: { contentType?: string; content?: string };
}

function formatAddress(a?: { name?: string; address?: string }): string {
  if (!a?.address) return "";
  return a.name ? `${a.name} <${a.address}>` : a.address;
}

/**
 * Microsoft 365 mailbox through Microsoft Graph, using an app registration with the
 * application permission Mail.ReadWrite (client credentials). Ask the customer's admin
 * to limit the app to this one mailbox with an application access policy.
 */
export class OutlookProvider implements MailProvider {
  readonly name = "outlook";
  private readonly mailbox: string;
  private readonly tenantId: string;
  private readonly processedLabel: string;
  private readonly lookbackDays: number;
  private token: { value: string; expiresAt: number } | undefined;

  constructor(opts: { mailbox: string; tenantId: string; processedLabel: string; lookbackDays: number }) {
    this.mailbox = opts.mailbox;
    this.tenantId = opts.tenantId;
    this.processedLabel = opts.processedLabel;
    this.lookbackDays = opts.lookbackDays;
  }

  private async accessToken(): Promise<string> {
    if (this.token && Date.now() < this.token.expiresAt - 60_000) return this.token.value;
    const res = await fetch(`https://login.microsoftonline.com/${this.tenantId}/oauth2/v2.0/token`, {
      method: "POST",
      body: new URLSearchParams({
        grant_type: "client_credentials",
        client_id: requireEnv("OUTLOOK_CLIENT_ID"),
        client_secret: requireEnv("OUTLOOK_CLIENT_SECRET"),
        scope: "https://graph.microsoft.com/.default",
      }),
    });
    if (!res.ok) throw new Error(`Microsoft sign-in failed: ${res.status} ${await res.text()}`);
    const data = (await res.json()) as { access_token: string; expires_in: number };
    this.token = { value: data.access_token, expiresAt: Date.now() + data.expires_in * 1000 };
    return data.access_token;
  }

  private async graph<T>(path: string, init: RequestInit = {}): Promise<T> {
    const res = await fetch(`${GRAPH}/users/${encodeURIComponent(this.mailbox)}${path}`, {
      ...init,
      headers: {
        Authorization: `Bearer ${await this.accessToken()}`,
        "Content-Type": "application/json",
        Prefer: 'outlook.body-content-type="text"',
        ...init.headers,
      },
    });
    if (!res.ok) throw new Error(`Graph ${init.method ?? "GET"} ${path} failed: ${res.status} ${await res.text()}`);
    return (res.status === 204 ? undefined : await res.json()) as T;
  }

  async listNew(limit: number): Promise<InboxEmail[]> {
    const since = new Date(Date.now() - this.lookbackDays * 86_400_000).toISOString();
    const select = "id,conversationId,subject,receivedDateTime,internetMessageId,categories,from,replyTo,toRecipients,body";
    // Fetch a few extra, since already-processed messages are filtered out here.
    const data = await this.graph<{ value: GraphMessage[] }>(
      `/mailFolders/inbox/messages?$top=${Math.min(limit * 3, 100)}&$select=${select}` +
        `&$filter=receivedDateTime ge ${since}&$orderby=receivedDateTime desc`,
    );
    return data.value
      .filter((m) => !(m.categories ?? []).includes(this.processedLabel))
      .slice(0, limit)
      .map((m) => ({
        id: m.id,
        threadId: m.conversationId ?? m.id,
        from: formatAddress(m.replyTo?.[0]?.emailAddress) || formatAddress(m.from?.emailAddress),
        to: (m.toRecipients ?? []).map((r) => r.emailAddress?.address ?? "").join(", "),
        subject: m.subject ?? "",
        date: m.receivedDateTime ?? "",
        messageIdHeader: m.internetMessageId ?? "",
        references: "",
        body: (m.body?.content ?? "").trim(),
      }));
  }

  async createDraftReply(email: InboxEmail, body: string): Promise<string> {
    // createReply makes a draft in Drafts, threaded and quoting the original; it is not sent.
    const draft = await this.graph<{ id: string }>(`/messages/${email.id}/createReply`, {
      method: "POST",
      body: JSON.stringify({ comment: body }),
    });
    return draft.id;
  }

  async addLabels(email: InboxEmail, labels: string[]): Promise<void> {
    const current = await this.graph<{ categories?: string[] }>(`/messages/${email.id}?$select=categories`);
    const categories = [...new Set([...(current.categories ?? []), ...labels])];
    await this.graph(`/messages/${email.id}`, { method: "PATCH", body: JSON.stringify({ categories }) });
  }
}
