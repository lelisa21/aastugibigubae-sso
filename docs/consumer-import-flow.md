# One-time consumer data handoff

The bootstrap endpoint is a one-time handoff of the canonical mock dataset to each consuming system. The consuming system should fetch it on its **backend**, import it into its own database, and serve its application from that local database afterward. Keep the API key on the server. This is initial provisioning, not ongoing synchronization or a live dependency on this API.

Recommended sequence:

1. Request `GET /api/v1/bootstrap` once with `x-api-key` from the consuming backend.
2. Check `success === true` and require a `data.schema_version` supported by that consumer. Store the schema version and `generated_at` with the consumer's import record.
3. Validate the complete payload against the canonical contract before writing any data. Reject unknown versions or invalid required fields rather than silently reshaping them.
4. In one database transaction, import groups by `group_id`, sub-groups by `sub_group_id`, and users by `id` (or the agreed unique `student_id`).
5. Import every user-group and user-sub-group service record from each user's `groups` array by `group_membership_id` and `sub_group_membership_id`, preserving position, required `start_date`, nullable `end_date`, and stable group/sub-group IDs. Keep ended records as history.
6. Commit the import and mark initial provisioning complete. From that point, the consuming system reads and changes its own database; it does not need this API for normal application behavior.

Import each user's `registration_permission` object as well; it represents delegated permission and should not be inferred from the user role. Bootstrap includes the literal `password` field so every consumer receives the same complete source shape. Ordinary user lookup endpoints omit it.

Treat `groups`, each group's `sub_groups`, `language.list`, `previous_service.list`, and `permissions` as arrays, including when empty. Do not use array position as an identifier. Do not infer a user's group membership from the catalog; use only the user's `groups` assignments. Preserve `null`, string phone numbers, and string student IDs. Keep field names, types, enum values, null behavior, and nesting exactly as published so every consuming system imports the same shape.

## Contract stability

All consuming systems use the same canonical payload; do not create system-specific variants. `schema_version` identifies the payload format, not a request to poll for changes. Keep existing fields and meanings stable. Publish a new version when the agreed shape changes, document migration implications, and coordinate a new import only when the central dataset or contract is intentionally handed off again. A consumer must never guess at an unsupported format.

## Suggested database uniqueness

- `groups.group_id` unique
- `sub_groups.sub_group_id` unique
- `users.id` unique
- `users.student_id` unique
- `users.phone_number` unique
- Use assignment IDs or a stable composite key that includes the service period; `(user_id, group_id)` alone is not unique when a user can return to the same group and needs multiple historical records.

