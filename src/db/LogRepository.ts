import { Context, Effect, Layer, Option, Schema } from "effect";
import { SqlClient, SqlResolver } from "@effect/sql";
import type { CreateLogEntry, LogEntry, LogQuery } from "../domain/LogEntry.ts";

export interface LogRow {
  id: string;
  timestamp: Date;
  level: string;
  message: string;
  source: string;
  metadata: Record<string, unknown>;
  created_at: Date;
}

export class LogRepository extends Context.Tag("LogRepository")<
  LogRepository,
  {
    readonly create: (entry: CreateLogEntry) => Effect.Effect<LogEntry>;
    readonly findById: (id: string) => Effect.Effect<Option.Option<LogEntry>>;
    readonly query: (query: LogQuery) => Effect.Effect<ReadonlyArray<LogEntry>>;
    readonly count: (query: LogQuery) => Effect.Effect<number>;
  }
>() {}

const rowToLogEntry = (row: LogRow): LogEntry => ({
  id: row.id,
  timestamp: row.timestamp,
  level: row.level as LogEntry["level"],
  message: row.message,
  source: row.source,
  metadata: row.metadata,
});

export const LogRepositoryLive = Layer.effect(
  LogRepository,
  Effect.gen(function* () {
    const sql = yield* SqlClient.SqlClient;

    return {
      create: (entry) =>
        Effect.gen(function* () {
          const timestamp = entry.timestamp ?? new Date();
          const metadata = entry.metadata ?? {};

          const result = yield* sql<LogRow>`
            INSERT INTO logs (timestamp, level, message, source, metadata)
            VALUES (${timestamp}, ${entry.level}, ${entry.message}, ${entry.source}, ${JSON.stringify(metadata)}::jsonb)
            RETURNING id, timestamp, level, message, source, metadata, created_at
          `;

          const row = result[0];
          if (!row) {
            return yield* Effect.die(new Error("Failed to insert log entry"));
          }

          return rowToLogEntry(row);
        }),

      findById: (id) =>
        Effect.gen(function* () {
          const result = yield* sql<LogRow>`
            SELECT id, timestamp, level, message, source, metadata, created_at
            FROM logs
            WHERE id = ${id}::uuid
          `;

          return Option.fromNullable(result[0]).pipe(Option.map(rowToLogEntry));
        }),

      query: (query) =>
        Effect.gen(function* () {
          const limit = query.limit ?? 100;
          const offset = query.offset ?? 0;

          // Build dynamic query based on filters
          const conditions: string[] = [];
          const values: unknown[] = [];
          let paramIndex = 1;

          if (query.from) {
            conditions.push(`timestamp >= $${paramIndex}::timestamptz`);
            values.push(query.from.toISOString());
            paramIndex++;
          }

          if (query.to) {
            conditions.push(`timestamp <= $${paramIndex}::timestamptz`);
            values.push(query.to.toISOString());
            paramIndex++;
          }

          if (query.level) {
            conditions.push(`level = $${paramIndex}`);
            values.push(query.level);
            paramIndex++;
          }

          if (query.source) {
            conditions.push(`source = $${paramIndex}`);
            values.push(query.source);
            paramIndex++;
          }

          const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";

          values.push(limit, offset);
          const limitParam = paramIndex++;
          const offsetParam = paramIndex;

          const queryStr = `
            SELECT id, timestamp, level, message, source, metadata, created_at
            FROM logs
            ${whereClause}
            ORDER BY timestamp DESC
            LIMIT $${limitParam} OFFSET $${offsetParam}
          `;

          const result = yield* sql.unsafe<LogRow>(queryStr, values);

          return result.map(rowToLogEntry);
        }),

      count: (query) =>
        Effect.gen(function* () {
          const conditions: string[] = [];
          const values: unknown[] = [];
          let paramIndex = 1;

          if (query.from) {
            conditions.push(`timestamp >= $${paramIndex}::timestamptz`);
            values.push(query.from.toISOString());
            paramIndex++;
          }

          if (query.to) {
            conditions.push(`timestamp <= $${paramIndex}::timestamptz`);
            values.push(query.to.toISOString());
            paramIndex++;
          }

          if (query.level) {
            conditions.push(`level = $${paramIndex}`);
            values.push(query.level);
            paramIndex++;
          }

          if (query.source) {
            conditions.push(`source = $${paramIndex}`);
            values.push(query.source);
            paramIndex++;
          }

          const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";

          const queryStr = `SELECT COUNT(*)::int as count FROM logs ${whereClause}`;

          const result = yield* sql.unsafe<{ count: number }>(queryStr, values);

          return result[0]?.count ?? 0;
        }),
    };
  }),
);
