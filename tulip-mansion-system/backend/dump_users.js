const path = require('path');
const sqlite3 = require('sqlite3').verbose();

const DB_PATH = path.join(__dirname, 'tulip.db');
const db = new sqlite3.Database(DB_PATH, sqlite3.OPEN_READONLY, (err) => {
  if (err) { console.error('Could not open DB:', err.message); process.exit(1); }
});

db.all('SELECT id, name, username, password, room, status, type FROM users', [], (err, rows) => {
  if (err) { console.error('Query error:', err.message); process.exit(1); }
  console.log(JSON.stringify(rows, null, 2));
  db.close();
});
