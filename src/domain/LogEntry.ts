import { Schema } from "effect";

export const LogLevel = Schema.Literal("debug", "info", "warn", "error", "fatal");
export type LogLevel = typeof LogLevel.Type;

export class LogEntry extends Schema.Class<LogEntry>("LogEntry")({
  id: Schema.optional(Schema.String),
  timestamp: Schema.DateFromString,
  level: LogLevel,
  message: Schema.String,
  source: Schema.String,
  metadata: Schema.optional(Schema.Record({ key: Schema.String, value: Schema.Unknown })),
}) {}

export class CreateLogEntry extends Schema.Class<CreateLogEntry>("CreateLogEntry")({
  timestamp: Schema.optional(Schema.DateFromString),
  level: LogLevel,
  message: Schema.String,
  source: Schema.String,
  metadata: Schema.optional(Schema.Record({ key: Schema.String, value: Schema.Unknown })),
}) {}

export class LogQuery extends Schema.Class<LogQuery>("LogQuery")({
  from: Schema.optional(Schema.DateFromString),
  to: Schema.optional(Schema.DateFromString),
  level: Schema.optional(LogLevel),
  source: Schema.optional(Schema.String),
  limit: Schema.optional(Schema.Number),
  offset: Schema.optional(Schema.Number),
}) {}
