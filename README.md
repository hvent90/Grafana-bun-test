# Grafana Logs API

A Bun + TypeScript web application that stores logs to PostgreSQL for Grafana visualization. Built with Effect.js for type-safe, functional programming.

## Quick Start

```bash
# Install dependencies
bun install

# Start PostgreSQL and Grafana
docker compose up -d

# Run database migrations
bun run db:migrate

# Start the server
bun run dev
```

The API runs at `http://localhost:3000`, Grafana at `http://localhost:3001`.

## Architecture

```
┌─────────────────┐     ┌─────────────────┐     ┌─────────────────┐
│   Your App      │────▶│   Logs API      │────▶│   PostgreSQL    │
│   (send logs)   │     │   (Bun/Effect)  │     │   (storage)     │
└─────────────────┘     └─────────────────┘     └────────┬────────┘
                                                         │
                                                         ▼
                                                ┌─────────────────┐
                                                │    Grafana      │
                                                │   (visualize)   │
                                                └─────────────────┘
```

## API Endpoints

### Logs

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/logs` | Create a single log entry |
| POST | `/api/logs/batch` | Create multiple log entries |
| GET | `/api/logs` | Query logs with filters |
| GET | `/api/logs/:id` | Get a specific log entry |
| GET | `/health` | Health check |

### Grafana SimpleJSON (Optional)

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/grafana` | Connection test |
| POST | `/grafana/search` | Available metrics |
| POST | `/grafana/query` | Time-series data |
| POST | `/grafana/annotations` | Error annotations |

## Usage Examples

### Create a Log Entry

```bash
curl -X POST http://localhost:3000/api/logs \
  -H "Content-Type: application/json" \
  -d '{
    "level": "info",
    "message": "User logged in",
    "source": "auth-service",
    "metadata": {"userId": "123"}
  }'
```

### Query Logs

```bash
# All logs
curl http://localhost:3000/api/logs

# Filter by level
curl "http://localhost:3000/api/logs?level=error"

# Filter by date range
curl "http://localhost:3000/api/logs?from=2024-01-01T00:00:00Z&to=2024-01-31T23:59:59Z"
```

### Batch Insert

```bash
curl -X POST http://localhost:3000/api/logs/batch \
  -H "Content-Type: application/json" \
  -d '[
    {"level": "info", "message": "Request started", "source": "api"},
    {"level": "info", "message": "Request completed", "source": "api"}
  ]'
```

## Grafana Setup

1. Open Grafana at `http://localhost:3001` (admin/admin)
2. The PostgreSQL data source is pre-configured
3. Create a dashboard and add a panel
4. Use SQL queries like:

```sql
-- Log count over time
SELECT
  date_trunc('minute', timestamp) AS time,
  COUNT(*) AS count
FROM logs
WHERE $__timeFilter(timestamp)
GROUP BY 1
ORDER BY 1

-- Logs by level
SELECT
  timestamp AS time,
  level,
  message,
  source
FROM logs
WHERE $__timeFilter(timestamp)
ORDER BY timestamp DESC
LIMIT 100
```

## Commands

```bash
bun run dev          # Start development server
bun run start        # Start production server
bun test             # Run tests (silent on success)
bun run format       # Format code with oxfmt
bun run db:migrate   # Run migrations
bun run db:reset     # Reset database
```

## Environment Variables

| Variable | Default | Description |
|----------|---------|-------------|
| PORT | 3000 | Server port |
| DB_HOST | localhost | PostgreSQL host |
| DB_PORT | 5432 | PostgreSQL port |
| DB_NAME | grafana_logs | Database name |
| DB_USER | grafana | Database user |
| DB_PASSWORD | grafana_secret | Database password |

## Project Structure

```
src/
├── api/           # HTTP endpoints (routes.ts, grafana.ts)
├── db/            # Database layer (config.ts, LogRepository.ts, migrate.ts)
├── domain/        # Domain types (LogEntry.ts)
└── index.ts       # Entry point

tests/
├── api/           # API tests
├── domain/        # Domain tests
└── helpers/       # Test utilities
```

## Why PostgreSQL?

SQLite was initially considered but has Grafana compatibility issues:
- No native Grafana data source
- Requires third-party plugins
- File locking on concurrent access

PostgreSQL advantages:
- Native Grafana data source (built-in)
- Excellent time-series query support
- NOTIFY/LISTEN for real-time updates
- Cross-platform compatibility

## License

MIT
