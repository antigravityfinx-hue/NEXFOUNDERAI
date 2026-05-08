import sql from "mssql";

export class SqlClientError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "SqlClientError";
  }
}

type GlobalSqlState = {
  poolPromise?: Promise<sql.ConnectionPool> | null;
};

const globalSqlState = globalThis as typeof globalThis & GlobalSqlState;

if (typeof globalSqlState.poolPromise === "undefined") {
  globalSqlState.poolPromise = null;
}

function readDatabaseUrl(): string {
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) {
    throw new SqlClientError("DATABASE_URL is missing. Configure a SQL Server connection string in .env.local.");
  }
  return databaseUrl;
}

/**
 * Parses a SQL Server connection string or ADO.NET-style string into mssql config.
 * Supports:
 *   - ADO.NET: Server=...;Database=...;User Id=...;Password=...;
 *   - URI:     sqlserver://user:pass@host:port/database
 */
function parseConnectionConfig(connectionString: string): sql.config {
  // ADO.NET format: key=value;key=value
  if (!connectionString.startsWith("sqlserver://") && connectionString.includes("=")) {
    const parts: Record<string, string> = {};
    connectionString.split(";").forEach((seg) => {
      const eq = seg.indexOf("=");
      if (eq > 0) {
        parts[seg.slice(0, eq).trim().toLowerCase()] = seg.slice(eq + 1).trim();
      }
    });
    const server = parts["server"] || parts["data source"] || "localhost";
    const [host, port] = server.includes(",") ? server.split(",") : [server, "1433"];
    const user = parts["user id"] || parts["uid"];
    const password = parts["password"] || parts["pwd"];
    const database = parts["database"] || parts["initial catalog"] || "master";
    const encrypt = (parts["encrypt"] || "true").toLowerCase() !== "false";
    const trustServerCertificate = (parts["trustservercertificate"] || "false").toLowerCase() === "true";
    return {
      server: host.replace(/^\/\//, ""),
      port: parseInt(port ?? "1433", 10),
      database,
      ...(user && password ? { user, password } : {}),
      options: { encrypt, trustServerCertificate },
    };
  }
  // URI format
  const url = new URL(connectionString);
  return {
    server: url.hostname,
    port: url.port ? parseInt(url.port, 10) : 1433,
    database: url.pathname.replace(/^\//, ""),
    user: url.username || undefined,
    password: url.password || undefined,
    options: { encrypt: true, trustServerCertificate: false },
  };
}

export async function getSqlPool(): Promise<sql.ConnectionPool> {
  if (!globalSqlState.poolPromise) {
    const connectionString = readDatabaseUrl();
    const config = parseConnectionConfig(connectionString);

    globalSqlState.poolPromise = new sql.ConnectionPool(config)
      .connect()
      .catch((error: unknown) => {
        globalSqlState.poolPromise = null;
        throw error;
      });
  }

  return globalSqlState.poolPromise;
}