import { readFileSync } from "node:fs";
import type { InboxEmail, MailProvider } from "../types.ts";

interface SampleEmail {
  id: string;
  from: string;
  subject: string;
  date: string;
  body: string;
}

/** A mailbox read from a JSON file, for demos. Drafts and labels are kept in memory. */
export class SampleProvider implements MailProvider {
  readonly name = "sample";
  readonly drafts = new Map<string, string>();
  readonly labels = new Map<string, string[]>();
  private readonly emails: InboxEmail[];

  constructor(path: string, to = "hello@exemple-studio.example") {
    const raw = JSON.parse(readFileSync(path, "utf8")) as SampleEmail[];
    this.emails = raw.map((e) => ({
      ...e,
      threadId: e.id,
      to,
      messageIdHeader: `<${e.id}@sample.example>`,
      references: "",
    }));
  }

  async listNew(limit: number): Promise<InboxEmail[]> {
    return this.emails.slice(0, limit);
  }

  async createDraftReply(email: InboxEmail, body: string): Promise<string> {
    this.drafts.set(email.id, body);
    return `draft-${email.id}`;
  }

  async addLabels(email: InboxEmail, labels: string[]): Promise<void> {
    this.labels.set(email.id, [...(this.labels.get(email.id) ?? []), ...labels]);
  }
}
