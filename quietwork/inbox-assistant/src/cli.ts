import { parseArgs } from "node:util";
import { join } from "node:path";
import { loadConfig, type ClientConfig } from "./config.ts";
import { runOnce } from "./pipeline.ts";
import { GmailProvider } from "./providers/gmail.ts";
import { OutlookProvider } from "./providers/outlook.ts";
import { AuditLog, ProcessedStore } from "./state.ts";
import { ClaudeTriager } from "./triage.ts";
import type { MailProvider } from "./types.ts";

const USAGE = `Usage: node src/cli.ts run --config clients/<client>.json [--limit 20] [--dry-run]

  --config   Client config file (see clients/example-agency.json)
  --limit    Most messages to handle in this run (default 20)
  --dry-run  Triage and print only: no labels, no drafts, nothing marked processed`;

function makeProvider(cfg: ClientConfig): MailProvider {
  const processedLabel = `${cfg.labelPrefix}/Processed`;
  if (cfg.provider.type === "gmail") {
    return new GmailProvider({ user: cfg.provider.user, processedLabel, lookbackDays: cfg.lookbackDays });
  }
  return new OutlookProvider({
    mailbox: cfg.provider.mailbox,
    tenantId: cfg.provider.tenantId,
    processedLabel,
    lookbackDays: cfg.lookbackDays,
  });
}

async function main(): Promise<number> {
  const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: {
      config: { type: "string" },
      limit: { type: "string", default: "20" },
      "dry-run": { type: "boolean", default: false },
    },
  });
  if (positionals[0] !== "run" || !values.config) {
    console.error(USAGE);
    return 2;
  }
  const limit = Number.parseInt(values.limit, 10);
  if (!Number.isInteger(limit) || limit < 1 || limit > 100) {
    console.error("--limit must be a whole number from 1 to 100");
    return 2;
  }

  const cfg = loadConfig(values.config);
  const dryRun = values["dry-run"];
  const results = await runOnce(
    cfg,
    makeProvider(cfg),
    new ClaudeTriager(cfg),
    new ProcessedStore(join("state", `${cfg.clientId}.json`)),
    new AuditLog(join("logs", `${cfg.clientId}.jsonl`)),
    { limit, dryRun },
  );

  for (const r of results) {
    const head = `${r.email.subject || "(no subject)"} — ${r.email.from}`;
    if (r.error) {
      console.log(`ERROR  ${head}\n       ${r.error}`);
    } else if (r.triage) {
      const t = r.triage;
      const flags = [t.urgency === "high" ? "URGENT" : "", t.sensitive ? "SENSITIVE" : ""].filter(Boolean).join(" ");
      console.log(`${t.category.padEnd(26)} ${flags.padEnd(16)} ${head}\n       ${t.summary}`);
      if (r.draftId) console.log(`       draft saved (${r.draftId})`);
      else if (dryRun && t.needs_reply && t.reply_draft) console.log(`       would draft:\n${t.reply_draft.replace(/^/gm, "         ")}`);
    }
  }
  const errors = results.filter((r) => r.error).length;
  const drafts = results.filter((r) => r.draftId).length;
  console.log(`\n${results.length} handled, ${drafts} drafts saved, ${errors} errors${dryRun ? " (dry run: nothing changed)" : ""}`);
  return errors > 0 ? 1 : 0;
}

main().then(
  (code) => process.exit(code),
  (err: unknown) => {
    console.error(err instanceof Error ? err.message : err);
    process.exit(1);
  },
);
