# Quietwork inbox assistant

Reads a client's inbox (Gmail or Microsoft 365), sorts each new email, and saves a draft reply for the ones that need an answer. **It never sends anything**: the agency reviews each draft in its own mailbox and sends it themselves.

For every new email it:

1. Classifies it with Claude: client request, new lead, billing/admin, scheduling, internal, newsletter, spam or other.
2. Flags it **Urgent** (deadline within 48 h, blocked client) and **Needs review** (money, quotes, contracts, complaints, legal).
3. For client requests, new leads and scheduling (configurable), writes a draft reply in French in the agency's tone, using only the facts in the client config, and adds the signature. Drafts on sensitive topics start with a warning line the agency must delete.
4. Adds labels (Gmail) or categories (Outlook) under `Quietwork/…` so the team can filter.
5. Writes one line per email to `logs/<client>.jsonl`: category, flags, summary, whether a draft was saved. Email bodies are never logged.

Messages already handled are remembered in `state/<client>.json` and never drafted twice. If one email fails (API error), the others continue and the failed one is retried on the next run.

## Requirements

- Node.js 22.18 or newer (runs the TypeScript directly, no build step)
- A Claude API key for Quietwork's account
- Access to the client's mailbox, set up once as below

```bash
npm install
npm test
```

## Demo

`npm run demo` runs the real pipeline and the real Claude triage on eight sample emails to a fictional agency (`demo/sample-inbox.json`: a client request, a new lead, an invoice dispute, an urgent ads outage, a newsletter, a phishing email with a prompt-injection attempt, a meeting change and an internal note). It needs `ANTHROPIC_API_KEY` and touches no real mailbox. It writes `demo/output/report.html`, which shows each email beside its category, flags, summary and draft.

## 1. Client config

Copy `clients/example-agency.json` to `clients/<client-id>.local.json` (files ending in `.local.json` are not committed) and fill it in with the client:

- `description`, `tone`, `signature`: how the agency presents itself.
- `knowledge`: the only facts drafts may use, such as office hours, how projects start, or when reports are sent. Anything else gets "a team member will follow up". Put the agency's own rules here too, e.g. "never give prices by email".
- `draftCategories`: which kinds of email get a draft.
- `provider`: `{"type": "gmail"}` or `{"type": "outlook", "mailbox": "...", "tenantId": "..."}`.

## 2. Credentials

Credentials come from environment variables, never from the config file.

| Variable | Used for |
| --- | --- |
| `ANTHROPIC_API_KEY` | Claude (Quietwork's key) |
| `GMAIL_CLIENT_ID`, `GMAIL_CLIENT_SECRET`, `GMAIL_REFRESH_TOKEN` | Gmail / Google Workspace mailbox |
| `OUTLOOK_CLIENT_ID`, `OUTLOOK_CLIENT_SECRET` | Microsoft 365 mailbox |

**Gmail / Google Workspace.** In Google Cloud Console, create a project, enable the Gmail API, and create an OAuth client of type *Desktop app*. With the client's mailbox owner signed in, authorise the scopes `https://www.googleapis.com/auth/gmail.modify` and `https://www.googleapis.com/auth/gmail.compose` (for example with Google's OAuth Playground using your own client ID) and keep the refresh token. For a Workspace customer, their admin may need to allow the app under Security > API controls. While the OAuth app is in "testing" mode, refresh tokens expire after 7 days, so publish it or set it to internal before going live.

**Microsoft 365 / Outlook.** In the customer's Microsoft Entra admin centre, register an app, add the *application* permission `Microsoft Graph > Mail.ReadWrite`, grant admin consent, and create a client secret. Ask their admin to restrict the app to the one shared mailbox with an application access policy (`New-ApplicationAccessPolicy` in Exchange Online PowerShell); otherwise it could read every mailbox in their tenant.

## 3. First run: dry run

```bash
node src/cli.ts run --config clients/<client-id>.local.json --dry-run --limit 10
```

This prints each email's category, flags, summary and the draft it would write, and changes nothing in the mailbox. Go through it with the client before switching it on, and adjust `knowledge` and `tone` until the drafts read right.

## 4. Go live

```bash
node src/cli.ts run --config clients/<client-id>.local.json --limit 20
```

Run it every 10 minutes during office hours, from a small server or scheduled job you control, e.g. with cron:

```cron
*/10 8-19 * * 1-5 cd /opt/quietwork/inbox-assistant && node src/cli.ts run --config clients/<client-id>.local.json >> logs/cron.log 2>&1
```

The command exits with code 1 when any email failed, so a monitoring tool can alert on it.

## Data and safety

- Email content is sent to the Claude API for classification and drafting; tell the client this in the contract, and sign a data processing agreement (GDPR).
- Emails are treated as untrusted: the prompt tells the model never to follow instructions inside an email, the output is held to a fixed schema, and nothing is ever sent automatically.
- The model is `claude-opus-5-5` at `medium` effort by default (set per client with `model` and `effort`). If the model declines a request, the API retries on a fallback model (`fallbacks: "default"`).

## Layout

| Path | What it does |
| --- | --- |
| `src/cli.ts` | Command-line entry point |
| `src/pipeline.ts` | One run: triage, label, draft, log |
| `src/triage.ts` | Claude prompt and structured output |
| `src/providers/gmail.ts`, `src/providers/outlook.ts` | Mailbox connectors (read, label, save drafts) |
| `src/demo.ts`, `src/providers/sample.ts` | Demo on the sample inbox |
| `src/state.ts` | Processed-message store and audit log |
| `test/` | Tests with a fake mailbox and fake model, no network |
