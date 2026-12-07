import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { loadConfig } from "./config.ts";
import { runOnce, type RunResult } from "./pipeline.ts";
import { SampleProvider } from "./providers/sample.ts";
import { AuditLog, ProcessedStore } from "./state.ts";
import { ClaudeTriager } from "./triage.ts";

/**
 * Runs the real pipeline and the real Claude triage on the sample inbox in
 * demo/sample-inbox.json, then writes demo/output/report.html showing each email
 * beside what Quietwork did with it. Needs ANTHROPIC_API_KEY.
 */
const esc = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

const CATEGORY_NAMES: Record<string, string> = {
  client_request: "Client request",
  new_lead: "New lead",
  billing_admin: "Billing",
  scheduling: "Scheduling",
  internal: "Internal",
  newsletter_or_notification: "Newsletter",
  spam: "Spam",
  other: "Other",
};

function card(r: RunResult, draft: string | undefined): string {
  const e = r.email;
  const t = r.triage;
  const chips = t
    ? [
        `<span class="chip c-${esc(t.category)}">${esc(CATEGORY_NAMES[t.category] ?? t.category)}</span>`,
        t.urgency === "high" ? `<span class="chip urgent">Urgent</span>` : "",
        t.sensitive ? `<span class="chip review">Needs review</span>` : "",
      ].join("")
    : `<span class="chip urgent">Error</span>`;
  const result = r.error
    ? `<p class="err">${esc(r.error)}</p>`
    : `<p class="summary">${esc(t!.summary)}</p>
       ${draft ? `<div class="draft"><div class="dlabel">Draft saved in the mailbox, not sent</div><pre>${esc(draft)}</pre></div>` : `<p class="nodraft">No reply drafted${t!.needs_reply ? " (category not set to draft)" : ""}.</p>`}`;
  return `<article class="mail">
  <div class="orig">
    <div class="meta"><b>${esc(e.from)}</b><span>${esc(e.date)}</span></div>
    <h3>${esc(e.subject)}</h3>
    <pre>${esc(e.body)}</pre>
  </div>
  <div class="qw"><div class="chips">${chips}</div>${result}</div>
</article>`;
}

