import { readFileSync } from "node:fs";
import { z } from "zod";
import { CATEGORIES } from "./types.ts";

/** One customer mailbox: who the agency is, how it writes, and what to draft. */
export const ClientConfigSchema = z.object({
  clientId: z.string().regex(/^[a-z0-9-]+$/, "lowercase letters, digits and hyphens"),
  agencyName: z.string().min(1),
  /** What the agency does, in a few sentences. */
  description: z.string().min(1),
  /** Language the drafts are written in, e.g. "French". */
  replyLanguage: z.string().default("French"),
  /** e.g. "warm, concise, vouvoiement". */
  tone: z.string().default("warm, concise, professional; use vous"),
  signature: z.string().min(1),
  /** Facts the drafts may rely on: services, hours, process. Nothing else may be promised. */
  knowledge: z.array(z.string()).default([]),
  /** Categories that get a draft reply. Others are only labelled. */
  draftCategories: z.array(z.enum(CATEGORIES)).default(["client_request", "new_lead", "scheduling"]),
  provider: z.discriminatedUnion("type", [
    z.object({ type: z.literal("gmail"), user: z.string().default("me") }),
    z.object({ type: z.literal("outlook"), mailbox: z.string().email(), tenantId: z.string().min(1) }),
  ]),
  labelPrefix: z.string().default("Quietwork"),
  /** Only look at mail from the last N days. */
  lookbackDays: z.number().int().positive().default(7),
  model: z.string().default("claude-opus-5-5"),
  effort: z.enum(["low", "medium", "high", "xhigh", "max"]).default("medium"),
});
export type ClientConfig = z.infer<typeof ClientConfigSchema>;

export function loadConfig(path: string): ClientConfig {
  const raw: unknown = JSON.parse(readFileSync(path, "utf8"));
  return ClientConfigSchema.parse(raw);
}

export function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`Missing environment variable ${name}`);
  return value;
}
