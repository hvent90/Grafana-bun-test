import { Effect, Console } from "effect";
import { SqlClient } from "@effect/sql";
import { PgClientLive } from "./config.ts";

const dropTables = `
DROP TABLE IF EXISTS logs CASCADE;
`;

const reset = Effect.gen(function* () {
  const sql = yield* SqlClient.SqlClient;

  yield* Console.log("Dropping all tables...");
  yield* sql.unsafe(dropTables);
  yield* Console.log("Database reset complete!");
});

const program = reset.pipe(Effect.provide(PgClientLive));

Effect.runPromise(program).catch(console.error);
