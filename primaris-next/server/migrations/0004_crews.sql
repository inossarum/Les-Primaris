CREATE TABLE operation_crew (
 operation_id TEXT NOT NULL,
 subject TEXT NOT NULL,
 crew TEXT CHECK(crew IS NULL OR length(crew) BETWEEN 1 AND 40),
 model_id TEXT,
 position TEXT CHECK(position IS NULL OR position IN ('pilot','copilot','gunner','engineer','medic','cargo','scout','passenger')),
 seat INTEGER CHECK(seat IS NULL OR seat BETWEEN 1 AND 64),
 attendance TEXT NOT NULL DEFAULT 'unconfirmed' CHECK(attendance IN ('unconfirmed','present','absent')),
 revision INTEGER NOT NULL DEFAULT 1 CHECK(revision>=1),
 updated_by TEXT NOT NULL REFERENCES members(subject),
 updated_at INTEGER NOT NULL,
 PRIMARY KEY(operation_id,subject),
 FOREIGN KEY(operation_id,subject) REFERENCES operation_participants(operation_id,subject) ON DELETE CASCADE,
 UNIQUE(operation_id,crew,seat),
 CHECK((crew IS NULL AND model_id IS NULL AND position IS NULL AND seat IS NULL) OR (crew IS NOT NULL AND model_id IS NOT NULL AND position IS NOT NULL AND seat IS NOT NULL))
);
