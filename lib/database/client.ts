import { neon } from "@neondatabase/serverless";

export class SqlClientError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "SqlClientError";
  }
}

export type Row = Record<string, unknown>;
// Typed SQL tag function — always returns Row[]
export type SqlTag = (strings: TemplateStringsArray, ...values: unknown[]) => Promise<Row[]>;

type GlobalSqlState = {
  _neonFn?: SqlTag | null;
};

const g = globalThis as typeof globalThis & GlobalSqlState;

function readDatabaseUrl(): string {
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) {
    throw new SqlClientError(
      "DATABASE_URL is missing. Configure a PostgreSQL (Neon) connection string in .env.local."
    );
  }
  return databaseUrl;
}

export function getSql(): SqlTag {
  if (!g._neonFn) {
    g._neonFn = neon(readDatabaseUrl()) as unknown as SqlTag;
  }
  return g._neonFn;
}
