# Crumb & Co. Orders

A full stack demo app: an order system for a small bakery. Staff take orders and move them from the oven to the counter. The owner also manages products and checks the week's numbers on a dashboard.

All names and numbers are made up. On startup the API fills the database with 12 products and 60 days of orders (660 of them).

![Dashboard](images/02-dashboard.png)

## What it does

- **Dashboard:** revenue, order count, average order and open orders for the last 7, 14 or 30 days, with the change since the previous period. It also shows revenue per day, orders by status, the latest orders and best sellers.
- **Orders:** search by customer, email or order number (for example `CR-1042`), filter by status, sort and page through results. One click moves an order on: New → Baking → Ready → Completed, or Cancelled. The API refuses any other status change.
- **New order:** the server works out every price and total from the product list, so the browser can't change a price. Each order keeps the prices it was sold at. Error messages appear next to the field that needs fixing.
- **Products:** the owner adds products, edits them and takes them off sale. Staff can only view them.
- **Sign-in:** JWT tokens, with two roles: owner (`ADMIN` and `STAFF`) and staff (`STAFF`).

## Stack

| Part | Built with |
| --- | --- |
| Web | Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS 4, Recharts |
| API | Java 21, Spring Boot 4, Spring Security (OAuth2 resource server, HS256 JWT), Spring Data JPA, Bean Validation |
| Database | H2 in memory by default; PostgreSQL with the `postgres` profile |
| Tests | JUnit 5 and MockMvc (20 API tests); a Playwright browser test with 11 checks |

## Run it

You need Java 21 and Node.js 20 or newer.

```bash
# 1. API on http://localhost:8080
cd api
./mvnw spring-boot:run          # Windows: mvnw.cmd spring-boot:run

# 2. Web app on http://localhost:3000 (in a second terminal)
cd web
npm install
npm run dev
```

Open http://localhost:3000 and choose a demo account on the sign-in page:

| Account | Email | Password |
| --- | --- | --- |
| Owner (can edit products) | `owner@crumbandco.test` | `demo1234` |
| Staff (orders only) | `staff@crumbandco.test` | `demo1234` |

The web app sends `/api/*` requests to the API through a Next.js rewrite, so the browser talks to one origin only. Set `API_URL` if the API runs somewhere other than `http://localhost:8080`.

### Settings

| Variable | Default | Used for |
| --- | --- | --- |
| `JWT_SECRET` | a local demo value | Signs tokens. Use at least 32 random bytes outside your own machine. |
| `DEMO_PASSWORD` | `demo1234` | Password for both demo accounts |
| `CORS_ORIGINS` | `http://localhost:3000` | Origins allowed to call the API directly |
| `APP_TIME_ZONE` | `UTC` | Where each day starts and ends in the dashboard numbers |
| `DATABASE_URL`, `DATABASE_USER`, `DATABASE_PASSWORD` | local `crumb` database | Only with `--spring.profiles.active=postgres` |

Some locked-down Windows machines block the local socket Java's networking opens at startup, and the API then stops with "Unable to establish loopback connection". If you see that, start the API with `--app.server.nio2=true`.

## API

Every call except sign-in needs `Authorization: Bearer <token>`. Errors come back as RFC 9457 problem details. Validation errors include an `errors` object that maps each field to its message.

| Method and path | Who | What it does |
| --- | --- | --- |
| `POST /api/auth/login` | anyone | Takes an email and password; returns a token and the user |
| `GET /api/auth/me` | signed in | Returns the current user |
| `GET /api/orders?status=&q=&page=&size=&sort=` | staff | Lists and searches orders, a page at a time |
| `GET /api/orders/{id}` | staff | Returns one order with its items |
| `POST /api/orders` | staff | Creates an order; the server sets the prices |
| `PATCH /api/orders/{id}/status` | staff | Moves an order to its next status |
| `GET /api/products?activeOnly=` | staff | Lists products |
| `POST /api/products`, `PUT /api/products/{id}` | owner | Adds or changes a product |
| `GET /api/stats?days=14` | staff | Returns the dashboard numbers for 1 to 90 days |

## Tests

```bash
cd api && ./mvnw test        # 20 tests: sign-in, roles, orders, products, stats, seed data

# Browser test: start both apps first, then
cd web && npm run test:e2e   # 11 checks in Edge or Chrome; add a folder path to save screenshots
```

`npm run lint`, `npm run typecheck` and `npm run build` all pass.

## Project layout

```
api/   Spring Boot app: domain, repo, service, api (controllers and DTOs), security, seed
web/   Next.js app: src/app (pages), src/components, src/lib (API client, session, formatting)
       e2e/smoke.mjs is the browser test
images/  Screenshots and portfolio images
```
