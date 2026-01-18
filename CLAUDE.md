# Claude.md - Project Guidelines

## Project Overview

A web application built with Bun and TypeScript that stores data for retrieval and display by Grafana. The app stores logs to a PostgreSQL database, enabling Grafana dashboards to view both historical and live data.

## Technology Stack

- **Runtime**: Bun
- **Language**: TypeScript
- **Framework**: Effect.js (for type-safe, functional programming)
- **Database**: PostgreSQL (chosen for native Grafana support and cross-platform compatibility)
- **Formatter**: oxfmt
- **Testing**: Bun test (built-in)

## Why PostgreSQL over SQLite?

SQLite was previously attempted but caused Grafana compatibility issues:
- Grafana has no native SQLite data source
- Requires third-party plugins with limited functionality
- File locking issues on concurrent access

PostgreSQL advantages:
- Native Grafana data source (built-in, no plugins needed)
- Excellent time-series query support with date/time functions
- NOTIFY/LISTEN for real-time updates
- Cross-platform compatibility (Linux, Mac, Windows)
- Simple local setup via Docker or direct install

## Development Guidelines

### TDD (Test-Driven Development)

This project uses TDD because coding agents perform best with failure loops:

1. **Write tests first** - Define expected behavior before implementation
2. **Run tests to see failure** - Confirm the test catches missing functionality
3. **Implement minimal code** - Write just enough to pass the test
4. **Refactor** - Clean up while keeping tests green

### Test and Lint Output

**CRITICAL**: Tests and linting must only output to stdout on failure to avoid blowing up agent context windows on successful runs.

```bash
# Run tests (silent on success)
bun test --silent

# Run linting (silent on success)
bun run lint

# Run formatting check
bun run format:check
```

### Code Style

- Use Effect.js patterns for all async operations and error handling
- Prefer `pipe` and composition over imperative code
- Use branded types for domain concepts (LogId, Timestamp, etc.)
- All errors must be typed and handled explicitly

### File Structure

```
src/
  ├── api/           # HTTP endpoints
  ├── db/            # Database layer (Effect SQL)
  ├── domain/        # Domain types and business logic
  ├── services/      # Effect services
  └── index.ts       # Entry point

tests/
  ├── api/           # API tests
  ├── db/            # Database tests
  └── integration/   # End-to-end tests
```

### Commands

```bash
# Development
bun run dev          # Start development server

# Testing
bun test             # Run all tests (silent on success)
bun test --watch     # Watch mode for TDD

# Code Quality
bun run lint         # Run oxfmt linting
bun run format       # Format code with oxfmt
bun run format:check # Check formatting without changes

# Database
bun run db:migrate   # Run database migrations
bun run db:reset     # Reset database (development only)

# Production
bun run build        # Build for production
bun run start        # Start production server
```

### Environment Variables

```env
DATABASE_URL=postgresql://user:password@localhost:5432/grafana_logs
PORT=3000
NODE_ENV=development
```

### Grafana Integration

The API exposes endpoints compatible with Grafana's PostgreSQL data source:

1. Configure PostgreSQL data source in Grafana pointing to the database
2. Use SQL queries directly in Grafana panels
3. For live data, use dashboard refresh intervals or PostgreSQL NOTIFY

### Cross-Platform Compatibility

- All paths use forward slashes or path.join()
- No shell-specific scripts in package.json
- Docker Compose for consistent local PostgreSQL setup
- Environment variables for configuration (no hardcoded paths)

## MVP Scope

This MVP serves as a baseline for future applications:

1. **Data Ingestion API** - POST endpoint to store logs/metrics
2. **Query API** - GET endpoint for data retrieval (Grafana-compatible)
3. **PostgreSQL Schema** - Time-series optimized table structure
4. **Docker Compose** - Local development environment
5. **Grafana Dashboard** - Example dashboard configuration

## Future Enhancements (Out of MVP Scope)

- Authentication/Authorization
- Rate limiting
- Data retention policies
- Horizontal scaling
- Kubernetes deployment
