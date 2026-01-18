import { HttpRouter, HttpServerRequest, HttpServerResponse } from "@effect/platform";
import { Effect, Schema } from "effect";
import { LogRepository } from "../db/LogRepository.ts";
import { CreateLogEntry, LogQuery } from "../domain/LogEntry.ts";
import { grafanaRouter } from "./grafana.ts";

export const apiRouter = HttpRouter.empty.pipe(
  // Health check endpoint
  HttpRouter.get(
    "/health",
    Effect.succeed(HttpServerResponse.json({ status: "ok", timestamp: new Date().toISOString() })),
  ),

  // Create log entry
  HttpRouter.post(
    "/api/logs",
    Effect.gen(function* () {
      const request = yield* HttpServerRequest.HttpServerRequest;
      const body = yield* request.json;

      const entry = yield* Schema.decodeUnknown(CreateLogEntry)(body).pipe(
        Effect.mapError((error) =>
          HttpServerResponse.json(
            { error: "Invalid request body", details: error.message },
            { status: 400 },
          ),
        ),
      );

      const repo = yield* LogRepository;
      const created = yield* repo.create(entry);

      return HttpServerResponse.json(created, { status: 201 });
    }).pipe(
      Effect.catchAll((response) =>
        response instanceof HttpServerResponse.HttpServerResponse
          ? Effect.succeed(response)
          : Effect.succeed(
              HttpServerResponse.json({ error: "Internal server error" }, { status: 500 }),
            ),
      ),
    ),
  ),

  // Query logs
  HttpRouter.get(
    "/api/logs",
    Effect.gen(function* () {
      const request = yield* HttpServerRequest.HttpServerRequest;
      const url = new URL(request.url, "http://localhost");
      const params = Object.fromEntries(url.searchParams.entries());

      const query = yield* Schema.decodeUnknown(LogQuery)(params).pipe(
        Effect.mapError((error) =>
          HttpServerResponse.json(
            { error: "Invalid query parameters", details: error.message },
            { status: 400 },
          ),
        ),
      );

      const repo = yield* LogRepository;
      const logs = yield* repo.query(query);
      const count = yield* repo.count(query);

      return HttpServerResponse.json({
        data: logs,
        total: count,
        limit: query.limit ?? 100,
        offset: query.offset ?? 0,
      });
    }).pipe(
      Effect.catchAll((response) =>
        response instanceof HttpServerResponse.HttpServerResponse
          ? Effect.succeed(response)
          : Effect.succeed(
              HttpServerResponse.json({ error: "Internal server error" }, { status: 500 }),
            ),
      ),
    ),
  ),

  // Get single log by ID
  HttpRouter.get(
    "/api/logs/:id",
    Effect.gen(function* () {
      const params = yield* HttpRouter.params;
      const id = params.id;

      if (!id) {
        return HttpServerResponse.json({ error: "Missing log ID" }, { status: 400 });
      }

      const repo = yield* LogRepository;
      const log = yield* repo.findById(id);

      return log._tag === "Some"
        ? HttpServerResponse.json(log.value)
        : HttpServerResponse.json({ error: "Log not found" }, { status: 404 });
    }).pipe(
      Effect.catchAll(() =>
        Effect.succeed(
          HttpServerResponse.json({ error: "Internal server error" }, { status: 500 }),
        ),
      ),
    ),
  ),

  // Batch create logs (for high-throughput ingestion)
  HttpRouter.post(
    "/api/logs/batch",
    Effect.gen(function* () {
      const request = yield* HttpServerRequest.HttpServerRequest;
      const body = yield* request.json;

      if (!Array.isArray(body)) {
        return HttpServerResponse.json(
          { error: "Expected an array of log entries" },
          { status: 400 },
        );
      }

      const repo = yield* LogRepository;
      const results: Array<{ success: boolean; id?: string; error?: string }> = [];

      for (const item of body) {
        const entryResult = yield* Schema.decodeUnknown(CreateLogEntry)(item).pipe(Effect.either);

        if (entryResult._tag === "Left") {
          results.push({ success: false, error: "Invalid entry format" });
          continue;
        }

        const created = yield* repo.create(entryResult.right).pipe(Effect.either);

        if (created._tag === "Left") {
          results.push({ success: false, error: "Failed to create entry" });
        } else {
          results.push({ success: true, id: created.right.id });
        }
      }

      const successCount = results.filter((r) => r.success).length;

      return HttpServerResponse.json(
        {
          processed: results.length,
          successful: successCount,
          failed: results.length - successCount,
          results,
        },
        { status: successCount === results.length ? 201 : 207 },
      );
    }).pipe(
      Effect.catchAll(() =>
        Effect.succeed(
          HttpServerResponse.json({ error: "Internal server error" }, { status: 500 }),
        ),
      ),
    ),
  ),

  // Mount Grafana routes
  HttpRouter.mount("/", grafanaRouter),
);
