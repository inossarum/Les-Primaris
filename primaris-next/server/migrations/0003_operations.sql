CREATE TABLE operations (
 id TEXT PRIMARY KEY NOT NULL,
 title TEXT NOT NULL CHECK(length(title) BETWEEN 1 AND 100),
 sector TEXT NOT NULL CHECK(sector IN ('Civil','Militaire')),
 kind TEXT NOT NULL CHECK(length(kind) BETWEEN 1 AND 60),
 location TEXT NOT NULL CHECK(length(location) BETWEEN 1 AND 100),
 description TEXT NOT NULL CHECK(length(description) BETWEEN 1 AND 1200),
 starts_at INTEGER NOT NULL,
 capacity INTEGER NOT NULL CHECK(capacity BETWEEN 1 AND 64),
 status TEXT NOT NULL DEFAULT 'open' CHECK(status IN ('open','closed','completed','cancelled')),
 creator TEXT NOT NULL REFERENCES members(subject),
 revision INTEGER NOT NULL DEFAULT 0 CHECK(revision>=0),
 created_at INTEGER NOT NULL
);
CREATE INDEX operations_start ON operations(starts_at);
CREATE TABLE operation_participants (
 operation_id TEXT NOT NULL REFERENCES operations(id),
 subject TEXT NOT NULL REFERENCES members(subject),
 joined_at INTEGER NOT NULL,
 PRIMARY KEY(operation_id,subject)
);
CREATE INDEX operations_participant_subject ON operation_participants(subject);