function report(results: RunResult[], drafts: Map<string, string>, agency: string, model: string): string {
  const n = (f: (r: RunResult) => boolean) => results.filter(f).length;
  const stats = [
    [results.length, "emails read"],
    [drafts.size, "drafts written"],
    [n((r) => r.triage?.urgency === "high"), "flagged urgent"],
    [n((r) => Boolean(r.triage?.sensitive)), "held for review"],
  ];
  return `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Quietwork inbox demo</title>
<meta name="claude:search" content="A demo report of the Quietwork inbox assistant run on a sample marketing-agency inbox. Each sample email is shown beside its category, urgency and review flags, a one-line summary and the draft reply saved for a person to review. Looks like a two-column mail review board.">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter+Tight:wght@300;500&family=Inter:wght@400;500;600&display=swap">
<style>
/* VOICE: calm proof of work — the night shift's report on the morning inbox.
   IDEA: a mail review board: the email as received on the left, Quietwork's handling on the right.
   PICTURE: the board itself, eight real rows, chips in category colours, drafts set like paper notes.
   COLOUR and TYPE: Quietwork plum-black, white ink, rose accent, dusk support; Inter Tight 300 + Inter.
   LAYOUT: title + four figures, then the board; stacks to one column under 760px. */
:root{color-scheme:dark;--bg:#1a0f1f;--bg2:#24152b;--line:#3a2742;--ink:#fff;--mut:#c9bcd3;--rose:#ff8fa3;--dusk:#8f7aa8}
*{box-sizing:border-box;min-width:0}
body{margin:0;background:var(--bg);color:var(--ink);font:16px/1.55 Inter,system-ui,sans-serif;overflow-x:clip}
.wrap{max-width:1240px;margin:0 auto;padding:clamp(24px,4vw,56px) max(5vw,16px)}
h1{font:300 clamp(32px,4.6vw,52px)/1.05 "Inter Tight",sans-serif;margin:0;text-wrap:balance}
.lede{color:var(--mut);max-width:62ch;margin:14px 0 28px}
.stats{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:12px;margin-bottom:36px}
.stat{border:1px solid var(--line);border-radius:16px;padding:16px 18px;background:var(--bg2)}
.stat b{display:block;font:300 40px/1 "Inter Tight",sans-serif;color:var(--rose)}
.stat span{color:var(--mut);font-size:14px}
.mail{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);border:1px solid var(--line);border-radius:18px;overflow:hidden;margin-bottom:16px}
.orig{padding:18px 20px;background:var(--bg2)}
.qw{padding:18px 20px;border-left:1px solid var(--line)}
.meta{display:flex;flex-wrap:wrap;justify-content:space-between;gap:4px 12px;font-size:14px;color:var(--mut)}
.meta b{color:var(--ink);font-weight:500;overflow-wrap:anywhere}
h3{font:500 18px/1.3 "Inter Tight",sans-serif;margin:8px 0}
pre{white-space:pre-wrap;overflow-wrap:anywhere;font:15px/1.5 Inter,sans-serif;margin:0;color:var(--mut)}
.chips{display:flex;flex-wrap:wrap;gap:6px;margin-bottom:10px}
.chip{font-size:13px;padding:3px 10px;border-radius:999px;background:#33203b;color:var(--mut);white-space:nowrap}
.c-client_request{background:#2b2a4a;color:#cfd0ff}.c-new_lead{background:#1f3a33;color:#b8f5d0}
.c-billing_admin{background:#3d3420;color:#f9dca4}.c-scheduling{background:#203445;color:#b9dcf7}
.c-spam{background:#3a2020;color:#ffb3b3}
.chip.urgent{background:var(--rose);color:#2a0d16;font-weight:600}.chip.review{background:#4a2433;color:#ffd0d9}
.summary{margin:0 0 12px}
.draft{background:#f7f2ea;color:#241a1f;border-radius:12px;padding:14px 16px}
.draft pre{color:#241a1f}
.dlabel{font-size:13px;color:#6b5a63;margin-bottom:6px}
.nodraft{color:var(--mut);font-size:15px;margin:0}.err{color:var(--rose)}
.foot{color:var(--mut);font-size:14px;margin-top:28px}
@media(max-width:760px){.mail{grid-template-columns:minmax(0,1fr)}.qw{border-left:0;border-top:1px solid var(--line)}}
</style></head><body><main class="wrap">
<h1>Monday morning inbox, handled.</h1>
<p class="lede">The Quietwork inbox assistant ran on a sample inbox for ${esc(agency)}, a fictional Paris agency. Every result below is the assistant's actual output from ${esc(model)}; the emails are samples written for the demo. Nothing is ever sent: drafts wait in the mailbox for the team.</p>
<div class="stats">${stats.map(([v, l]) => `<div class="stat"><b>${v}</b><span>${l}</span></div>`).join("")}</div>
${results.map((r) => card(r, drafts.get(r.email.id))).join("\n")}
<p class="foot">Generated ${esc(new Date().toISOString().slice(0, 16).replace("T", " "))} UTC by quietwork/inbox-assistant (npm run demo).</p>
</main></body></html>`;
}

async function main(): Promise<void> {
  if (!process.env.ANTHROPIC_API_KEY) {
    throw new Error("ANTHROPIC_API_KEY is not set. The demo calls the real Claude API; set the key and run it again.");
  }
  const cfg = loadConfig("clients/example-agency.json");
  const provider = new SampleProvider("demo/sample-inbox.json");
  const outDir = join("demo", "output");
  // Start clean each time, so every run triages the whole sample inbox again.
  rmSync(outDir, { recursive: true, force: true });
  mkdirSync(outDir, { recursive: true });
  const results = await runOnce(
    cfg,
    provider,
    new ClaudeTriager(cfg),
    new ProcessedStore(join(outDir, "state.json")),
    new AuditLog(join(outDir, "audit.jsonl")),
    { limit: 50, dryRun: false },
  );
  writeFileSync(join(outDir, "results.json"), JSON.stringify({ results, drafts: Object.fromEntries(provider.drafts) }, null, 2));
  writeFileSync(join(outDir, "report.html"), report(results, provider.drafts, cfg.agencyName, cfg.model));
  const errors = results.filter((r) => r.error);
  console.log(
    `${results.length - errors.length} of ${results.length} emails triaged, ${provider.drafts.size} drafts, ${errors.length} errors. Report: ${join(outDir, "report.html")}`,
  );
  for (const r of errors) console.log(`  ${r.email.id}: ${r.error}`);
  if (errors.length) process.exitCode = 1;
}

main().catch((err: unknown) => {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
});
