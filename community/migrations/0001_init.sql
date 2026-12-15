-- Community reports. A report is pending until reviewed; only approved ones are published.
CREATE TABLE reports (
  id TEXT PRIMARY KEY,
  kind TEXT NOT NULL CHECK (kind IN ('stop', 'place')),
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected', 'disputed')),
  city TEXT NOT NULL,
  locale TEXT NOT NULL,
  observed TEXT NOT NULL,          -- YYYY-MM
  note TEXT,
  -- kind = 'stop'
  point_id TEXT,
  stop_label TEXT,
  mixed TEXT,
  bags TEXT,
  -- kind = 'place'
  lat REAL,
  lng REAL,
  name TEXT,
  address TEXT,
  place_type TEXT,
  hours TEXT,
  accepts TEXT,                    -- comma-separated ACCEPT_ITEMS
  created_at INTEGER NOT NULL,     -- epoch ms
  reviewed_at INTEGER,
  confirmed_at INTEGER,            -- last "still true" vote
  confirms INTEGER NOT NULL DEFAULT 0,
  disputes INTEGER NOT NULL DEFAULT 0,
  -- Daily keyed hash of IP + User-Agent, for rate limits and bans; cleared once reviewed (or after 30 days)
  source_hash TEXT
);
CREATE INDEX reports_status_city ON reports (status, city);
CREATE INDEX reports_source ON reports (source_hash) WHERE source_hash IS NOT NULL;

-- One vote per report per visitor per day (the hash changes daily); rows are deleted after two days
CREATE TABLE votes (
  report_id TEXT NOT NULL,
  voter_hash TEXT NOT NULL,
  day TEXT NOT NULL,
  vote TEXT NOT NULL CHECK (vote IN ('confirm', 'dispute')),
  PRIMARY KEY (report_id, voter_hash)
);

-- A source blocked for the rest of its day (the hash rotates daily, so a ban can't outlive it)
CREATE TABLE bans (
  source_hash TEXT PRIMARY KEY,
  day TEXT NOT NULL
);
