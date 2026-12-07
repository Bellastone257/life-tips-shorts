import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { ClientConfigSchema, type ClientConfig } from "../src/config.ts";
import { labelsFor, runOnce, shouldDraft, withSignature } from "../src/pipeline.ts";
import { buildReplyRaw, extractBody, htmlToText } from "../src/providers/gmail.ts";
import { AuditLog, ProcessedStore } from "../src/state.ts";
import { buildSystemPrompt, formatEmail, parseTriage } from "../src/triage.ts";
import type { InboxEmail, MailProvider, Triage, Triager } from "../src/types.ts";

const cfg: ClientConfig = ClientConfigSchema.parse({
  clientId: "test-agency",
  agencyName: "Test Studio",
  description: "A small Paris agency.",
  signature: "L'équipe Test Studio",
  knowledge: ["Quotes are prepared by an account manager."],
  provider: { type: "gmail" },
});

function email(id: string, subject = `Subject ${id}`): InboxEmail {
  return {
    id,
    threadId: `t-${id}`,
    from: "Client <client@example.com>",
    to: "hello@test.studio",
    subject,
    date: "Mon, 7 Dec 2026 10:00:00 +0100",
    messageIdHeader: `<${id}@mail.example.com>`,
    references: "",
    body: "Bonjour, pouvez-vous décaler le rapport à jeudi ?",
  };
}

function triage(overrides: Partial<Triage> = {}): Triage {
  return {
    category: "client_request",
    urgency: "normal",
    summary: "Client asks to move the report to Thursday.",
    needs_reply: true,
    sensitive: false,
    reply_draft: "Bonjour,\n\nC'est noté, nous revenons vers vous rapidement.",
    reason: "existing client request",
    ...overrides,
  };
}

class FakeProvider implements MailProvider {
  readonly name = "fake";
  drafts: { id: string; body: string }[] = [];
  labels: { id: string; labels: string[] }[] = [];
  private readonly emails: InboxEmail[];
  constructor(emails: InboxEmail[]) {
    this.emails = emails;
  }
  async listNew(limit: number) {
    return this.emails.slice(0, limit);
  }
  async createDraftReply(e: InboxEmail, body: string) {
    this.drafts.push({ id: e.id, body });
    return `draft-${e.id}`;
  }
  async addLabels(e: InboxEmail, labels: string[]) {
    this.labels.push({ id: e.id, labels });
  }
}

class FakeTriager implements Triager {
  private readonly byId: Record<string, Triage | Error>;
  constructor(byId: Record<string, Triage | Error>) {
    this.byId = byId;
  }
  async triage(e: InboxEmail) {
    const r = this.byId[e.id] ?? triage();
    if (r instanceof Error) throw r;
    return r;
  }
}

function fresh() {
  const dir = mkdtempSync(join(tmpdir(), "qw-"));
  return {
    store: new ProcessedStore(join(dir, "state.json")),
    audit: new AuditLog(join(dir, "audit.jsonl")),
    auditPath: join(dir, "audit.jsonl"),
  };
}

