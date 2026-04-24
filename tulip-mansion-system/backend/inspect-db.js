const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const DB_PATH = path.join(__dirname, 'tulip.db');

function inspect() {
  const db = new sqlite3.Database(DB_PATH, sqlite3.OPEN_READONLY, (err) => {
    if (err) {
      console.error('Could not open DB:', err.message);
      process.exit(1);
    }
  });

  db.serialize(() => {
    db.all("PRAGMA table_info(users);", [], (err, cols) => {
      if (err) return console.error('PRAGMA error:', err.message);
      console.log('users table schema:');
      cols.forEach(c => console.log(` - ${c.cid}: ${c.name} ${c.type}`));
      console.log('');
    });

    db.all("SELECT id,name,username,room,lease_start_date,lease_end_date,lease_status FROM users LIMIT 20;", [], (err, rows) => {
      if (err) return console.error('SELECT error:', err.message);
      console.log('sample users rows (up to 20):');
      console.log(JSON.stringify(rows, null, 2));
      db.close();
    });
  });
}

inspect();
