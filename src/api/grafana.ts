import { HttpRouter, HttpServerRequest, HttpServerResponse } from "@effect/platform";
import { Effect } from "effect";
import { LogRepository } from "../db/LogRepository.ts";

// Grafana SimpleJSON compatible endpoints
// These are optional since PostgreSQL data source is primary,
// but useful for custom visualizations

export const grafanaRouter = HttpRouter.empty.pipe(
  // Test connection endpoint (required by SimpleJSON)
  HttpRouter.get("/grafana", Effect.succeed(HttpServerResponse.empty({ status: 200 }))),

  // Search endpoint - returns available metrics/targets
  HttpRouter.post(
    "/grafana/search",
    Effect.gen(function* () {
      const targets = ["logs_count", "logs_by_level", "logs_by_source", "error_rate"];
      return HttpServerResponse.json(targets);
    }),
  ),

  // Query endpoint - returns time-series data
  HttpRouter.post(
    "/grafana/query",
    Effect.gen(function* () {
      const request = yield* HttpServerRequest.HttpServerRequest;
      const body = (yield* request.json) as {
        range?: { from: string; to: string };
        targets?: Array<{ target: string }>;
        maxDataPoints?: number;
      };

      const repo = yield* LogRepository;

      const from = body.range?.from ? new Date(body.range.from) : new Date(Date.now() - 3600000);
      const to = body.range?.to ? new Date(body.range.to) : new Date();

      const results: Array<{
        target: string;
        datapoints: Array<[number, number]>;
      }> = [];

      for (const target of body.targets ?? []) {
        switch (target.target) {
          case "logs_count": {
            const count = yield* repo.count({ from, to });
            results.push({
              target: "logs_count",
              datapoints: [[count, to.getTime()]],
            });
            break;
          }
          case "error_rate": {
            const totalCount = yield* repo.count({ from, to });
            const errorCount = yield* repo.count({ from, to, level: "error" });
            const rate = totalCount > 0 ? (errorCount / totalCount) * 100 : 0;
            results.push({
              target: "error_rate",
              datapoints: [[rate, to.getTime()]],
            });
            break;
          }
          default: {
            results.push({
              target: target.target,
              datapoints: [],
            });
          }
        }
      }

      return HttpServerResponse.json(results);
    }).pipe(
      Effect.catchAll(() =>
        Effect.succeed(HttpServerResponse.json({ error: "Query failed" }, { status: 500 })),
      ),
    ),
  ),

  // Annotations endpoint (optional)
  HttpRouter.post(
    "/grafana/annotations",
    Effect.gen(function* () {
      const request = yield* HttpServerRequest.HttpServerRequest;
      const body = (yield* request.json) as {
        range?: { from: string; to: string };
        annotation?: { query: string };
      };

      const repo = yield* LogRepository;

      const from = body.range?.from ? new Date(body.range.from) : new Date(Date.now() - 3600000);
      const to = body.range?.to ? new Date(body.range.to) : new Date();

      const logs = yield* repo.query({
        from,
        to,
        level: "error",
        limit: 100,
      });

      const annotations = logs.map((log) => ({
        annotation: body.annotation,
        time: new Date(log.timestamp).getTime(),
        title: `[${log.level?.toUpperCase()}] ${log.source}`,
        text: log.message,
        tags: [log.level, log.source],
      }));

      return HttpServerResponse.json(annotations);
    }).pipe(Effect.catchAll(() => Effect.succeed(HttpServerResponse.json([], { status: 200 })))),
  ),
);
