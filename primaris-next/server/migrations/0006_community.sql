CREATE TABLE community_entries (
 id TEXT PRIMARY KEY NOT NULL,
 parent_id TEXT REFERENCES community_entries(id),
 author TEXT NOT NULL REFERENCES members(subject),
 body TEXT NOT NULL CHECK(length(body) BETWEEN 1 AND 2000),
 created_at INTEGER NOT NULL,
 hidden_at INTEGER,
 hidden_by TEXT REFERENCES members(subject),
 CHECK(id<>parent_id),
 CHECK((hidden_at IS NULL AND hidden_by IS NULL) OR (hidden_at IS NOT NULL AND hidden_by IS NOT NULL))
);
CREATE INDEX community_feed ON community_entries(parent_id,hidden_at,created_at,id);
CREATE INDEX community_author ON community_entries(author,created_at);
