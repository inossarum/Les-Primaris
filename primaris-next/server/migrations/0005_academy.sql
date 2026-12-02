CREATE TABLE academy_sessions (
 operation_id TEXT PRIMARY KEY NOT NULL REFERENCES operations(id),
 instructor TEXT NOT NULL REFERENCES members(subject),
 qualification TEXT NOT NULL CHECK(length(qualification) BETWEEN 1 AND 100),
 configured_by TEXT NOT NULL REFERENCES members(subject),
 configured_at INTEGER NOT NULL
);
CREATE TABLE academy_results (
 operation_id TEXT NOT NULL REFERENCES academy_sessions(operation_id),
 subject TEXT NOT NULL REFERENCES members(subject),
 result TEXT NOT NULL CHECK(result IN ('passed','failed')),
 assessed_by TEXT NOT NULL REFERENCES members(subject),
 assessed_at INTEGER NOT NULL,
 awarded_by TEXT REFERENCES members(subject),
 awarded_at INTEGER,
 revoked_by TEXT REFERENCES members(subject),
 revoked_at INTEGER,
 PRIMARY KEY(operation_id,subject),
 CHECK(subject<>assessed_by),
 CHECK((awarded_at IS NULL AND awarded_by IS NULL) OR (awarded_at IS NOT NULL AND awarded_by IS NOT NULL AND result='passed')),
 CHECK((revoked_at IS NULL AND revoked_by IS NULL) OR (revoked_at IS NOT NULL AND revoked_by IS NOT NULL AND awarded_at IS NOT NULL))
);
CREATE INDEX academy_results_subject ON academy_results(subject);
