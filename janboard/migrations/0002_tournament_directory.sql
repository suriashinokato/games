CREATE TABLE tournament_directory (
  number INTEGER PRIMARY KEY CHECK (number > 0),
  event_id TEXT NOT NULL UNIQUE,
  read_only INTEGER NOT NULL CHECK (read_only IN (0, 1))
);

-- Reserve the next event ID so simultaneous registrations cannot create two draws.
INSERT INTO tournament_directory (number, event_id, read_only) VALUES
  (73, 'ba6fdbc05e9c9934c0e4b7f18acf2037c3c9b823320b3b3d474bb99a877f4b29', 1),
  (74, lower(hex(randomblob(32))), 0);
