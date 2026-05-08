-- ── Users ──────────────────────────────────────────────────────────────────
IF NOT EXISTS (SELECT 1 FROM sys.objects WHERE object_id = OBJECT_ID(N'dbo.users') AND type = N'U')
BEGIN
  CREATE TABLE dbo.users (
    id              UNIQUEIDENTIFIER NOT NULL PRIMARY KEY DEFAULT NEWSEQUENTIALID(),
    email           NVARCHAR(320)    NOT NULL,
    display_name    NVARCHAR(120)    NULL,
    password_hash   NVARCHAR(MAX)    NOT NULL,
    role            NVARCHAR(32)     NOT NULL DEFAULT N'user',
    created_at      DATETIME2(0)     NOT NULL DEFAULT SYSUTCDATETIME(),
    last_login_at   DATETIME2(0)     NULL,
    CONSTRAINT UQ_users_email CHECK (email LIKE '%@%'),
    CONSTRAINT CK_users_role CHECK (role IN ('user', 'admin'))
  );
  CREATE UNIQUE INDEX UQ_users_email ON dbo.users(email);
END;
GO

-- ── User Settings ───────────────────────────────────────────────────────────
IF NOT EXISTS (SELECT 1 FROM sys.objects WHERE object_id = OBJECT_ID(N'dbo.user_settings') AND type = N'U')
BEGIN
  CREATE TABLE dbo.user_settings (
    user_id               UNIQUEIDENTIFIER NOT NULL PRIMARY KEY,
    auto_tech_stack       BIT              NOT NULL DEFAULT 1,
    cache_insights        BIT              NOT NULL DEFAULT 1,
    lean_recommendations  BIT              NOT NULL DEFAULT 0,
    ensemble_mode         BIT              NOT NULL DEFAULT 1,
    dark_animations       BIT              NOT NULL DEFAULT 1,
    auto_save_history     BIT              NOT NULL DEFAULT 1,
    updated_at            DATETIME2(0)     NOT NULL DEFAULT SYSUTCDATETIME(),
    CONSTRAINT FK_user_settings_user FOREIGN KEY (user_id) REFERENCES dbo.users(id) ON DELETE CASCADE
  );
END;
GO

-- ── Startup Projects ────────────────────────────────────────────────────────
IF NOT EXISTS (SELECT 1 FROM sys.objects WHERE object_id = OBJECT_ID(N'dbo.startup_projects') AND type = N'U')
BEGIN
  CREATE TABLE dbo.startup_projects (
    id UNIQUEIDENTIFIER NOT NULL PRIMARY KEY DEFAULT NEWSEQUENTIALID(),
    owner_id UNIQUEIDENTIFIER NULL,
    name NVARCHAR(220) NOT NULL,
    one_liner NVARCHAR(MAX) NOT NULL,
    audience NVARCHAR(250) NOT NULL,
    revenue_potential NVARCHAR(20) NOT NULL,
    profile_snapshot NVARCHAR(MAX) NOT NULL,
    startup_snapshot NVARCHAR(MAX) NOT NULL,
    created_at DATETIME2(0) NOT NULL DEFAULT SYSUTCDATETIME(),
    updated_at DATETIME2(0) NOT NULL DEFAULT SYSUTCDATETIME(),
    CONSTRAINT CK_startup_projects_revenue_potential CHECK (revenue_potential IN ('low', 'medium', 'high')),
    CONSTRAINT CK_startup_projects_profile_is_json CHECK (ISJSON(profile_snapshot) = 1),
    CONSTRAINT CK_startup_projects_startup_is_json CHECK (ISJSON(startup_snapshot) = 1)
  );
END;
GO

IF NOT EXISTS (SELECT 1 FROM sys.objects WHERE object_id = OBJECT_ID(N'dbo.project_history') AND type = N'U')
BEGIN
  CREATE TABLE dbo.project_history (
    id UNIQUEIDENTIFIER NOT NULL PRIMARY KEY DEFAULT NEWSEQUENTIALID(),
    project_id UNIQUEIDENTIFIER NOT NULL,
    owner_id UNIQUEIDENTIFIER NULL,
    project_name NVARCHAR(220) NULL,
    event_type NVARCHAR(64) NOT NULL,
    title NVARCHAR(220) NOT NULL,
    detail NVARCHAR(MAX) NULL,
    payload NVARCHAR(MAX) NOT NULL DEFAULT N'{}',
    created_at DATETIME2(0) NOT NULL DEFAULT SYSUTCDATETIME(),
    CONSTRAINT FK_project_history_project FOREIGN KEY (project_id) REFERENCES dbo.startup_projects(id) ON DELETE CASCADE,
    CONSTRAINT CK_project_history_event_type CHECK (
      event_type IN (
        'startup-generated',
        'roadmap-generated',
        'validation-generated',
        'marketing-generated',
        'tech-stack-generated',
        'execution-plan-generated',
        'project-saved'
      )
    ),
    CONSTRAINT CK_project_history_payload_is_json CHECK (ISJSON(payload) = 1)
  );
END;
GO

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_startup_projects_owner_created' AND object_id = OBJECT_ID('dbo.startup_projects'))
BEGIN
  CREATE INDEX IX_startup_projects_owner_created ON dbo.startup_projects(owner_id, created_at DESC);
END;
GO

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_project_history_owner_created' AND object_id = OBJECT_ID('dbo.project_history'))
BEGIN
  CREATE INDEX IX_project_history_owner_created ON dbo.project_history(owner_id, created_at DESC);
END;
GO

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_project_history_project_created' AND object_id = OBJECT_ID('dbo.project_history'))
BEGIN
  CREATE INDEX IX_project_history_project_created ON dbo.project_history(project_id, created_at DESC);
END;
GO

CREATE OR ALTER TRIGGER dbo.TR_startup_projects_updated_at
ON dbo.startup_projects
AFTER UPDATE
AS
BEGIN
  SET NOCOUNT ON;

  UPDATE p
  SET updated_at = SYSUTCDATETIME()
  FROM dbo.startup_projects p
  INNER JOIN inserted i ON p.id = i.id;
END;
GO

CREATE OR ALTER TRIGGER dbo.TR_user_settings_updated_at
ON dbo.user_settings
AFTER UPDATE
AS
BEGIN
  SET NOCOUNT ON;

  UPDATE s
  SET updated_at = SYSUTCDATETIME()
  FROM dbo.user_settings s
  INNER JOIN inserted i ON s.user_id = i.user_id;
END;
GO