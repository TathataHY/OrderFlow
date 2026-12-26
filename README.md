# OrderFlow

A small **orders & inventory** API that shows how I structure a production-style
.NET backend: **ASP.NET Core 9**, **Clean Architecture**, **CQRS with MediatR**,
**Entity Framework Core + PostgreSQL**, **FluentValidation**, and **unit tests
with xUnit** — all containerized with **Docker** and built on **GitHub Actions**.

> Demo / portfolio project by [Andre Huaman](https://tathatahy.github.io/).
> Full stack: an **Angular 19** front end consumes the API.
>
> **Live demo:** [orderflow-tathatahy.netlify.app](https://orderflow-tathatahy.netlify.app)
> · **API + Swagger:** [orderflow-api-nehk.onrender.com/swagger](https://orderflow-api-nehk.onrender.com/swagger)
> _(hosted on free tiers — the API may take ~50s to wake up on the first request)._

![OrderFlow – Angular front end consuming the .NET API](docs/screenshot.jpg)

*Angular 19 SPA talking to the ASP.NET Core API and PostgreSQL: creating an
order validates and decreases stock through the domain rules.*

## Tech stack

| Area | Technology |
|------|------------|
| Language / runtime | C# · .NET 9 |
| API | ASP.NET Core Web API (controllers) |
| Patterns | Clean Architecture · CQRS · MediatR · Dependency Injection |
| Persistence | Entity Framework Core 9 · PostgreSQL (Npgsql) |
| Validation | FluentValidation (MediatR pipeline behavior) |
| Testing | xUnit |
| Front end | Angular 19 · TypeScript · standalone components · signals |
| Infra | Docker · docker-compose · GitHub Actions (CI) |

## Architecture

Dependencies point inward — the domain knows nothing about the outside world.

```
OrderFlow.Domain          Entities + business rules (no dependencies)
OrderFlow.Application      Use cases: CQRS commands/queries, DTOs, validators,
                          IAppDbContext abstraction (depends on Domain)
OrderFlow.Infrastructure  EF Core DbContext, migrations, seeding
                          (implements Application interfaces)
OrderFlow.Api             Controllers, DI composition, Swagger, error handling
OrderFlow.UnitTests       Domain + application handler tests
client/                   Angular 19 SPA (products list + order creation)
```

Business rules live in the domain. For example, adding a line to an `Order`
decreases the product stock and throws when there is not enough — so the rule
cannot be bypassed from a handler or a controller.

## API endpoints

| Method | Route | Description |
|--------|-------|-------------|
| GET | `/api/products` | List products with current stock |
| POST | `/api/products` | Create a product |
| GET | `/api/orders` | List orders with their items and total |
| POST | `/api/orders` | Create an order (validates stock, decreases it) |

Interactive docs are available at `/swagger` when running in Development.

### Example: create an order

```http
POST /api/orders
Content-Type: application/json

{
  "customerName": "Ada Lovelace",
  "items": [
    { "productId": 1, "quantity": 2 }
  ]
}
```

## Run it

### With Docker (API + PostgreSQL)

```bash
docker compose up --build
```

- API + Swagger UI: http://localhost:8080/swagger
- The database schema is created via EF Core migrations and seeded with sample
  products on startup.

### Locally (needs a PostgreSQL instance)

```bash
# start just the database
docker compose up -d db

dotnet run --project src/OrderFlow.Api
```

The connection string lives in `src/OrderFlow.Api/appsettings.json`
(override it with the `ConnectionStrings__DefaultConnection` environment
variable; a `postgres://…` URL from a managed host is accepted too).

### Front end (Angular)

With the API running on `http://localhost:8080`:

```bash
cd client
npm install
npm start          # ng serve on http://localhost:4200
```

The API base URL comes from `client/src/environments` (dev points to
`localhost:8080`, production to the deployed API). CORS allowed origins come
from `Cors:AllowedOrigins` in configuration.

## Tests

```bash
dotnet test
```

Covers domain invariants (stock rules, order confirmation) and the
`CreateOrder` use case against an in-memory database.

## Deploy (free tier)

The repo ships ready to deploy to free hosts, no credit card required:

- **Backend + database → [Render](https://render.com)**: the `render.yaml`
  blueprint provisions the API (from the Dockerfile) and a free PostgreSQL
  database, and wires the connection string automatically.
- **Front end → [Netlify](https://www.netlify.com)**: `client/netlify.toml`
  sets the base directory, build command and publish folder.

Steps:

1. Push this repo to GitHub (done).
2. Render → **New + → Blueprint** → pick the repo. It reads `render.yaml`.
3. Copy the API URL Render gives you into
   `client/src/environments/environment.prod.ts` (`apiBaseUrl`).
4. Netlify → **Add new site → Import** the repo, base directory `client`.
5. Back in Render, set the `Cors__AllowedOrigins__0` env var to your Netlify URL.

## Roadmap

- [x] Backend: Clean Architecture + CQRS + EF Core + tests
- [x] Docker + docker-compose
- [x] CI (build + test) on GitHub Actions
- [x] Angular front end (products + order creation)
- [x] Deploy config for a free tier (Render + Netlify, PostgreSQL)
- [x] Live demo online (Render API + Netlify front end)
