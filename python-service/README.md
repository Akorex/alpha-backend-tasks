# InsightOps Python Service Starter

A FastAPI service for creating and rendering professional analyst briefing reports. Analysts submit structured briefing data, which is stored relationally, transformed into a view model, and rendered as a professional HTML report using server-side Jinja2 templating.

## Prerequisites

Python 3.12+
pip
PostgreSQL

```bash
docker compose up -d postgres
```

## Setup

```bash
cd python-service
python3.12 -m venv .venv
source .venv/bin/activate
python -m pip install -r requirements.txt
cp .env.example .env
```

## Environment

`.env.example` includes:

- `DATABASE_URL`
- `APP_ENV`
- `APP_PORT`

## Run Migrations (Manual SQL Runner)

Apply pending migrations:

```bash
cd python-service
source .venv/bin/activate
python -m app.db.run_migrations up
```

Roll back the latest migration:

```bash
cd python-service
source .venv/bin/activate
python -m app.db.run_migrations down --steps 1
```

How it works:

- SQL files live in `python-service/db/migrations/`
- A `schema_migrations` table tracks applied filenames
- Up files are applied in sorted filename order (`*.sql` or `*.up.sql`)
- Rollback uses a paired `*.down.sql` file for each applied migration
- Applied migration files are skipped on subsequent runs

## Run Service

```bash
cd python-service
source .venv/bin/activate
python -m uvicorn app.main:app --reload --port 8000
```

The service starts on http://localhost:8000.
Interactive API docs are available at http://localhost:8000/docs.

## Run Tests

## API Reference

### Create a Briefing

```
POST /briefings
```

**Request body:**

```json
{
  "companyName": "Acme Holdings",
  "ticker": "acme",
  "sector": "Industrial Technology",
  "analystName": "Jane Doe",
  "summary": "Acme is benefiting from strong enterprise demand and improving operating leverage.",
  "recommendation": "Monitor for margin expansion and customer diversification before increasing exposure.",
  "keyPoints": [
    "Revenue grew 18% year-over-year in the latest quarter.",
    "Management raised full-year guidance.",
    "Enterprise subscriptions now account for 62% of recurring revenue."
  ],
  "risks": [
    "Top two customers account for 41% of total revenue.",
    "International expansion may pressure margins over the next two quarters."
  ],
  "metrics": [
    { "name": "Revenue Growth", "value": "18%" },
    { "name": "Operating Margin", "value": "22.4%" },
    { "name": "P/E Ratio", "value": "28.1x" }
  ]
}
```

**Validation rules:**

- `companyName`, `ticker`, `summary`, `recommendation` — required, non-empty
- `ticker` — automatically normalised to uppercase
- `keyPoints` — minimum 2 items required
- `risks` — minimum 1 item required
- `metrics` — optional, but metric names must be unique within the same briefing

**Response:** `201 Created`

```json
{
  "id": 1,
  "companyName": "Acme Holdings",
  "ticker": "ACME",
  "sector": "Industrial Technology",
  "analystName": "Jane Doe",
  "summary": "Acme is benefiting from strong enterprise demand...",
  "recommendation": "Monitor for margin expansion...",
  "isGenerated": false,
  "generatedAt": null,
  "createdAt": "2024-01-15T10:00:00.000Z",
  "keyPoints": [
    "Revenue grew 18% year-over-year in the latest quarter.",
    "Management raised full-year guidance.",
    "Enterprise subscriptions now account for 62% of recurring revenue."
  ],
  "risks": [
    "Top two customers account for 41% of total revenue.",
    "International expansion may pressure margins over the next two quarters."
  ],
  "metrics": [
    { "id": 1, "name": "Revenue Growth", "value": "18%" },
    { "id": 2, "name": "Operating Margin", "value": "22.4%" },
    { "id": 3, "name": "P/E Ratio", "value": "28.1x" }
  ]
}
```

---

### Retrieve a Briefing

```
GET /briefings/{id}
```

**Response:** `200 OK` — same shape as the create response above.

---

### Generate a Report

Renders the HTML report from stored briefing data and marks the briefing as generated.

```
POST /briefings/{id}/generate
```

No request body required.

**Response:** `200 OK`

```json
{
  "id": 1,
  "isGenerated": true,
  "generatedAt": "2024-01-15T10:02:00.000Z",
  "htmlUrl": "http://localhost:8000/briefings/1/html"
}
```

Follow the `htmlUrl` to view the rendered report in a browser.

---

### Fetch Rendered HTML

Returns the rendered HTML report directly as `text/html`. Open in a browser to view the formatted report.

```
GET /briefings/{id}/html
```

**Response:** `200 OK` with `Content-Type: text/html`

Returns a `409 Conflict` if the report has not been generated yet.

---

## End-to-End Example

Postman link: https://www.postman.com/cloudy-meadow-619233/workspace/talentflow-task/collection/27830776-84748bdc-772d-42bb-ae21-a1809843c8ce?action=share&creator=27830776

### Step 1 — Create a briefing

```http
POST http://localhost:8000/briefings
Content-Type: application/json

{
  "companyName": "Acme Holdings",
  "ticker": "acme",
  "sector": "Industrial Technology",
  "analystName": "Jane Doe",
  "summary": "Acme is benefiting from strong enterprise demand and improving operating leverage, though customer concentration remains a near-term risk.",
  "recommendation": "Monitor for margin expansion and customer diversification before increasing exposure.",
  "keyPoints": [
    "Revenue grew 18% year-over-year in the latest quarter.",
    "Management raised full-year guidance.",
    "Enterprise subscriptions now account for 62% of recurring revenue."
  ],
  "risks": [
    "Top two customers account for 41% of total revenue.",
    "International expansion may pressure margins over the next two quarters."
  ],
  "metrics": [
    { "name": "Revenue Growth", "value": "18%" },
    { "name": "Operating Margin", "value": "22.4%" },
    { "name": "P/E Ratio", "value": "28.1x" }
  ]
}
```

Copy the `id` from the response.

### Step 2 — Retrieve the briefing

```http
GET http://localhost:8000/briefings/1
```

Confirm the data was stored correctly. Notice `ticker` is returned as `"ACME"` regardless of how it was submitted.

### Step 3 — Generate the report

```http
POST http://localhost:8000/briefings/1/generate
```

The response includes an `htmlUrl` pointing to the rendered report.

### Step 4 — View the rendered HTML

```http
GET http://localhost:8000/briefings/1/html
```

Open this URL directly in a browser to see the formatted analyst report with company header, executive summary, key points, risks, recommendation, and metrics table.

### Step 5 — Test validation

Try submitting with only one key point and confirm a `422 Unprocessable Entity` is returned:

```json
{
  "companyName": "Test Co",
  "ticker": "TEST",
  "sector": "Tech",
  "analystName": "John",
  "summary": "A summary.",
  "recommendation": "Hold.",
  "keyPoints": ["Only one point"],
  "risks": ["A risk"]
}
```

Try submitting duplicate metric names:

```json
"metrics": [
  { "name": "Revenue Growth", "value": "18%" },
  { "name": "Revenue Growth", "value": "20%" }
]
```

Both should be rejected with clear validation error messages.

---
