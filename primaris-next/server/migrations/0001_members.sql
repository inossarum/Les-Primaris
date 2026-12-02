-- CANDIDATE ONLY — no remote migration executed. Server owns these rows.
PRAGMA foreign_keys=ON;
CREATE TABLE members (
  subject TEXT PRIMARY KEY NOT NULL CHECK(length(subject) BETWEEN 1 AND 200),
  role TEXT NOT NULL DEFAULT 'candidate' CHECK(role IN ('candidate','member','moderator','administrator')),
  status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','active','suspended')),
  callsign TEXT NOT NULL DEFAULT '' CHECK(length(callsign)<=40),
  rp_name TEXT NOT NULL DEFAULT '' CHECK(length(rp_name)<=80),
  desired_department TEXT NOT NULL DEFAULT '' CHECK(length(desired_department)<=60),
  bio TEXT NOT NULL DEFAULT '' CHECK(length(bio)<=500),
  assigned_department TEXT,
  rank_id TEXT,
  revision INTEGER NOT NULL DEFAULT 0 CHECK(revision>=0),
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CHECK((role='candidate' AND status IN ('pending','suspended')) OR (role<>'candidate' AND status IN ('active','suspended')))
);
CREATE TABLE member_hangar (
  subject TEXT NOT NULL REFERENCES members(subject) ON DELETE CASCADE,
  model_id TEXT NOT NULL CHECK(length(model_id) BETWEEN 1 AND 120),
  fleet_id TEXT,
  PRIMARY KEY(subject,model_id)
);
CREATE TABLE membership_audit (
  id INTEGER PRIMARY KEY,
  actor_subject TEXT NOT NULL REFERENCES members(subject),
  target_subject TEXT NOT NULL REFERENCES members(subject),
  action TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CHECK(actor_subject<>target_subject)
);
