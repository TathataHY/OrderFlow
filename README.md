# OrderFlow

[![CI](https://github.com/TathataHY/OrderFlow/actions/workflows/ci.yml/badge.svg)](https://github.com/TathataHY/OrderFlow/actions/workflows/ci.yml)
![.NET 9](https://img.shields.io/badge/.NET-9-512BD4?logo=dotnet&logoColor=white)
![Angular 19](https://img.shields.io/badge/Angular-19-DD0031?logo=angular&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-316192?logo=postgresql&logoColor=white)
![Tests](https://img.shields.io/badge/tests-65%20passing-0aac23)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)

A production-style **orders & inventory** system that shows how I design and ship a
full-stack app end to end: an **ASP.NET Core 9** backend in **Clean Architecture**
(**CQRS + MediatR**, **EF Core + PostgreSQL**, **JWT auth with roles**, **SignalR**
real-time, **Serilog**, health checks), an **Angular 19** SPA (standalone components,
signals, routing, light/dark theme, runtime **ES/EN i18n**), and the full delivery pipeline — **Docker**,
**GitHub Actions CI**, and a **live deployment** on free tiers.

It also models a **second business domain plugged into the core**: a **logistics /
shipping module** (carrier partners + shipment tracking) integrated into the sales
system — shown both in the domain model and visually in the UI. See
[Multi-module integration](#multi-module-integration-logistics-partner).

> Portfolio project by **[Andre Huaman](https://tathatahy.github.io/)**.
>
> 🔴 **Live demo:** **[orderflow-tathatahy.netlify.app](https://orderflow-tathatahy.netlify.app)**
> · 📖 **API + Swagger:** **[orderflow-api-nehk.onrender.com/swagger](https://orderflow-api-nehk.onrender.com/swagger)**
>
> _Hosted on free tiers — the API may take ~50s to wake up on the first request._
> Demo logins: **`demo` / `demo12345`** (Admin) · **`viewer` / `viewer12345`** (read-only).

![OrderFlow demo](docs/demo.gif)

*A quick tour: the sales core and the plugged-in logistics module, with light/dark theming.*

![OrderFlow dashboard](docs/dashboard.jpg)

*Dashboard: live revenue chart with date-range filter, orders-by-status, shipment
pipeline, low-stock, and real-time updates over SignalR.*

![OrderFlow customers](docs/customers.jpg)

*Customers directory — one of the routed pages (Dashboard · Products · Orders · Customers).*

## Highlights

- **Clean Architecture** with an enforced dependency rule (verified by architecture tests).
- **CQRS** via MediatR; **FluentValidation** runs as a pipeline behavior.
- **JWT authentication + role-based authorization** (Admin vs read-only Viewer).
- **Real-time updates** with **SignalR** — create/ship/cancel an order in one tab and
  every other client refreshes instantly.
- **Customers module** with order history and lifetime spend.
- **Logistics / shipping module** — a second business domain (carrier partners +
  shipment tracking with tracking numbers and delivery state) **integrated into the
  sales core**, with its own visual identity in the UI. See
  [Multi-module integration](#multi-module-integration-logistics-partner).
- **Dashboard** with hand-built SVG charts, a date-range filter, and **CSV export**.
- **Observability**: Serilog structured + request logging, a `/health` readiness
  endpoint with a real DB check, and RFC-7807 `problem+json` errors.
- **Domain rules enforced in one place** (stock can't go negative; a shipped order
  can't be cancelled; etc.).
- **65 tests**: unit (domain + handlers), **integration** (`WebApplicationFactory`
  over SQLite), and **architecture** (NetArchTest) tests — plus **end-to-end**
  browser tests with **Playwright** (self-contained, no Docker needed).

## Multi-module integration (logistics partner)

Most CRUD demos are one flat set of tables. OrderFlow instead models **two business
domains in one system**: the **sales & inventory core** (products, orders, customers,
dashboard) and a **logistics partner** (carriers + shipments) that *plugs into* it.

- **Domain:** shipping an order creates a `Shipment` (with a generated tracking number)
  tied to a `Carrier`; delivery state flows back and advances the order
  (`Shipped → Delivered`). The rules live in the domain entities, not the controllers.
- **Integration points:** the order lifecycle drives the shipment lifecycle; the
  dashboard aggregates across both (orders *and* shipment pipeline); carriers are a
  managed catalog (CRUD, Admin-only).
- **Visual language:** the two domains are **told apart at a glance** — the sales core
  carries a green "Core" identity, the logistics module a blue "Partner module"
  identity (navbar grouping, per-page accent, badges), so the integration *reads* as an
  integration instead of one uniform app.

This is the kind of boundary real systems have (a company adds a shipping provider, a
marketplace adds payments), so it shows modeling across a seam — not just more tables.

## Tech stack

| Area | Technology |
|------|------------|
| Language / runtime | C# · .NET 9 |
| API | ASP.NET Core Web API (controllers) · SignalR |
| Patterns | Clean Architecture · CQRS · MediatR · Dependency Injection |
| Persistence | Entity Framework Core 9 · PostgreSQL (Npgsql) |
| Auth | JWT bearer · role-based authorization · PBKDF2 hashing |
| Validation | FluentValidation (MediatR pipeline behavior) |
| Observability | Serilog · health checks · ProblemDetails (RFC 7807) |
| Testing | xUnit · Moq · WebApplicationFactory · NetArchTest |
| Front end | Angular 19 · TypeScript · standalone components · signals · RxJS · SignalR client |
| Infra | Docker · docker-compose · GitHub Actions (CI) · Render · Netlify |

## Architecture

Dependencies point inward — the domain knows nothing about the outside world.
This rule is **enforced by tests** (`ArchitectureTests`), not just documented.

```mermaid
flowchart LR
    subgraph Client
      NG[Angular 19 SPA]
    end
    subgraph API[OrderFlow.Api]
      C[Controllers]
      H[SignalR Hub]
    end
    APP[OrderFlow.Application\nCQRS · DTOs · Validators · Interfaces]
    DOM[OrderFlow.Domain\nEntities · Business rules]
    INF[OrderFlow.Infrastructure\nEF Core · Migrations · Seeding]
    DB[(PostgreSQL)]

    NG -- HTTPS/JSON --> C
    NG <-. WebSocket .-> H
    C --> APP
    APP --> DOM
    INF -- implements --> APP
    INF --> DOM
    INF --> DB
    C --> INF
```

```
OrderFlow.Domain            Entities + business rules (no dependencies)
OrderFlow.Application        Use cases: CQRS commands/queries, DTOs, validators,
                            IAppDbContext / IOrderNotifier abstractions (depends on Domain)
OrderFlow.Infrastructure    EF Core DbContext, migrations, seeding, password hashing
OrderFlow.Api               Controllers, SignalR hub, DI composition, Swagger, auth,
                            logging, health checks, error handling
tests/OrderFlow.UnitTests          Domain + handler + architecture tests
tests/OrderFlow.IntegrationTests   Full HTTP tests over an in-memory host + SQLite
client/                     Angular 19 SPA (multi-page, routed)
```

## API endpoints

| Method | Route | Auth | Description |
|--------|-------|------|-------------|
| POST | `/api/auth/login` | — | Exchange credentials for a JWT |
| GET | `/api/products` | — | List products (paged, `?search=`) |
| POST · PUT | `/api/products` | Admin | Create / update a product |
| GET | `/api/products/export.csv` | — | Export products as CSV |
| GET | `/api/orders` | — | List orders (paged, `?status=`) |
| GET | `/api/orders/{id}` | — | Order detail |
| POST | `/api/orders` | Admin | Create an order (validates & decreases stock) |
| POST | `/api/orders/{id}/ship` · `/cancel` | Admin | Ship (with a carrier) / cancel (cancel restores stock) |
| GET | `/api/orders/export.csv` | — | Export orders as CSV (`?status=&from=&to=`) |
| GET | `/api/carriers` | — | List carrier partners (with active-shipment counts) |
| POST · PUT | `/api/carriers` | Admin | Create / update a carrier |
| GET | `/api/shipments` | — | List shipments (paged, `?status=&carrierId=`) |
| GET | `/api/shipments/by-order/{id}` | — | Shipment for an order |
| POST | `/api/shipments/{id}/deliver` · `/fail` | Admin | Mark a shipment delivered / failed |
| GET | `/api/customers` · `/api/customers/{id}` | — | List / customer detail with order history |
| POST · PUT | `/api/customers` | Admin | Create / update a customer |
| GET | `/api/dashboard` | — | KPIs, revenue series, low stock (`?from=&to=`) |
| GET | `/health` | — | Readiness probe (checks the database) |
| WS | `/hubs/orders` | — | SignalR hub broadcasting order changes |

Interactive docs: **`/swagger`** (enabled in every environment for the demo).

## Run it

### With Docker (API + PostgreSQL)

```bash
docker compose up --build
```

- API + Swagger UI: http://localhost:8080/swagger
- The schema is created via EF Core migrations and seeded with sample data on startup.

### Locally

```bash
docker compose up -d db          # just the database
dotnet run --project src/OrderFlow.Api
```

### Front end (Angular)

```bash
cd client
npm install
npm start                        # ng serve on http://localhost:4200
```

The API base URL comes from `client/src/environments`; CORS allowed origins come from
`Cors:AllowedOrigins` in configuration.

## Tests

```bash
dotnet test
```

- **Unit** — domain invariants, CQRS handlers (in-memory EF), and **architecture**
  rules (NetArchTest enforces the Clean Architecture dependency direction).
- **Integration** — real HTTP requests against `WebApplicationFactory` with a SQLite
  in-memory database: auth/RBAC, products, the order lifecycle, customers, dashboard
  and health.

### End-to-end (Playwright)

Browser E2E tests drive the real app in Chromium: dashboard + navigation, login and
role-based UI (admin vs. read-only viewer), creating an order, and the language/theme
toggles.

```bash
cd client
npm ci
npx playwright install chromium   # first time only
npm run e2e                        # or: npm run e2e:ui
```

The suite is **self-contained** — Playwright boots both the Angular app and the API for
you. The API runs on **SQLite** (`Database__Provider=Sqlite`, `ASPNETCORE_ENVIRONMENT=E2E`),
so **no PostgreSQL or Docker is needed**; every run starts from a fresh, seeded database.
Production (Render/PostgreSQL) is unaffected. The same suite runs in CI on every push.

## Deploy (free tier, no credit card)

- **Backend + database → [Render](https://render.com)** via the `render.yaml` blueprint
  (API from the Dockerfile + free PostgreSQL, connection string wired automatically).
- **Front end → [Netlify](https://www.netlify.com)** via `client/netlify.toml`.

On startup the API runs EF Core migrations on PostgreSQL (and `EnsureCreated` on other
providers, so tests use SQLite). CORS origins are set with the `Cors__AllowedOrigins__0`
env var on Render.

## Roadmap

- [x] Clean Architecture + CQRS + EF Core + Docker + CI
- [x] Angular 19 multi-page SPA (routing, signals, light/dark theme)
- [x] JWT auth + role-based authorization (Admin / Viewer)
- [x] Customers module, dashboard with charts, date filters, CSV export
- [x] Real-time updates (SignalR)
- [x] Observability (Serilog, `/health`, ProblemDetails)
- [x] Unit + integration + architecture tests
- [x] End-to-end tests (Playwright, self-contained on SQLite)
- [x] Live demo online (Render API + Netlify front end)
- [x] Logistics / shipping module (carriers + shipments) as a partner integration
- [x] Spanish / English UI (runtime i18n with a language toggle)

## License

[MIT](LICENSE) © Andre Huaman Yovera
