const sql = require("mssql/msnodesqlv8");

async function main() {
  const connectionString =
    process.env.DATABASE_URL ||
    "Driver={ODBC Driver 17 for SQL Server};Server=(localdb)\\MSSQLLocalDB;Database=Ai-startup-dev-pro;Trusted_Connection=Yes;TrustServerCertificate=Yes;";

  const pool = await new sql.ConnectionPool({
    connectionString,
    options: {
      trustedConnection: true,
    },
    driver: "msnodesqlv8",
  }).connect();

  const profile = {
    interests: "finance",
    skills: "accounting",
    audience: "startups",
    budget: 5000,
    experienceLevel: "Intermediate",
  };

  const startup = {
    startupName: "Test Ledger AI",
    oneLiner: "AI bookkeeping copilot",
    problem: "early-stage startups struggle with real-time financial visibility",
    solution: "automated bookkeeping and forecasting insights",
    businessModel: "subscription",
    mvpFeatures: ["auto categorization", "cashflow alerts"],
    revenuePotential: "high",
  };

  try {
    const projectInsert = await pool
      .request()
      .input("ownerId", sql.UniqueIdentifier, null)
      .input("name", sql.NVarChar(220), startup.startupName)
      .input("oneLiner", sql.NVarChar(sql.MAX), startup.oneLiner)
      .input("audience", sql.NVarChar(250), profile.audience)
      .input("revenuePotential", sql.NVarChar(20), startup.revenuePotential)
      .input("profileSnapshot", sql.NVarChar(sql.MAX), JSON.stringify(profile))
      .input("startupSnapshot", sql.NVarChar(sql.MAX), JSON.stringify(startup))
      .query(`
        INSERT INTO startup_projects (
          owner_id,
          name,
          one_liner,
          audience,
          revenue_potential,
          profile_snapshot,
          startup_snapshot
        )
        OUTPUT inserted.id, inserted.name
        VALUES (
          @ownerId,
          @name,
          @oneLiner,
          @audience,
          @revenuePotential,
          @profileSnapshot,
          @startupSnapshot
        );
      `);

    const projectId = projectInsert.recordset[0].id;

    await pool
      .request()
      .input("ownerId", sql.UniqueIdentifier, null)
      .input("projectId", sql.UniqueIdentifier, projectId)
      .input("projectName", sql.NVarChar(220), startup.startupName)
      .input("eventType", sql.NVarChar(64), "startup-generated")
      .input("title", sql.NVarChar(220), "Startup generated")
      .input("detail", sql.NVarChar(sql.MAX), "Smoketest save")
      .input("payload", sql.NVarChar(sql.MAX), JSON.stringify({ source: "smoketest" }))
      .query(`
        INSERT INTO project_history (
          project_id,
          owner_id,
          project_name,
          event_type,
          title,
          detail,
          payload
        )
        VALUES (
          @projectId,
          @ownerId,
          @projectName,
          @eventType,
          @title,
          @detail,
          @payload
        );
      `);

    const counts = await pool.request().query(`
      SELECT
        (SELECT COUNT(1) FROM dbo.startup_projects) AS projectsCount,
        (SELECT COUNT(1) FROM dbo.project_history) AS historyCount;
    `);

    console.log("smoketest ok", { projectId, ...counts.recordset[0] });
  } finally {
    await pool.close();
  }
}

main().catch((error) => {
  console.error("smoketest failed", error);
  process.exit(1);
});
