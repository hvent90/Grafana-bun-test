import { describe, expect, test } from "bun:test";
import { Schema } from "effect";
import { CreateLogEntry, LogEntry, LogQuery } from "../../src/domain/LogEntry.ts";

describe("LogEntry", () => {
  test("should decode a valid log entry", () => {
    const input = {
      id: "123",
      timestamp: "2024-01-15T10:30:00.000Z",
      level: "info",
      message: "Test message",
      source: "test-service",
      metadata: { key: "value" },
    };

    const result = Schema.decodeUnknownSync(LogEntry)(input);

    expect(result.id).toBe("123");
    expect(result.timestamp).toBeInstanceOf(Date);
    expect(result.level).toBe("info");
    expect(result.message).toBe("Test message");
    expect(result.source).toBe("test-service");
  });

  test("should reject invalid log level", () => {
    const input = {
      timestamp: "2024-01-15T10:30:00.000Z",
      level: "invalid",
      message: "Test message",
      source: "test-service",
    };

    expect(() => Schema.decodeUnknownSync(LogEntry)(input)).toThrow();
  });
});

describe("CreateLogEntry", () => {
  test("should decode a create request with optional timestamp", () => {
    const input = {
      level: "error",
      message: "Something went wrong",
      source: "api-gateway",
    };

    const result = Schema.decodeUnknownSync(CreateLogEntry)(input);

    expect(result.level).toBe("error");
    expect(result.message).toBe("Something went wrong");
    expect(result.timestamp).toBeUndefined();
  });

  test("should decode a create request with timestamp", () => {
    const input = {
      timestamp: "2024-01-15T10:30:00.000Z",
      level: "warn",
      message: "Warning message",
      source: "worker",
    };

    const result = Schema.decodeUnknownSync(CreateLogEntry)(input);

    expect(result.timestamp).toBeInstanceOf(Date);
  });
});

describe("LogQuery", () => {
  test("should decode query with date range", () => {
    const input = {
      from: "2024-01-01T00:00:00.000Z",
      to: "2024-01-31T23:59:59.999Z",
      level: "error",
      limit: 100,
    };

    const result = Schema.decodeUnknownSync(LogQuery)(input);

    expect(result.from).toBeInstanceOf(Date);
    expect(result.to).toBeInstanceOf(Date);
    expect(result.level).toBe("error");
    expect(result.limit).toBe(100);
  });

  test("should decode empty query", () => {
    const result = Schema.decodeUnknownSync(LogQuery)({});

    expect(result.from).toBeUndefined();
    expect(result.to).toBeUndefined();
  });
});