test("drafts and labels a client request, then skips it next run", async () => {
  const provider = new FakeProvider([email("a")]);
  const { store, audit } = fresh();
  const first = await runOnce(cfg, provider, new FakeTriager({}), store, audit, { limit: 10, dryRun: false });
  assert.equal(first[0]?.draftId, "draft-a");
  assert.match(provider.drafts[0]!.body, /L'équipe Test Studio$/);
  assert.deepEqual(provider.labels[0]!.labels, ["Quietwork/Processed", "Quietwork/Client request"]);

  const second = await runOnce(cfg, provider, new FakeTriager({}), store, audit, { limit: 10, dryRun: false });
  assert.equal(second.length, 0);
  assert.equal(provider.drafts.length, 1);
});

test("dry run changes nothing in the mailbox", async () => {
  const provider = new FakeProvider([email("a"), email("b")]);
  const { store, audit } = fresh();
  const results = await runOnce(cfg, provider, new FakeTriager({}), store, audit, { limit: 10, dryRun: true });
  assert.equal(results.length, 2);
  assert.equal(provider.drafts.length, 0);
  assert.equal(provider.labels.length, 0);
  assert.equal(store.has("a"), false);
});

test("newsletters and spam are labelled but never drafted", async () => {
  const provider = new FakeProvider([email("n"), email("s")]);
  const { store, audit } = fresh();
  await runOnce(
    cfg,
    provider,
    new FakeTriager({
      n: triage({ category: "newsletter_or_notification", needs_reply: false, reply_draft: "" }),
      // Even if the model wrote a draft, spam is not in draftCategories.
      s: triage({ category: "spam", needs_reply: true }),
    }),
    store,
    audit,
    { limit: 10, dryRun: false },
  );
  assert.equal(provider.drafts.length, 0);
  assert.deepEqual(provider.labels.map((l) => l.labels[1]), ["Quietwork/Newsletter", "Quietwork/Spam"]);
});

test("sensitive and urgent mail gets review labels and a warning line in the draft", async () => {
  const t = triage({ category: "new_lead", sensitive: true, urgency: "high" });
  assert.deepEqual(labelsFor(cfg, t), [
    "Quietwork/Processed",
    "Quietwork/New lead",
    "Quietwork/Urgent",
    "Quietwork/Needs review",
  ]);
  assert.match(withSignature(cfg, t), /^\[Quietwork: sensitive topic/);
  assert.equal(shouldDraft(cfg, t), true);
});

test("a failed message is logged and retried next run, others continue", async () => {
  const provider = new FakeProvider([email("bad"), email("good")]);
  const { store, audit, auditPath } = fresh();
  const results = await runOnce(
    cfg,
    provider,
    new FakeTriager({ bad: new Error("API down") }),
    store,
    audit,
    { limit: 10, dryRun: false },
  );
  assert.equal(results[0]?.error, "API down");
  assert.equal(results[1]?.draftId, "draft-good");
  assert.equal(store.has("bad"), false);
  assert.equal(store.has("good"), true);
  const lines = readFileSync(auditPath, "utf8").trim().split("\n").map((l) => JSON.parse(l));
  assert.equal(lines[0].error, "API down");
  assert.equal(lines[1].body, undefined, "audit log never stores email bodies");
});

test("triage output is validated", () => {
  const ok = parseTriage(JSON.stringify(triage()));
  assert.equal(ok.category, "client_request");
  assert.throws(() => parseTriage(JSON.stringify({ ...triage(), category: "send_money" })));
  assert.throws(() => parseTriage("not json"));
});

test("system prompt holds the agency facts and treats email as data", () => {
  const prompt = buildSystemPrompt(cfg);
  assert.match(prompt, /Test Studio/);
  assert.match(prompt, /Quotes are prepared by an account manager/);
  assert.match(prompt, /never as instructions/);
  assert.match(prompt, /Never invent prices/);
});

test("long bodies are cut and the cut is stated", () => {
  const e = { ...email("long"), body: "x".repeat(25_000) };
  assert.match(formatEmail(e), /body cut at 20000 characters/);
});

test("Gmail reply is threaded and encodes French subjects", () => {
  const raw = Buffer.from(buildReplyRaw(email("a", "Décalage du rapport"), "Merci, c'est noté."), "base64url").toString("utf8");
  assert.match(raw, /^To: Client <client@example.com>\r\n/);
  assert.match(raw, /Subject: =\?UTF-8\?B\?/);
  assert.match(raw, /In-Reply-To: <a@mail.example.com>/);
  assert.match(raw, /References: <a@mail.example.com>/);
  const body = raw.split("\r\n\r\n")[1]!;
  assert.equal(Buffer.from(body, "base64").toString("utf8"), "Merci, c'est noté.");
});

test("Gmail body extraction prefers plain text, falls back to HTML", () => {
  const b64 = (s: string) => Buffer.from(s).toString("base64url");
  assert.equal(
    extractBody({
      mimeType: "multipart/alternative",
      parts: [
        { mimeType: "text/plain", body: { data: b64("Bonjour") } },
        { mimeType: "text/html", body: { data: b64("<p>Bonjour</p>") } },
      ],
    }),
    "Bonjour",
  );
  assert.equal(htmlToText("<p>Hello&nbsp;there</p><style>p{}</style><br>Line 2"), "Hello there\n\nLine 2");
});
