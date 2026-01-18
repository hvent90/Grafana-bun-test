import { Effect, Layer, Console } from "effect";
import { SqlClient } from "@effect/sql";
import { PgClientLive } from "./config.ts";

const createLogsTable = `
CREATE TABLE IF NOT EXISTS logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  timestamp TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  level VARCHAR(10) NOT NULL CHECK (level IN ('debug', 'info', 'warn', 'error', 'fatal')),
  message TEXT NOT NULL,
  source VARCHAR(255) NOT NULL,
  metadata JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Index for time-range queries (Grafana's primary query pattern)
CREATE INDEX IF NOT EXISTS idx_logs_timestamp ON logs (timestamp DESC);

-- Index for filtering by level
CREATE INDEX IF NOT EXISTS idx_logs_level ON logs (level);

-- Index for filtering by source
CREATE INDEX IF NOT EXISTS idx_logs_source ON logs (source);

-- Composite index for common query patterns
CREATE INDEX IF NOT EXISTS idx_logs_timestamp_level ON logs (timestamp DESC, level);
`;

const migrate = Effect.gen(function* () {
  const sql = yield* SqlClient.SqlClient;

  yield* Console.log("Running migrations...");

  yield* sql.unsafe(createLogsTable);

  yield* Console.log("Migrations completed successfully!");
});

const program = migrate.pipe(Effect.provide(PgClientLive));

Effect.runPromise(program).catch(console.error);
