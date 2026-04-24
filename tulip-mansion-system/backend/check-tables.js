const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const DB_PATH = path.join(__dirname, 'tulip.db');

const db = new sqlite3.Database(DB_PATH, sqlite3.OPEN_READONLY, (err) => {
  if (err) { console.error('Could not open DB:', err.message); process.exit(1); }
});

db.serialize(() => {
  db.all("SELECT name, type FROM sqlite_master WHERE type IN ('table','view') ORDER BY name;", [], (err, rows) => {
    if (err) { console.error('Error querying sqlite_master:', err.message); db.close(); return; }
    console.log('Tables/views in DB:');
    rows.forEach(r => console.log(` - ${r.type}: ${r.name}`));

    db.get("SELECT name FROM sqlite_master WHERE type='table' AND name='leases'", [], (err2, r2) => {
      if (err2) { console.error('Error checking leases table:', err2.message); db.close(); return; }
      if (r2) console.log('\nleases table FOUND in DB'); else console.log('\nleases table NOT FOUND in DB');
      db.close();
    });
  });
});
