CREATE TABLE tournament_access (
  number INTEGER PRIMARY KEY REFERENCES tournament_directory(number),
  scheduled_date TEXT NOT NULL,
  link_digest TEXT CHECK (length(link_digest) = 64)
);

INSERT INTO tournament_access (number,scheduled_date) VALUES (74,'2026-12-20');
