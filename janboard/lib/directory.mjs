import {fail} from './game.mjs';

export async function listTournaments(db) {
  const {results} = await db.prepare(`
    SELECT directory.number, directory.read_only AS readOnly,
           coalesce(json_extract(event.data, '$.date'), access.scheduled_date) AS date,
           CASE
             WHEN event.id IS NULL THEN 'pending'
             WHEN json_extract(event.data, '$.finished') THEN 'finished'
             ELSE 'active'
           END AS status
      FROM tournament_directory AS directory
      LEFT JOIN events AS event ON event.id = directory.event_id
      LEFT JOIN tournament_access AS access ON access.number = directory.number
     ORDER BY directory.number DESC
  `).all();
  return results;
}

const tournamentQuery = `
  SELECT d.number, d.event_id, d.read_only, a.link_digest, a.scheduled_date,
         coalesce(json_extract(e.data, '$.date'), a.scheduled_date) AS date
    FROM tournament_directory d
    LEFT JOIN tournament_access a ON a.number = d.number
    LEFT JOIN events e ON e.id = d.event_id`;

export async function getTournament(db, number) {
  if (!Number.isSafeInteger(number) || number < 1) fail('大会番号が正しくありません。', 400);
  const entry = await db.prepare(tournamentQuery + ' WHERE d.number = ?').bind(number).first();
  if (!entry) fail('この大会は大会一覧にありません。', 404);
  return entry;
}

export function tournamentForRecord(db, id) {
  return db.prepare(tournamentQuery + ' WHERE d.event_id = ?').bind(id).first();
}
