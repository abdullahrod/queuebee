# Queuebee API – Integration guide

This document describes how to integrate the Queuebee API with a **Next.js** frontend or a **Flutter** mobile app. The API is versioned and returns consistent success/error shapes.

---

## Base URLs

Use the appropriate base URL for your environment. All API routes live under **`/api/v1`**.

| Environment | Base URL (full API root) |
|-------------|---------------------------|
| Local (default port) | `http://localhost:3000/api/v1` |
| Local (Docker, port 3001) | `http://localhost:3001/api/v1` |
| Staging | `https://staging-api.yourdomain.com/api/v1` |
| Production | `https://api.yourdomain.com/api/v1` |

- **Next.js:** Set `NEXT_PUBLIC_API_BASE_URL` to the full API root (e.g. `http://localhost:3000/api/v1`) so the client can call `${process.env.NEXT_PUBLIC_API_BASE_URL}/auth/signup`, etc.
- **Flutter:** See [Flutter networking](#flutter-networking) below for emulator and device URLs.

---

## Authentication

- The API uses **JWT access tokens only** (no refresh tokens).
- Token lifetime is configurable (default 7 days) via `JWT_EXPIRES_IN`.

### Flow

1. **Sign up or login**
   - `POST /auth/signup` – body: `{ "email", "password", "fullName", "phone?" }`
   - `POST /auth/login` – body: `{ "email", "password" }`
2. Response includes `data.token` and `data.user`. Store the **token**.
3. For every protected request, send:
   - Header: `Authorization: Bearer <accessToken>`

Example (fetch):

```js
const res = await fetch(`${API_BASE_URL}/auth/login`, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ email: 'user@example.com', password: 'secret' }),
});
const json = await res.json();
if (json.success) {
  const token = json.data.token;
  // use token in subsequent requests
  const me = await fetch(`${API_BASE_URL}/me`, {
    headers: { Authorization: `Bearer ${token}` },
  });
}
```

---

## Success format (all 2xx responses)

Every successful response has this shape:

```json
{
  "success": true,
  "data": <payload>,
  "meta": {
    "timestamp": "2025-01-15T12:00:00.000Z",
    "path": "/api/v1/me"
  }
}
```

- `data` can be an object, array, or primitive depending on the endpoint.
- `meta.timestamp` is ISO 8601; `meta.path` is the request path.

---

## Error format (all non-2xx responses)

Every error response has this shape:

```json
{
  "success": false,
  "error": {
    "statusCode": 400,
    "message": "Human readable message.",
    "errorCode": "VALIDATION_ERROR",
    "details": []
  },
  "meta": {
    "timestamp": "2025-01-15T12:00:00.000Z",
    "path": "/api/v1/auth/signup"
  }
}
```

- **statusCode:** HTTP status code.
- **message:** Human-readable message; safe to show in the UI.
- **errorCode:** Stable code for client logic. Possible values:
  - `VALIDATION_ERROR` – invalid body/query (400)
  - `UNAUTHORIZED` – missing or invalid token (401)
  - `FORBIDDEN` – valid token but insufficient permissions (403)
  - `NOT_FOUND` – resource not found (404)
  - `CONFLICT` – e.g. email/phone already in use (409)
  - `INTERNAL_ERROR` – server error (500)
- **details:** Optional; often an array of validation messages for 400.

### Example error responses

**400 Validation**

```json
{
  "success": false,
  "error": {
    "statusCode": 400,
    "message": "Please enter a valid email address.",
    "errorCode": "VALIDATION_ERROR",
    "details": ["email must be an email"]
  },
  "meta": { "timestamp": "2025-01-15T12:00:00.000Z", "path": "/api/v1/auth/signup" }
}
```

**401 Unauthorized**

```json
{
  "success": false,
  "error": {
    "statusCode": 401,
    "message": "Please sign in again. Your session may have expired.",
    "errorCode": "UNAUTHORIZED"
  },
  "meta": { "timestamp": "2025-01-15T12:00:00.000Z", "path": "/api/v1/me" }
}
```

**403 Forbidden**

```json
{
  "success": false,
  "error": {
    "statusCode": 403,
    "message": "You don't have permission to do that.",
    "errorCode": "FORBIDDEN"
  },
  "meta": { "timestamp": "2025-01-15T12:00:00.000Z", "path": "/api/v1/admin/services" }
}
```

**404 Not found**

```json
{
  "success": false,
  "error": {
    "statusCode": 404,
    "message": "We couldn't find that appointment.",
    "errorCode": "NOT_FOUND"
  },
  "meta": { "timestamp": "2025-01-15T12:00:00.000Z", "path": "/api/v1/appointments/abc-123" }
}
```

---

## Pagination

List endpoints that support pagination use **page + limit**:

- Query: `?page=1&limit=10` (defaults may vary; typically page 1, limit 10–20).
- Response `data` is an object with:
  - `items` – array of results
  - `meta` – may include `total`, `page`, `limit`, `totalPages` (see each endpoint; the API’s global `meta` is always `timestamp` + `path`).

Example: `GET /api/v1/services?page=1&limit=10` returns `data.items` and pagination info in `data.meta`.

---

## Running locally and testing

1. **Start the API**
   ```bash
   npm run start:dev
   ```
   Default: `http://localhost:3000`.

2. **Swagger UI**
   - Open `http://localhost:3000/docs`.
   - Use **Try it out** on any endpoint.
   - For protected routes: **Authorize** → enter `Bearer <token>` or just the token (Swagger adds `Bearer `).

3. **OpenAPI JSON**
   - Raw spec: `http://localhost:3000/docs-json`.
   - Use this URL to import the API into **Postman** or other tools (Import → Link → paste `/docs-json` URL).

4. **Postman**
   - Import from: `http://localhost:3000/docs-json` (with server running).
   - Set env var `baseUrl` = `http://localhost:3000/api/v1` and use `{{baseUrl}}/auth/login`, etc.

---

## Flutter networking

Use the correct base URL for the runtime:

| Context | Base (replace PORT with your API port, e.g. 3000) |
|---------|---------------------------------------------------|
| **Android emulator** | `http://10.0.2.2:PORT` (10.0.2.2 is the host’s localhost) |
| **iOS simulator** | `http://localhost:PORT` |
| **Real device (same LAN)** | `http://<LAN_IP>:PORT` (e.g. `http://192.168.1.97:3000`) |

API root: `{base}/api/v1` (e.g. `http://10.0.2.2:3000/api/v1`).

- Ensure the server’s `CORS_ORIGINS` includes your Flutter origin or use `*` in development.
- On a real device, use your machine’s LAN IP so the device can reach the API.

---

## Next.js

- Set **`NEXT_PUBLIC_API_BASE_URL`** to the full API root, e.g. `http://localhost:3000/api/v1`.
- Use it for server or client requests: `fetch(\`${process.env.NEXT_PUBLIC_API_BASE_URL}/auth/login\`, ...)`.
- Send `Authorization: Bearer <token>` for protected routes; handle 401 by redirecting to login or refreshing.

---

## Safety (API server)

- **Tokens:** The API does not log request bodies or the `Authorization` header; tokens are never written to logs.
- **Errors in production:** When `NODE_ENV=production`, non-HTTP exceptions return a generic message to the client; stack traces are logged server-side only and never sent in the response.

---

## Environment variables (API server)

See **`.env.example`** for all options. Key ones for integration:

- **PORT** – API port (default 3000).
- **CORS_ORIGINS** – Comma-separated allowed origins (e.g. `http://localhost:3001,http://10.0.2.2:3000`). Use `*` for dev only.
- **JWT_SECRET** – Secret for signing tokens.
- **JWT_EXPIRES_IN** – Token TTL (e.g. `7d`).

---

## Summary

- Base path: **`/api/v1`**.
- Auth: **login/signup** → get **token** → send **`Authorization: Bearer <token>`**.
- Success: **`{ success: true, data, meta: { timestamp, path } }`**.
- Error: **`{ success: false, error: { statusCode, message, errorCode, details? }, meta: { timestamp, path } }`**.
- Pagination: **page** + **limit**; list responses include `items` and pagination meta where applicable.
- Swagger: **`/docs`** (UI), **`/docs-json`** (OpenAPI JSON for Postman etc.).
- Flutter: Android emulator **10.0.2.2:PORT**, iOS simulator **localhost:PORT**, device **LAN_IP:PORT**.
