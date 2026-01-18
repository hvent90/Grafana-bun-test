import { Effect, Layer, Option } from "effect";
import { LogRepository } from "../../src/db/LogRepository.ts";
import type { CreateLogEntry, LogEntry, LogQuery } from "../../src/domain/LogEntry.ts";

// In-memory mock repository for testing
export const createMockLogRepository = () => {
  const logs: LogEntry[] = [];
  let idCounter = 1;

  return {
    layer: Layer.succeed(LogRepository, {
      create: (entry: CreateLogEntry) =>
        Effect.sync(() => {
          const newLog: LogEntry = {
            id: `test-${idCounter++}`,
            timestamp: entry.timestamp ?? new Date(),
            level: entry.level,
            message: entry.message,
            source: entry.source,
            metadata: entry.metadata,
          };
          logs.push(newLog);
          return newLog;
        }),

      findById: (id: string) =>
        Effect.sync(() => {
          const found = logs.find((l) => l.id === id);
          return Option.fromNullable(found);
        }),

      query: (query: LogQuery) =>
        Effect.sync(() => {
          let filtered = [...logs];

          if (query.from) {
            filtered = filtered.filter((l) => l.timestamp >= query.from!);
          }
          if (query.to) {
            filtered = filtered.filter((l) => l.timestamp <= query.to!);
          }
          if (query.level) {
            filtered = filtered.filter((l) => l.level === query.level);
          }
          if (query.source) {
            filtered = filtered.filter((l) => l.source === query.source);
          }

          filtered.sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime());

          const offset = query.offset ?? 0;
          const limit = query.limit ?? 100;

          return filtered.slice(offset, offset + limit);
        }),

      count: (query: LogQuery) =>
        Effect.sync(() => {
          let filtered = [...logs];

          if (query.from) {
            filtered = filtered.filter((l) => l.timestamp >= query.from!);
          }
          if (query.to) {
            filtered = filtered.filter((l) => l.timestamp <= query.to!);
          }
          if (query.level) {
            filtered = filtered.filter((l) => l.level === query.level);
          }
          if (query.source) {
            filtered = filtered.filter((l) => l.source === query.source);
          }

          return filtered.length;
        }),
    }),

    getLogs: () => [...logs],
    clear: () => {
      logs.length = 0;
      idCounter = 1;
    },
  };
};
