-- Additive, isolated from the community feed and private inbox.
CREATE TABLE lounge_chat (
 seq INTEGER PRIMARY KEY AUTOINCREMENT,
 id TEXT NOT NULL UNIQUE,
 author TEXT NOT NULL REFERENCES members(subject),
 body TEXT CHECK(body IS NULL OR length(body) BETWEEN 1 AND 1000),
 created_at INTEGER NOT NULL
);
CREATE INDEX lounge_chat_author_time ON lounge_chat(author,created_at);
