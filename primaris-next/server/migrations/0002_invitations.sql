CREATE TABLE recruitment_invites (
 id TEXT PRIMARY KEY NOT NULL,
 code_hash TEXT NOT NULL UNIQUE CHECK(length(code_hash)=64),
 email_hash TEXT NOT NULL CHECK(length(email_hash)=64),
 created_by TEXT NOT NULL REFERENCES members(subject),
 created_at INTEGER NOT NULL,
 expires_at INTEGER NOT NULL,
 revoked_at INTEGER,
 claimed_subject TEXT UNIQUE REFERENCES members(subject) DEFERRABLE INITIALLY DEFERRED,
 CHECK(revoked_at IS NULL OR claimed_subject IS NULL)
);
CREATE TRIGGER recruitment_claim AFTER UPDATE OF claimed_subject ON recruitment_invites
WHEN OLD.claimed_subject IS NULL AND NEW.claimed_subject IS NOT NULL
BEGIN
 INSERT INTO members(subject,role,status) VALUES (NEW.claimed_subject,'candidate','pending');
END;
