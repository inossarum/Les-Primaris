-- Scope each page and its badges to current records and to the caller's pair.
CREATE INDEX comm_visible_inbox ON communication_messages(recipient,created_at DESC,id DESC) WHERE is_removed=0;
CREATE INDEX comm_visible_outbox ON communication_messages(sender,created_at DESC,id DESC) WHERE is_removed=0;
CREATE INDEX comm_visible_pair ON communication_messages(sender,recipient,created_at DESC,id DESC) WHERE is_removed=0;
CREATE INDEX comm_unread_pair ON communication_messages(recipient,sender) WHERE is_removed=0 AND read_at IS NULL;
CREATE INDEX comm_removed_pair ON communication_messages(sender,recipient) WHERE is_removed=1;
