const { loadEnvConfig } = require("@next/env");
const sql = require("mssql/msnodesqlv8");

async function main() {
  loadEnvConfig(process.cwd(), false, { info: () => {}, error: console.error });

  const connectionString = process.env.DATABASE_URL;
  console.log("hasDatabaseUrl", Boolean(connectionString));
  console.log("databaseUrlPrefix", String(connectionString || "").slice(0, 40));
  console.log("databaseUrlLength", String(connectionString || "").length);
  console.log("databaseUrlJson", JSON.stringify(connectionString));

  const started = Date.now();
  const pool = await new sql.ConnectionPool({
    connectionString,
    options: {
      trustedConnection: true,
    },
    driver: "msnodesqlv8",
  }).connect();

  const connected = Date.now();
  const result = await pool.request().query("SELECT DB_NAME() AS dbname, COUNT(1) AS projectCount FROM dbo.startup_projects");
  const queried = Date.now();

  console.log("connectMs", connected - started);
  console.log("queryMs", queried - connected);
  console.log("result", result.recordset[0]);

  await pool.close();
}

main().catch((error) => {
  console.error("failed", error);
  process.exit(1);
});
