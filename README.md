# AI Interviewer

A voice-based technical interviewer. A candidate submits their GitHub profile, then talks
live with an AI interviewer (OpenAI Realtime over WebRTC) that tailors questions to their
projects, and finally receives an AI-generated score and feedback (Google Gemini).

Monorepo managed with Turborepo:

- `apps/frontend` — React + Bun + Tailwind + shadcn/ui
- `apps/backend` — Bun + Express + Prisma + PostgreSQL
- `packages/*` — shared UI, ESLint, and TypeScript config

## Architecture

```mermaid
graph TB
    subgraph Client["Browser — React (Bun bundler, Tailwind, shadcn/ui)"]
        Form["Pre-interview Form"]
        Interview["Interview.tsx\nmic capture + WebRTC"]
        Result["Result.tsx"]
    end

    subgraph Backend["Backend — Bun + Express (apps/backend)"]
        Auth["Auth routes\nsignup / login / me"]
        PreInterview["POST /api/v1/pre-interview"]
        Session["POST /api/v1/session/:id\nSDP relay"]
        UserResp["POST /api/v1/session/user/response/:id"]
        Sideband["sideband.ts\nassistant-side WS listener"]
        ResultAPI["GET /api/v1/result/:id"]
        Scorer["result.ts — calculateResult"]
    end

    DB[("PostgreSQL\nvia Prisma")]

    subgraph External["External services"]
        GitHub["GitHub REST API"]
        OpenAI["OpenAI Realtime API\n(voice model, WebRTC)"]
        Deepgram["Deepgram\nlive speech-to-text"]
        Gemini["Google Gemini\nscoring + feedback"]
    end

    Form -->|"github URL"| PreInterview
    PreInterview -->|"scrape repos (via proxy)"| GitHub
    PreInterview --> DB

    Interview -->|"SDP offer"| Session
    Session -->|"relay offer"| OpenAI
    OpenAI -->|"SDP answer"| Session
    Session -->|"SDP answer"| Interview
    Interview <==>|"WebRTC audio (direct)"| OpenAI
    Session -->|"call id"| Sideband
    Sideband <-->|"assistant transcript, WS"| OpenAI
    Sideband -->|"store assistant messages"| DB

    Interview -->|"mic audio, WS"| Deepgram
    Deepgram -->|"live user transcript"| Interview
    Interview -->|"POST user transcript"| UserResp
    UserResp --> DB

    Result --> ResultAPI
    ResultAPI --> DB
    ResultAPI -->|"first fetch after interview"| Scorer
    Scorer --> Gemini
    Scorer -->|"score + feedback"| DB

    Auth --> DB
```

### Interview flow (sequence)

```mermaid
sequenceDiagram
    participant U as Candidate (Browser)
    participant B as Backend (Bun/Express)
    participant O as OpenAI Realtime
    participant D as Deepgram
    participant G as Google Gemini
    participant P as PostgreSQL

    U->>B: POST /pre-interview {githubUrl}
    B->>B: scrape GitHub repos (via proxy)
    B->>P: create Interview (status=Pre)
    B-->>U: interviewId

    U->>B: POST /session/:interviewId {SDP offer}
    B->>O: POST /v1/realtime/calls (SDP offer)
    O-->>B: SDP answer + call id
    B-->>U: SDP answer
    B->>O: open sideband WebSocket (call id)
    U->>O: WebRTC audio stream (direct, peer-to-peer)
    O->>U: WebRTC audio stream (AI voice)
    O-->>B: response.done events (assistant transcript)
    B->>P: store Assistant message

    U->>D: mic audio over WebSocket
    D-->>U: live transcript
    U->>B: POST /session/user/response/:id {message}
    B->>P: store User message

    U->>B: GET /result/:interviewId
    B->>P: fetch interview + messages
    B->>G: generate score + feedback from transcript
    G-->>B: {score, feedback}
    B->>P: update Interview (status=Done)
    B-->>U: {score, feedback, transcript}
```

## Data model

- **User** — email/password (hashed), owns interviews.
- **Interview** — `githubMetadata`, `status` (`Pre` → `InProgress` → `Done`), `score`, `feedback`.
- **Message** — one row per turn, `type` (`User` | `Assistant`), linked to an `Interview`.

## Getting started

```bash
bun install
bun run dev   # runs frontend + backend via turbo
```

Each app also has its own `README.md` with app-specific setup (`apps/backend`, `apps/frontend`).
