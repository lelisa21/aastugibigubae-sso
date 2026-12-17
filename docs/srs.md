# Software Requirements Specification

## 1. Purpose and source of truth

This service provides one canonical mock dataset for other systems to import into their own databases. A consuming system imports the bootstrap payload once, then uses its local database. This service is not an ongoing synchronization dependency.

`src/data/mock-data.json` is the source of truth for the data shape and fixture values. Types, API projections, examples, and documentation must match this file. Do not edit or regenerate the curated fixture as part of routine code changes. Do not add fields to the payload unless the canonical JSON is intentionally revised and all consumers can coordinate the format change.

All consuming systems receive the same field names, nesting, value types, enum values, array behavior, and null behavior. `schema_version` identifies the data contract. Consumers validate it and reject unsupported versions rather than guessing how to map them.

## 2. Dataset structure

The root object contains:

| Field | Type | Meaning |
|---|---|---|
| `schema_version` | string | Canonical payload format version |
| `generated_at` | ISO 8601 timestamp | When the fixture snapshot was generated |
| `groups` | array | Group catalog, including each group's subgroup catalog |
| `users` | array | User records and their group service assignments |

Each catalog group has `group_id`, `group_name`, and `sub_groups`. Each catalog subgroup has `sub_group_id` and `sub_group_name`. IDs are stable identifiers; consumers must not use array position or names as keys.

Each user contains the following fields:

| Category | Fields |
|---|---|
| Identity and contact | `id`, `first_name`, `father_name`, `grandfather_name`, `christian_name`, `phone_number`, `second_phone_number`, `student_id`, `gender` |
| Academic | `year`, `department`, `section`, `dorm`, `block` |
| Church information | `language`, `confession_father`, `confession_father_name`, `confession_father_phone_number`, `previous_service` |
| Roles and permissions | `role`, `permissions`, `admin`, `registration_permission`, `registration_status` |
| Organization | `groups` |
| Record metadata and mock credential | `created_at`, `updated_at`, `password` |

Optional data uses explicit `null` where present in the fixture. Phone numbers, student IDs, IDs, passwords, and timestamps are strings. Do not cast them to numbers or replace null with an empty string.

## 3. Roles and positions

`role` has the values `student` and `member`. There is no `membership_status` field: use `role` to distinguish students from organizational members. Do not derive a different status field in the shared payload.

`admin` is a separate field and has the values `sub_admin`, `admin`, `super_admin`, or `null`.

Organizational leadership is a position on a service assignment, not a user role. A group assignment's `position` is `leader`, `vice_leader`, `secretary`, or `null`. A subgroup assignment's `position` is `member`, `leader`, `vice_leader`, or `secretary`.

`registration_status` is present in the fixture and must be preserved. The current fixture uses `approved`. Do not add account activation, membership review, or membership approval fields that are not in the JSON.

## 4. Arrays and service history

Keep all array fields as arrays, including when empty:

- Root `groups` and `users`.
- Catalog `groups[].sub_groups`.
- User `permissions` and `groups`.
- `language.list` and `previous_service.list`.
- Each user group assignment's `sub_groups` array.

User `groups` entries represent service assignments and contain `group_membership_id`, `group_id`, `group_name`, `position`, `start_date`, `end_date`, and `sub_groups`. Each user subgroup assignment contains `sub_group_membership_id`, `sub_group_id`, `sub_group_name`, `position`, `start_date`, and `end_date`.

Assignment IDs identify service records and must be retained during import. `start_date` is an ISO 8601 date (`YYYY-MM-DD`). `end_date` is either an ISO 8601 date or `null` for ongoing service. Preserve every assignment and its position; do not infer a user's assignments from the group catalog.

## 5. Password and sign-in behavior

The mock dataset has a literal string field named `password`. This project does not hash or rewrite it. The complete bootstrap payload includes the exact password field so every consuming system gets the same source shape. Sign-in compares the submitted password string with the mock record and returns a JWT plus the profile without its password. Other user profile endpoints also omit the password. Request API-key verification is disabled for now.

The JSON fixture is read-only at runtime. This API has no password-change endpoint and does not write updates back to the canonical file. Consuming systems own their local database and authentication behavior after the one-time import. The fixture is mock integration data, not a production credential store.

## 6. One-time import requirements

1. The consumer requests `GET /api/v1/bootstrap` once from its backend.
2. It validates `success`, `schema_version`, all required fields, IDs, and assignment dates before writing data.
3. It imports groups, subgroups, users, passwords, and service assignments into its own database in one transaction, preserving IDs, arrays, nulls, and field types.
4. It stores `schema_version` and `generated_at` with its local import record, then marks initial provisioning complete.
5. Normal application reads and changes use the consumer's database; they do not call this service to synchronize.

Contract changes must be intentional, documented, assigned a new schema version, and coordinated with consumers before adoption. Do not create consumer-specific payload formats.

## 7. API endpoints

| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| GET | `/` | Public | Hosting platform health check |
| GET | `/api/v1/health` | Public | Health check |
| GET | `/api/v1/groups` | Public | Read group and subgroup catalog |
| GET | `/api/v1/groups/:groupId` | Public | Read one catalog group |
| GET | `/api/v1/bootstrap` | Public for now | One-time canonical dataset export |
| GET | `/api/v1/users` | Public for now | Read user profiles; optional filters are `role`, `admin`, `student_id`, and `group_id` |
| GET | `/api/v1/users/:userId` | Public for now | Read one profile |
| POST | `/api/v1/auth/sign-in` | Public | Verify a mock student ID/password and issue a JWT |

The bootstrap response includes the dataset's literal `password` values. Normal user profile responses omit `password`.
