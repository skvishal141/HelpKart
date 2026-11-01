# CampusKart Frontend

React + TypeScript client for the existing CampusKart Spring Boot backend (`http://localhost:8080`).

This app does not mock APIs. Every request maps to a controller in `campuskart-backend`.

## Setup

1. Start PostgreSQL and the Spring Boot backend on port 8080.
2. Install Node.js 20+, then from this folder:

```bash
npm install
npm run dev
```

3. Open `http://localhost:5173`.

The Vite dev server proxies `/api` and `/ws-chat` to `http://localhost:8080`. Keep `VITE_API_BASE_URL` empty in `.env` so the browser talks to Vite and avoids the backend’s missing REST CORS config.

`.env.example` shows the direct backend URL:

```
VITE_API_BASE_URL=http://localhost:8080
VITE_WS_BASE_URL=http://localhost:8080
```

Use those values only after adding CORS on the backend.

```bash
npm run build
```

## Session storage

The JWT is stored in `localStorage` under `campuskart.auth` so a 24-hour token can survive reloads. Any XSS in this origin can read it. The frontend never stores passwords or the JWT signing secret.

## Backend notes the UI cannot hide

See the final report in the implementation conversation for CORS, WebSocket JWT handshake, OTP leakage, and the commented-out escrow refund.
