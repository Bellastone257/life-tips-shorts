import { appendFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";

/** Ids of messages already handled, so a message is never triaged or drafted twice. */
export class ProcessedStore {
  private readonly path: string;
  private readonly ids: string[];
  private readonly set: Set<string>;
  private static readonly MAX = 5000;

  constructor(path: string) {
    this.path = path;
    this.ids = existsSync(path) ? (JSON.parse(readFileSync(path, "utf8")) as string[]) : [];
    this.set = new Set(this.ids);
  }

  has(id: string): boolean {
    return this.set.has(id);
  }

  add(id: string): void {
    if (this.set.has(id)) return;
    this.ids.push(id);
    this.set.add(id);
    while (this.ids.length > ProcessedStore.MAX) this.set.delete(this.ids.shift()!);
    mkdirSync(dirname(this.path), { recursive: true });
    writeFileSync(this.path, JSON.stringify(this.ids));
  }
}

/** One JSON line per handled message: what was decided and done. No email bodies. */
export class AuditLog {
  private readonly path: string;

  constructor(path: string) {
    this.path = path;
  }

  write(entry: Record<string, unknown>): void {
    mkdirSync(dirname(this.path), { recursive: true });
    appendFileSync(this.path, `${JSON.stringify({ at: new Date().toISOString(), ...entry })}\n`);
  }
}
