-- Compact invalidation counters for Comm-Link. Do not copy message bodies.
CREATE TABLE comm_sync_global (
 id INTEGER PRIMARY KEY CHECK(id=1),
 contacts_version INTEGER NOT NULL DEFAULT 0,
 lounge_version INTEGER NOT NULL DEFAULT 0
);
INSERT INTO comm_sync_global(id) VALUES(1);
CREATE TABLE comm_sync_inbox (
 subject TEXT PRIMARY KEY NOT NULL,
 version INTEGER NOT NULL
) WITHOUT ROWID;
CREATE TABLE comm_sync_threads (
 left_subject TEXT NOT NULL,
 right_subject TEXT NOT NULL,
 version INTEGER NOT NULL,
 PRIMARY KEY(left_subject,right_subject)
) WITHOUT ROWID;

CREATE TRIGGER comm_sync_sent AFTER INSERT ON communication_messages BEGIN
 INSERT INTO comm_sync_inbox(subject,version) VALUES(NEW.sender,1) ON CONFLICT(subject) DO UPDATE SET version=version+1;
 INSERT INTO comm_sync_inbox(subject,version) VALUES(NEW.recipient,1) ON CONFLICT(subject) DO UPDATE SET version=version+1;
 INSERT INTO comm_sync_threads(left_subject,right_subject,version) VALUES(min(NEW.sender,NEW.recipient),max(NEW.sender,NEW.recipient),1) ON CONFLICT(left_subject,right_subject) DO UPDATE SET version=version+1;
END;

CREATE TRIGGER comm_sync_retracted AFTER UPDATE OF is_removed ON communication_messages WHEN OLD.is_removed IS NOT NEW.is_removed BEGIN
 INSERT INTO comm_sync_inbox(subject,version) VALUES(NEW.sender,1) ON CONFLICT(subject) DO UPDATE SET version=version+1;
 INSERT INTO comm_sync_inbox(subject,version) VALUES(NEW.recipient,1) ON CONFLICT(subject) DO UPDATE SET version=version+1;
 INSERT INTO comm_sync_threads(left_subject,right_subject,version) VALUES(min(NEW.sender,NEW.recipient),max(NEW.sender,NEW.recipient),1) ON CONFLICT(left_subject,right_subject) DO UPDATE SET version=version+1;
END;

CREATE TRIGGER comm_sync_read AFTER UPDATE OF read_at ON communication_messages WHEN OLD.read_at IS NOT NEW.read_at AND OLD.is_removed=NEW.is_removed BEGIN
 INSERT INTO comm_sync_inbox(subject,version) VALUES(NEW.recipient,1) ON CONFLICT(subject) DO UPDATE SET version=version+1;
 INSERT INTO comm_sync_threads(left_subject,right_subject,version) VALUES(min(NEW.sender,NEW.recipient),max(NEW.sender,NEW.recipient),1) ON CONFLICT(left_subject,right_subject) DO UPDATE SET version=version+1;
END;

CREATE TRIGGER comm_sync_pruned AFTER DELETE ON communication_messages BEGIN
 INSERT INTO comm_sync_inbox(subject,version) VALUES(OLD.sender,1) ON CONFLICT(subject) DO UPDATE SET version=version+1;
 INSERT INTO comm_sync_inbox(subject,version) VALUES(OLD.recipient,1) ON CONFLICT(subject) DO UPDATE SET version=version+1;
 INSERT INTO comm_sync_threads(left_subject,right_subject,version) VALUES(min(OLD.sender,OLD.recipient),max(OLD.sender,OLD.recipient),1) ON CONFLICT(left_subject,right_subject) DO UPDATE SET version=version+1;
END;

CREATE TRIGGER comm_sync_member_insert AFTER INSERT ON members BEGIN
 UPDATE comm_sync_global SET contacts_version=contacts_version+1 WHERE id=1;
END;

CREATE TRIGGER comm_sync_member_update AFTER UPDATE OF callsign,rp_name,role,status ON members WHEN OLD.callsign IS NOT NEW.callsign OR OLD.rp_name IS NOT NEW.rp_name OR OLD.role IS NOT NEW.role OR OLD.status IS NOT NEW.status BEGIN
 UPDATE comm_sync_global SET contacts_version=contacts_version+1 WHERE id=1;
END;

CREATE TRIGGER comm_sync_member_delete AFTER DELETE ON members BEGIN
 UPDATE comm_sync_global SET contacts_version=contacts_version+1 WHERE id=1;
END;

CREATE TRIGGER comm_sync_lounge_insert AFTER INSERT ON lounge_chat BEGIN
 UPDATE comm_sync_global SET lounge_version=lounge_version+1 WHERE id=1;
END;

CREATE TRIGGER comm_sync_lounge_update AFTER UPDATE OF body ON lounge_chat WHEN OLD.body IS NOT NEW.body BEGIN
 UPDATE comm_sync_global SET lounge_version=lounge_version+1 WHERE id=1;
END;

CREATE TRIGGER comm_sync_lounge_delete AFTER DELETE ON lounge_chat BEGIN
 UPDATE comm_sync_global SET lounge_version=lounge_version+1 WHERE id=1;
END;

