import { Config, Layer } from "effect";
import { PgClient } from "@effect/sql-pg";

export const DatabaseConfig = Config.all({
  host: Config.string("DB_HOST").pipe(Config.withDefault("localhost")),
  port: Config.number("DB_PORT").pipe(Config.withDefault(5432)),
  database: Config.string("DB_NAME").pipe(Config.withDefault("grafana_logs")),
  username: Config.string("DB_USER").pipe(Config.withDefault("grafana")),
  password: Config.redacted("DB_PASSWORD").pipe(Config.withDefault("grafana_secret")),
});

export const PgClientLive = PgClient.layerConfig({
  host: Config.string("DB_HOST").pipe(Config.withDefault("localhost")),
  port: Config.number("DB_PORT").pipe(Config.withDefault(5432)),
  database: Config.string("DB_NAME").pipe(Config.withDefault("grafana_logs")),
  username: Config.string("DB_USER").pipe(Config.withDefault("grafana")),
  password: Config.redacted("DB_PASSWORD").pipe(Config.withDefault("grafana_secret")),
});
