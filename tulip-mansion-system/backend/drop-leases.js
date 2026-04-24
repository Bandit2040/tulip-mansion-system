const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const DB_PATH = path.join(__dirname, 'tulip.db');

const db = new sqlite3.Database(DB_PATH, sqlite3.OPEN_READWRITE, (err) => {
  if (err) { console.error('Could not open DB:', err.message); process.exit(1); }
});

db.serialize(() => {
  db.run('DROP TABLE IF EXISTS leases', function(err) {
    if (err) console.error('DROP TABLE error:', err.message);
    else console.log('Dropped table leases (if existed).');
    db.close();
  });
});
