const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const DB_PATH = path.join(__dirname, 'tulip.db');

function migrate() {
  const db = new sqlite3.Database(DB_PATH, sqlite3.OPEN_READWRITE, (err) => {
    if (err) {
      console.error('Could not open DB:', err.message);
      process.exit(1);
    }
  });

  db.serialize(() => {
    console.log('Adding missing lease columns to users (if any)...');
    const alters = [
      `ALTER TABLE users ADD COLUMN lease_start_date TEXT`,
      `ALTER TABLE users ADD COLUMN lease_end_date TEXT`,
      `ALTER TABLE users ADD COLUMN lease_rent INTEGER`,
      `ALTER TABLE users ADD COLUMN lease_deposit INTEGER`,
      `ALTER TABLE users ADD COLUMN lease_status TEXT`,
      `ALTER TABLE users ADD COLUMN lease_id INTEGER`,
      `ALTER TABLE users ADD COLUMN lease_room TEXT`
    ];
    alters.forEach(sql => {
      db.run(sql, (err) => {
        if (err) {
          // ignore "duplicate column" errors
        }
      });
    });

    console.log('Copying lease data into users...');
    const updateSql = `
      UPDATE users SET
        lease_start_date = (SELECT start_date FROM leases WHERE (leases.tenant = users.name OR leases.room = users.room) LIMIT 1),
        lease_end_date   = (SELECT end_date   FROM leases WHERE (leases.tenant = users.name OR leases.room = users.room) LIMIT 1),
        lease_rent       = (SELECT rent       FROM leases WHERE (leases.tenant = users.name OR leases.room = users.room) LIMIT 1),
        lease_deposit    = (SELECT deposit    FROM leases WHERE (leases.tenant = users.name OR leases.room = users.room) LIMIT 1),
        lease_status     = (SELECT status     FROM leases WHERE (leases.tenant = users.name OR leases.room = users.room) LIMIT 1),
        lease_id         = (SELECT id         FROM leases WHERE (leases.tenant = users.name OR leases.room = users.room) LIMIT 1),
        lease_room       = (SELECT room       FROM leases WHERE (leases.tenant = users.name OR leases.room = users.room) LIMIT 1)
    `;

    db.run(updateSql, function(err) {
      if (err) return console.error('Update error:', err.message);
      console.log('Lease data copied to users. Rows affected:', this.changes);

      db.all("SELECT id,name,username,room,lease_id,lease_room,lease_start_date,lease_end_date,lease_rent,lease_deposit,lease_status FROM users LIMIT 20;", [], (err, rows) => {
        if (err) return console.error('SELECT error:', err.message);
        console.log('Sample users after migration:');
        console.log(JSON.stringify(rows, null, 2));
        db.close();
      });
    });
  });
}

migrate();
