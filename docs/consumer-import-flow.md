# Consumer-side import flow

The consuming website should import the bootstrap payload on its **backend**, not from a browser or mobile app. Keep the API key on the server.

Recommended sequence:

1. Request `GET /api/v1/bootstrap` with `x-api-key`.
2. Check `success === true` and read `data.schema_version`.
3. Validate the response against the agreed contract.
4. In one database transaction, upsert groups by `group_id`, sub-groups by `sub_group_id`, and users by `id` (or the agreed unique `student_id`).
5. Upsert user-group and user-sub-group assignments using the IDs included in each user's `groups` array.
6. Store `schema_version` and `generated_at` as the last successful import marker.
7. Make the import idempotent: fetching the same payload twice must not create duplicate rows.

Import each user’s `registration_permission` object as well; it represents delegated permission and should not be inferred from the user role.

Do not use array position as an identifier. Do not infer a user's group membership from the catalog; use only the user's `groups` assignments. Preserve `null`, string phone numbers, and string student IDs.

## Suggested database uniqueness

- `groups.group_id` unique
- `sub_groups.sub_group_id` unique
- `users.id` unique
- `users.student_id` unique
- `users.phone_number` unique
- `(user_id, group_id)` unique on group assignments
- `(user_id, sub_group_id)` unique on sub-group assignments

If you request `include_credentials=true` for local integration testing, securely handle the initial passwords and immediately hash them in the consuming application's own authentication system. Never persist plaintext passwords.
