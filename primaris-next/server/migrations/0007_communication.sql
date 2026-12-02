CREATE TABLE communication_contacts (
 id TEXT PRIMARY KEY NOT NULL,
 subject TEXT NOT NULL UNIQUE REFERENCES members(subject)
);
CREATE TABLE communication_messages (
 id TEXT PRIMARY KEY NOT NULL,
 sender TEXT NOT NULL REFERENCES members(subject),
 recipient TEXT NOT NULL REFERENCES members(subject),
 body TEXT NOT NULL CHECK(length(body) BETWEEN 1 AND 2000),
 created_at INTEGER NOT NULL,
 read_at INTEGER,
 CHECK(sender<>recipient)
);
CREATE INDEX communication_inbox ON communication_messages(recipient,created_at,id);
CREATE INDEX communication_outbox ON communication_messages(sender,created_at,id);
CREATE TABLE community_reports (
 id TEXT PRIMARY KEY NOT NULL,
 entry_id TEXT NOT NULL REFERENCES community_entries(id),
 reporter TEXT NOT NULL REFERENCES members(subject),
 reason TEXT NOT NULL CHECK(reason IN ('spam','harassment','inappropriate','other')),
 created_at INTEGER NOT NULL,
 decision TEXT CHECK(decision IN ('dismissed','upheld')),
 resolved_by TEXT REFERENCES members(subject),
 resolved_at INTEGER,
 UNIQUE(entry_id,reporter),
 CHECK((decision IS NULL AND resolved_by IS NULL AND resolved_at IS NULL) OR (decision IS NOT NULL AND resolved_by IS NOT NULL AND resolved_at IS NOT NULL))
);
CREATE INDEX community_reports_queue ON community_reports(decision,created_at,id);

INSERT INTO communication_contacts(id,subject) SELECT lower(hex(randomblob(4))||'-'||hex(randomblob(2))||'-4'||substr(hex(randomblob(2)),2)||'-8'||substr(hex(randomblob(2)),2)||'-'||hex(randomblob(6))),subject FROM members;
CREATE TRIGGER communication_contact_new AFTER INSERT ON members BEGIN
 INSERT INTO communication_contacts(id,subject) VALUES (lower(hex(randomblob(4))||'-'||hex(randomblob(2))||'-4'||substr(hex(randomblob(2)),2)||'-8'||substr(hex(randomblob(2)),2)||'-'||hex(randomblob(6))),NEW.subject);
END;
