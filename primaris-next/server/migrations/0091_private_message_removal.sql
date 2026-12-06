-- The original message text is overwritten when withdrawn. The remaining
-- row is excluded from all readers and keeps only ordering and quota metadata.
ALTER TABLE communication_messages
 ADD COLUMN is_removed INTEGER NOT NULL DEFAULT 0 CHECK(is_removed IN (0,1));
