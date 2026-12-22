---
name: registry-district
description: Propose and review the phone extension change in a fresh Registry Stack v0.60.0 synthetic district directory. Use for this sample exercise only.
---

# Check a district boundary

Work from a fresh, unstarted `rstack breg init district` sample. Read only `registry.yaml` and `dev-journeys.yaml`. If these are missing or differ from the synthetic contacts exercise, explain the prerequisite and stop. Keep real data, environment files, credentials and logs out of the exercise.

Prepare a unified diff for review. Leave both files untouched. Do not start services.

- In `registry.yaml`, add the optional `extension` field to `contact`. Use a string of 1 to 8 characters and classification `internal`. Add it to `directory-editor` in both `readableFields` and `writableFields`. Preserve all other permissions and `rowBoundaries`.
- In `dev-journeys.yaml`, have `editor` create the contact with extension `"042"` and expect 201. Assert that the same editor reads that string back with 200. Have `foreign-editor` read the same ID and assert 404 with code `resource.not-found`.
- Explain why the leading zero survives and which rule keeps the other district from reading this record. A read by ID and an empty list are different assertions.

If asked to review an existing diff for this exercise, check those invariants instead of proposing a second change. State which checks remain for the developer. File validation alone does not exercise access rules. The first local start needs Docker and runs the startup checks. The separate list query should return an empty list for `foreign-editor`. An expected result is not a test run.
