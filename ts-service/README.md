# TalentFlow TypeScript Service

A NestJS service for candidate document intake and AI-powered summary generation. Recruiters can upload candidate documents, request asynchronous AI-generated assessments, and retrieve structured summaries scoped to their workspace.

##Prerequisites

- Node.js 22+
- npm
- PostgreSQL

```bash
docker compose up -d postgres
```

## Setup

```bash
cd ts-service
npm install
cp .env.example .env
```

## Environment

- `PORT`
- `DATABASE_URL`
- `NODE_ENV`
- `GEMINI_API_KEY` (leave blank unless implementing a real provider)

Edit .env and fill in your values:

## Run Migrations

```bash
cd ts-service
npm run migration:run
```

## Run Service

```bash
cd ts-service
npm run start:dev
```

## Run Tests

```bash
cd ts-service
npm test
npm run test:e2e
```

## API Reference

All endpoints require these headers:

| Header           | Description                                    | Example       |
| ---------------- | ---------------------------------------------- | ------------- |
| `x-user-id`      | Any non-empty string identifying the requester | `user-1`      |
| `x-workspace-id` | Workspace scope — enforces access boundaries   | `workspace-1` |

Recruiters can only access candidates that belong to their own workspace. Requests for candidates in a different workspace return `403 Forbidden`.

## Postman Collection

A full Postman collection with pre-configured requests and realistic example data is available here:

**[TalentFlow Task Collection](https://www.postman.com/cloudy-meadow-619233/workspace/talentflow-task/collection/27830776-5328a576-9877-46fe-aa50-5f288382a651)**

The collection includes requests for all endpoints with example headers and bodies ready to run.

---

## End-to-End Example

The following walks through the complete recruiter flow.

### Step 1 — Create a candidate

```http
POST /sample/candidates
x-user-id: user-1
x-workspace-id: workspace-1
Content-Type: application/json

{
  "fullName": "Sarah olafioye",
  "email": "sarah.olafioye@example.com"
}
```

Copy the `id` from the response — it is used as `:candidateId` in every subsequent request.

### Step 2 — Upload a resume

```http
POST /candidates/b3d2f1a0-.../documents
x-user-id: user-1
x-workspace-id: workspace-1
Content-Type: application/json

{
  "documentType": "resume",
  "fileName": "sarah-olafioye-resume.txt",
  "rawText": "Sarah olafioye — Senior Software Engineer\n\nExperience:\n- 6 years at Stripe building distributed payment systems in Go and Java\n- Led a team of 4 engineers to migrate legacy monolith to microservices, reducing p99 latency by 40%\n- Designed and shipped a fraud detection pipeline processing 50k events/sec\n\nEducation:\n- BSc Computer Science, Stanford University, 2017\n\nSkills: Go, Java, Kubernetes, Kafka, PostgreSQL, system design, technical leadership"
}
```

### Step 3 — Upload a cover letter

```http
POST /candidates/b3d2f1a0-.../documents
x-user-id: user-1
x-workspace-id: workspace-1
Content-Type: application/json

{
  "documentType": "cover-letter",
  "fileName": "sarah-olafioye-cover-letter.txt",
  "rawText": "Dear Hiring Team,\n\nI am excited to apply for the Staff Engineer position. At Stripe I have spent six years solving hard infrastructure problems at scale. I thrive in ambiguous environments and have a track record of shipping high-impact systems while mentoring junior engineers.\n\nI am particularly drawn to your focus on developer tooling and believe my experience with internal platform teams makes me a strong fit.\n\nBest,\nSarah olafioye"
}
```

### Step 4 — Request a summary

```http
POST /candidates/b3d2f1a0-.../summaries/generate
x-user-id: user-1
x-workspace-id: workspace-1
```

You receive a `202 Accepted` with `status: "pending"`.

### Step 5 — Retrieve the summary (after ~3 seconds)

```http
GET /candidates/b3d2f1a0-.../summaries
x-user-id: user-1
x-workspace-id: workspace-1
```

Expected response with a real Gemini key:

```json
[
  {
    "status": "completed",
    "score": 88,
    "strengths": [
      "Strong distributed systems experience at scale",
      "Demonstrated technical leadership and team ownership",
      "Clear and professional communication"
    ],
    "concerns": [
      "No mention of frontend or full-stack experience",
      "Limited visibility into open source or side projects"
    ],
    "summary": "Sarah is a seasoned backend engineer with deep experience in high-throughput financial systems. Her tenure at Stripe and leadership of a microservices migration demonstrate both technical depth and strong ownership. She is a compelling candidate for senior or staff-level backend roles.",
    "recommendedDecision": "advance",
    "provider": "gemini",
    "promptVersion": "v1"
  }
]
```

### Step 6 — Verify access control

Attempting to access the same candidate from a different workspace returns `403 Forbidden`:

```http
GET /candidates/b3d2f1a0-.../summaries
x-user-id: user-2
x-workspace-id: workspace-2
```

```json
{
  "statusCode": 403,
  "message": "You do not have access to this candidate"
}
```
