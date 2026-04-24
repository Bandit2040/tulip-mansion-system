const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const DB_PATH = path.join(__dirname, 'tulip.db');

function setPasswords() {
  const db = new sqlite3.Database(DB_PATH, sqlite3.OPEN_READWRITE, (err) => {
    if (err) { console.error('Could not open DB:', err.message); process.exit(1); }
  });

  // Set default password to username + _pw for rows where password IS NULL
  const sql = `UPDATE users SET password = username || '_pw' WHERE password IS NULL OR password = ''`;
  db.run(sql, function(err) {
    if (err) { console.error('Update error:', err.message); db.close(); return; }
    console.log('Passwords updated for rows:', this.changes);

    db.all("SELECT id,username,room,password FROM users LIMIT 20;", [], (err, rows) => {
      if (err) { console.error('SELECT error:', err.message); db.close(); return; }
      console.log('Sample users with passwords:');
      console.log(JSON.stringify(rows, null, 2));
      db.close();
    });
  });
}

setPasswords();
