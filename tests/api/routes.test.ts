import { describe, expect, test } from "bun:test";
import { Effect } from "effect";
import { apiRouter } from "../../src/api/routes.ts";
import { createMockLogRepository } from "../helpers/testLayers.ts";
import { LogRepository } from "../../src/db/LogRepository.ts";

// Test mock repository directly
describe("Mock LogRepository", () => {
  test("should create log entries", async () => {
    const mock = createMockLogRepository();

    const entry = {
      level: "info" as const,
      message: "Test message",
      source: "test-service",
    };

    const result = await Effect.runPromise(
      LogRepository.pipe(
        Effect.flatMap((repo) => repo.create(entry)),
        Effect.provide(mock.layer),
      ),
    );

    expect(result.id).toBeDefined();
    expect(result.level).toBe("info");
    expect(result.message).toBe("Test message");
    expect(mock.getLogs()).toHaveLength(1);
  });

  test("should find log by id", async () => {
    const mock = createMockLogRepository();

    const entry = {
      level: "error" as const,
      message: "Error occurred",
      source: "api",
    };

    const created = await Effect.runPromise(
      LogRepository.pipe(
        Effect.flatMap((repo) => repo.create(entry)),
        Effect.provide(mock.layer),
      ),
    );

    const found = await Effect.runPromise(
      LogRepository.pipe(
        Effect.flatMap((repo) => repo.findById(created.id!)),
        Effect.provide(mock.layer),
      ),
    );

    expect(found._tag).toBe("Some");
    if (found._tag === "Some") {
      expect(found.value.message).toBe("Error occurred");
    }
  });

  test("should query logs with filters", async () => {
    const mock = createMockLogRepository();

    // Create multiple logs
    await Effect.runPromise(
      LogRepository.pipe(
        Effect.flatMap((repo) =>
          Effect.all([
            repo.create({ level: "info", message: "Info 1", source: "svc1" }),
            repo.create({ level: "error", message: "Error 1", source: "svc2" }),
            repo.create({ level: "info", message: "Info 2", source: "svc1" }),
          ]),
        ),
        Effect.provide(mock.layer),
      ),
    );

    // Query by level
    const errors = await Effect.runPromise(
      LogRepository.pipe(
        Effect.flatMap((repo) => repo.query({ level: "error" })),
        Effect.provide(mock.layer),
      ),
    );

    expect(errors).toHaveLength(1);
    expect(errors[0]?.level).toBe("error");
  });

  test("should count logs", async () => {
    const mock = createMockLogRepository();

    await Effect.runPromise(
      LogRepository.pipe(
        Effect.flatMap((repo) =>
          Effect.all([
            repo.create({ level: "info", message: "Info 1", source: "svc1" }),
            repo.create({ level: "error", message: "Error 1", source: "svc2" }),
          ]),
        ),
        Effect.provide(mock.layer),
      ),
    );

    const total = await Effect.runPromise(
      LogRepository.pipe(
        Effect.flatMap((repo) => repo.count({})),
        Effect.provide(mock.layer),
      ),
    );

    const errorCount = await Effect.runPromise(
      LogRepository.pipe(
        Effect.flatMap((repo) => repo.count({ level: "error" })),
        Effect.provide(mock.layer),
      ),
    );

    expect(total).toBe(2);
    expect(errorCount).toBe(1);
  });
});

// Test that modules compile without errors
describe("API Router", () => {
  test("should compile without errors", () => {
    expect(apiRouter).toBeDefined();
  });

  test("grafanaRouter should be importable", async () => {
    const { grafanaRouter } = await import("../../src/api/grafana.ts");
    expect(grafanaRouter).toBeDefined();
  });
});

describe("Database config", () => {
  test("should be importable", async () => {
    const { PgClientLive, DatabaseConfig } = await import("../../src/db/config.ts");
    expect(PgClientLive).toBeDefined();
    expect(DatabaseConfig).toBeDefined();
  });
});
