# Orthodox Directory API (Mock / Integration Starter)

A small **Node.js + Express + TypeScript** REST API that serves the agreed user, group, and sub-group contract from a JSON file. It does not require PostgreSQL, MongoDB, Prisma, or any other database.

The intended integration is:

1. Your service hosts this API and maintains the canonical mock data in `src/data/mock-data.json`.
2. A consuming website calls `GET /api/v1/bootstrap` using its server-side API key.
3. The consuming website validates the response and upserts `groups`, `sub_groups`, and `users` into its own database using the stable IDs supplied by this API.
4. The consuming website owns its local database, local authorization rules, and any later changes to its own copy.

> **Important:** This is a mock/integration contract starter, not a production identity provider. The included profiles and passwords are fictional test data. Before real deployment, add HTTPS, rate limiting, audit logging, key rotation, access scopes per client, backups, and a proper account provisioning/credential-delivery flow. Do not expose this demo's six-digit passwords as a production authentication mechanism.

## Requirements

- Node.js 20+
- npm

## Run locally

```bash
npm install
cp .env.example .env
```

Set strong values for `JWT_SECRET` and `BOOTSTRAP_API_KEY` in `.env`, then:

```bash
npm run dev
```

The API listens at `http://localhost:4000/api/v1` by default.

To regenerate all mock records and their initial passwords:

```bash
npm run seed
```

**Warning:** `npm run seed` replaces `src/data/mock-data.json`, generating new IDs and passwords. Do not run it after a consuming application has imported the existing IDs unless you intentionally want a new dataset.

## Endpoints

| Method | Endpoint | Purpose | Access |
|---|---|---|---|
| GET | `/api/v1/health` | Health check | Public |
| GET | `/api/v1/groups` | Full group and sub-group catalog | Public |
| GET | `/api/v1/groups/:groupId` | One group and its sub-groups | Public |
| GET | `/api/v1/bootstrap` | Complete versioned import payload | `x-api-key` |
| GET | `/api/v1/users` | User list; supports filters | `x-api-key` |
| GET | `/api/v1/users/:userId` | One user | `x-api-key` |
| POST | `/api/v1/auth/sign-in` | Demo sign-in using student ID and initial password | Public |
| POST | `/api/v1/auth/change-password` | Change initial password | Bearer token |

### Bootstrap import

```http
GET /api/v1/bootstrap
x-api-key: YOUR_BOOTSTRAP_API_KEY
```

The response contains:

```json
{
  "success": true,
  "data": {
    "schema_version": "1.0.0",
    "generated_at": "2026-12-13T00:00:00.000Z",
    "groups": [
      {
        "group_id": "c...",
        "group_name": "የመዝሙርና ሥነ ጥበባትክፍል",
        "sub_groups": [
          {
            "sub_group_id": "c...",
            "sub_group_name": "የመዝሙር ንዑስ ክፍል"
          }
        ]
      }
    ],
    "users": []
  },
  "meta": {
    "group_count": 11,
    "sub_group_count": 33,
    "user_count": 38
  }
}
```

The full `users` array is intentionally omitted from this short example. The actual response contains 38 complete fictional user profiles. Password hashes are never included.

### Export initial demo passwords (testing only)

The six-digit initial password is generated with a cryptographically secure random number generator and stored as a string, so values such as `004219` keep their leading zeroes. The user ID is a CUID2 and is separate from the password.

To include the initial demo passwords in a one-time integration export, send both headers:

```http
GET /api/v1/bootstrap?include_credentials=true
x-api-key: YOUR_BOOTSTRAP_API_KEY
x-bootstrap-api-key: YOUR_BOOTSTRAP_API_KEY
```

The response includes `initial_password` for each demo user. It does not expose the stored password hash. Treat this endpoint as sensitive and use it only over HTTPS from a trusted server. Never put either API key in browser/mobile frontend code.

### User filters

```http
GET /api/v1/users?role=member
GET /api/v1/users?admin=sub_admin
GET /api/v1/users?group_id=GROUP_CUID
GET /api/v1/users?student_id=ETS1001/17
```

All `/users` endpoints require `x-api-key`.

### Sign in

```http
POST /api/v1/auth/sign-in
Content-Type: application/json

{
  "student_id": "ETS1001/17",
  "password": "six-digit-password-from-protected-bootstrap"
}
```

Successful response includes a JWT, `must_change_password`, and the user profile. It never includes `password_hash` or `initial_password`.

### Change password

```http
POST /api/v1/auth/change-password
Authorization: Bearer ACCESS_TOKEN
Content-Type: application/json

{
  "current_password": "123456",
  "new_password": "a-strong-new-password"
}
```

The demo API writes the updated password hash back to the JSON file and clears `initial_password` and `must_change_password`.

## Data contract notes

- `id`, `group_id`, and `sub_group_id` are stable CUID-style IDs. The seed script uses CUID2 for newly generated records.
- `student_id` and phone numbers are strings. Do not cast them to numbers.
- `groups` is always an array. `groups: []` means the user has no group assignment.
- `sub_groups` is always an array. A group may have no sub-groups.
- `position` is assignment-specific. Group positions are `leader`, `vice_leader`, `secretary`, or `null`; sub-group positions are `member`, `leader`, `vice_leader`, or `secretary`.
- A user is not automatically assigned to every group. The mock dataset has one test user assigned to each sub-group and one user for the group without sub-groups.
- `role` (`student` / `member`) is separate from `admin` (`sub_admin` / `admin` / `super_admin` / `null`).
- `registration_permission` records whether a member has been explicitly allowed to register other users, including who granted it and when.
- `registration_status`, `membership_status`, and `is_account_activated` are separate concepts.
- `hashed_password` is never returned. The implementation stores a scrypt hash internally as `password_hash`.
- Optional fields are present with explicit `null` values where appropriate.

## Deployment

The project can run on any Node.js host (Render, Railway, Fly.io, VPS, or a container host):

```bash
npm install
npm run build
npm start
```

Set these environment variables in the host dashboard:

- `NODE_ENV=production`
- `PORT` (usually supplied by the host)
- `API_BASE_PATH=/api/v1`
- `JWT_SECRET` (long, unique, random secret)
- `JWT_EXPIRES_IN=1h`
- `BOOTSTRAP_API_KEY` (long, unique, random key)
- `CORS_ORIGIN` (comma-separated trusted origins, or `*` for local testing only)

**File persistence warning:** password changes update the JSON file on disk. Some serverless/ephemeral hosting platforms discard filesystem changes on redeploy/restart. Use a persistent volume or disable password-change persistence there. For a real production service with multiple instances, replace the JSON file with a database.

## Project layout

```text
src/
  data/mock-data.json      # Canonical file-backed mock dataset
  middleware/auth.ts       # JWT authentication middleware
  routes/api.ts             # REST endpoints
  security.ts               # Password verification
  server.ts                 # Express app
  store.ts                  # JSON file read/write
  types.ts                  # Shared API types
scripts/
  seed.ts                   # Regenerate CUID2 IDs and demo accounts
```
