import { HttpServer } from "@effect/platform";
import { BunHttpServer, BunRuntime } from "@effect/platform-bun";
import { Config, Effect, Layer, Console } from "effect";
import { apiRouter } from "./api/routes.ts";
import { PgClientLive } from "./db/config.ts";
import { LogRepositoryLive } from "./db/LogRepository.ts";

const PORT = Config.number("PORT").pipe(Config.withDefault(3000));

const ServerLive = Layer.unwrapEffect(
  Effect.gen(function* () {
    const port = yield* PORT;

    return HttpServer.serve(apiRouter).pipe(
      HttpServer.withLogAddress,
      Layer.provide(BunHttpServer.layer({ port })),
    );
  }),
);

const MainLive = ServerLive.pipe(Layer.provide(LogRepositoryLive), Layer.provide(PgClientLive));

const program = Layer.launch(MainLive).pipe(Effect.tap(() => Console.log("Server started!")));

BunRuntime.runMain(program);
