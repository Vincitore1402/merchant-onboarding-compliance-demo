CREATE TABLE IF NOT EXISTS merchants (
  id uuid PRIMARY KEY,
  external_id varchar(64) NOT NULL,
  legal_name varchar(255) NOT NULL,
  country varchar(2) NOT NULL,
  status varchar(32) NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS merchants_external_id_idx ON merchants (external_id);
CREATE INDEX IF NOT EXISTS merchants_status_idx ON merchants (status);
CREATE INDEX IF NOT EXISTS merchants_created_at_idx ON merchants (created_at);

CREATE TABLE IF NOT EXISTS onboarding_checks (
  id uuid PRIMARY KEY,
  merchant_id uuid NOT NULL REFERENCES merchants(id) ON DELETE CASCADE,
  ruleset_version varchar(32) NOT NULL,
  result varchar(32) NOT NULL,
  reason text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS onboarding_checks_merchant_id_idx ON onboarding_checks (merchant_id);
CREATE INDEX IF NOT EXISTS onboarding_checks_created_at_idx ON onboarding_checks (created_at);

CREATE TABLE IF NOT EXISTS audit_logs (
  id uuid PRIMARY KEY,
  merchant_id uuid NOT NULL REFERENCES merchants(id) ON DELETE CASCADE,
  action varchar(64) NOT NULL,
  actor varchar(128) NOT NULL,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS audit_logs_merchant_id_idx ON audit_logs (merchant_id);
CREATE INDEX IF NOT EXISTS audit_logs_action_idx ON audit_logs (action);
CREATE INDEX IF NOT EXISTS audit_logs_created_at_idx ON audit_logs (created_at);
