-- Vouch counters. D1 is strongly consistent, so two taps at the same moment
-- still land as two increments. KV cannot promise that.
CREATE TABLE IF NOT EXISTS vouches (
  wave TEXT NOT NULL,
  app TEXT NOT NULL,
  count INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (wave, app)
);
