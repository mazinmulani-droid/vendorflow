// Submission ids are UUIDs. Anything else is rejected before touching the database.
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const isSubmissionId = (value) => UUID.test(value ?? "");
