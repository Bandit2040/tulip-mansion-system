const express = require('express');
const cors = require('cors');
const path = require('path');
const sqlite3 = require('sqlite3').verbose();

const app = express();
app.use(cors());
app.use(express.json());

const DB_PATH = path.join(__dirname, 'tulip.db');

function openDb() {
  return new sqlite3.Database(DB_PATH);
}

function runAsync(db, sql, params = []) {
  return new Promise((resolve, reject) => {
    db.run(sql, params, function (err) {
      if (err) reject(err); else resolve(this);
    });
  });
}

function allAsync(db, sql, params = []) {
  return new Promise((resolve, reject) => {
    db.all(sql, params, (err, rows) => {
      if (err) reject(err); else resolve(rows);
    });
  });
}

async function initDb() {
  const db = openDb();
  try {
    await runAsync(db, `CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY,
      name TEXT,
      username TEXT,
      room TEXT,
      status TEXT,
      password TEXT,
      type TEXT,
      lease_start_date TEXT,
      lease_end_date TEXT,
      lease_rent INTEGER,
      lease_deposit INTEGER,
      lease_status TEXT
    )`);
    // Ensure legacy DBs gain the password and lease columns if missing
    try { await runAsync(db, `ALTER TABLE users ADD COLUMN password TEXT`); } catch (e) {}
    try { await runAsync(db, `ALTER TABLE users ADD COLUMN lease_start_date TEXT`); } catch (e) {}
    try { await runAsync(db, `ALTER TABLE users ADD COLUMN lease_end_date TEXT`); } catch (e) {}
    try { await runAsync(db, `ALTER TABLE users ADD COLUMN lease_rent INTEGER`); } catch (e) {}
    try { await runAsync(db, `ALTER TABLE users ADD COLUMN lease_deposit INTEGER`); } catch (e) {}
    try { await runAsync(db, `ALTER TABLE users ADD COLUMN lease_status TEXT`); } catch (e) {}

    await runAsync(db, `CREATE TABLE IF NOT EXISTS rooms (
      no TEXT PRIMARY KEY,
      floor INTEGER,
      type TEXT,
      price INTEGER,
      status TEXT,
      tenant TEXT
    )`);

    // leases table removed: leases are now stored/synthesized from users' lease_* columns

    await runAsync(db, `CREATE TABLE IF NOT EXISTS maintenance (
      id TEXT PRIMARY KEY,
      room TEXT,
      reported TEXT,
      scheduled TEXT,
      detail TEXT,
      status TEXT
    )`);

    await runAsync(db, `CREATE TABLE IF NOT EXISTS bills (
      id TEXT PRIMARY KEY,
      date TEXT,
      due TEXT,
      room TEXT,
      amount INTEGER,
      status TEXT,
      type TEXT
    )`);

    // Seed data if tables are empty
    const row = await new Promise((res, rej) => db.get('SELECT COUNT(1) as c FROM users', (e, r) => e ? rej(e) : res(r)));
    if (row && row.c === 0) {
      const users = [
        [1, 'Apirati Kiatdumnern', 'apirati.205', '205', 'Active', 'pass205', 'Resident'],
        [2, 'Somchai Jaidee', 'somchai.101', '101', 'Active', 'pass101', 'Staff'],
        [3, 'Naree Pimchan', 'naree.102', '102', 'Inactive', 'pass102', 'Resident'],
        [4, 'Admin Super', 'admin.001', '-', 'Active', 'adminpass', 'Admin'],
        [5, 'Wanchai Sriwong', 'wanchai.309', '309', 'Active', 'pass309', 'Resident'],
        [6, 'Pornpan Lertpan', 'pornpan.314', '314', 'Inactive', 'pass314', 'Staff'],
        [7, 'Test One', 'test.one', '-', 'Active', 'test1', 'Resident'],
        [8, 'Test Two', 'test.two', '-', 'Active', 'test2', 'Staff'],
        [9, 'Test Three', 'test.three', '-', 'Active', 'test3', 'Resident'],
        [10, 'Test Admin', 'test.admin', '-', 'Active', 'admintest', 'Admin']
      ];
      for (const u of users) await runAsync(db, `INSERT INTO users (id,name,username,room,status,password,type) VALUES (?,?,?,?,?,?,?)`, u);

      const rooms = [
        ['101',1,'Standard',4500,'Occupied','Somchai Jaidee'],
        ['102',1,'Standard',4500,'Vacant','-'],
        ['103',1,'Standard',4500,'Occupied','Naree Pimchan'],
        ['104',1,'Deluxe',5500,'Maintenance','-'],
        ['105',1,'Deluxe',5500,'Occupied','Chalee Nontri'],
        ['201',2,'Standard',4500,'Occupied','Mayura Thong'],
        ['202',2,'Standard',4500,'Vacant','-'],
        ['203',2,'Deluxe',5500,'Occupied','Wanchai Sriwong'],
        ['205',2,'Suite',7000,'Occupied','Apirati Kiatdumnern'],
        ['309',3,'Standard',4500,'Occupied','Pornpan Lertpan'],
        ['314',3,'Deluxe',5500,'Vacant','-'],
        ['405',4,'Suite',7000,'Occupied','Tanon Boonmak']
      ];
      for (const r of rooms) await runAsync(db, `INSERT INTO rooms (no,floor,type,price,status,tenant) VALUES (?,?,?,?,?,?)`, r);

      // lease seeding removed — lease data should live in `users` already or be migrated

      const maintenance = [
        ['MR-001','104','01/04/2569','05/04/2569','ปลั๊กไฟชำรุด','Pending'],
        ['MR-002','203','28/03/2569','02/04/2569','ก๊อกน้ำรั่ว','Done'],
        ['MR-003','301','15/03/2569','20/03/2569','แอร์ไม่เย็น','Done'],
        ['MR-004','405','05/04/2569','10/04/2569','เปลี่ยนหลอดไฟทางเดิน','Pending'],
        ['MR-005','102','10/04/2569','12/04/2569','ประตูปิดไม่สนิท','Pending']
      ];
      for (const m of maintenance) await runAsync(db, `INSERT INTO maintenance (id,room,reported,scheduled,detail,status) VALUES (?,?,?,?,?,?)`, m);

      const bills = [
        ['WD-0541','01/04/2569','15/04/2569','101',5200,'Pending','Monthly'],
        ['WD-0542','01/04/2569','15/04/2569','103',4800,'Paid','Monthly'],
        ['WD-0543','01/04/2569','15/04/2569','105',6100,'Pending','Monthly'],
        ['WD-0544','01/04/2569','15/04/2569','201',4900,'Paid','Monthly'],
        ['WD-0545','01/04/2569','15/04/2569','203',6340,'Pending','Monthly']
      ];
      for (const b of bills) await runAsync(db, `INSERT INTO bills (id,date,due,room,amount,status,type) VALUES (?,?,?,?,?,?,?)`, b);
    }
  } finally {
    db.close();
  }
}

app.get('/init-db', async (req, res) => {
  try {
    await initDb();
    res.json({ ok: true, message: 'Database initialized or already present.' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ ok: false, error: err.message });
  }
});

app.post('/api/login', async (req, res) => {
  const { username, password } = req.body || {};
  if (!username || !password) return res.status(400).json({ error: 'username and password required' });
  const db = openDb();
  try {
    const row = await new Promise((resolve, reject) => {
      db.get('SELECT id,name,username,room,status,type FROM users WHERE username = ? AND password = ?', [username, password], (err, r) => {
        if (err) return reject(err);
        resolve(r);
      });
    });
    if (!row) return res.status(401).json({ error: 'invalid credentials' });
    res.json({ ok: true, user: row });
  } catch (err) {
    res.status(500).json({ error: err.message });
  } finally { db.close(); }
});

app.get('/health', (req, res) => res.json({ ok: true }));

// Create a new user (Admin creates user)
app.post('/api/users', async (req, res) => {
  const { name, username, password, room, status, type } = req.body || {};
  if (!name || !username) return res.status(400).json({ error: 'name and username required' });
  const db = openDb();
  try {
    const insertSql = `INSERT INTO users (name,username,room,status,password,type) VALUES (?,?,?,?,?,?)`;
    const result = await runAsync(db, insertSql, [name, username, room || '-', status || 'Active', password || '', type || 'Resident']);
    // If a room exists, set its tenant to the new user's name
    if (room && room !== '-') {
      try { await runAsync(db, `UPDATE rooms SET tenant = ? WHERE no = ?`, [name, room]); } catch (e) { /* ignore */ }
    }
    const newId = result.lastID;
    const newRow = await new Promise((res2, rej2) => db.get('SELECT id,name,username,room,status,type FROM users WHERE id = ?', [newId], (e, r) => e ? rej2(e) : res2(r)));
    res.status(201).json({ ok: true, user: newRow });
  } catch (err) {
    res.status(500).json({ error: err.message });
  } finally { db.close(); }
});

// Update an existing user
app.put('/api/users/:id', async (req, res) => {
  const id = req.params.id;
  const { name, username, password, room, status, type } = req.body || {};
  if (!id) return res.status(400).json({ error: 'id required' });
  const db = openDb();
  try {
    const updateSql = `UPDATE users SET name = ?, username = ?, password = ?, room = ?, status = ?, type = ? WHERE id = ?`;
    await runAsync(db, updateSql, [name || '', username || '', password || '', room || '-', status || 'Active', type || 'Resident', id]);
    // If room specified, update rooms.tenant
    if (room && room !== '-') {
      try { await runAsync(db, `UPDATE rooms SET tenant = ? WHERE no = ?`, [name || '', room]); } catch (e) { /* ignore */ }
    }
    const updated = await new Promise((res2, rej2) => db.get('SELECT id,name,username,room,status,type FROM users WHERE id = ?', [id], (e, r) => e ? rej2(e) : res2(r)));
    res.json({ ok: true, user: updated });
  } catch (err) {
    res.status(500).json({ error: err.message });
  } finally { db.close(); }
});

// API endpoints to read data
app.get('/api/users', async (req, res) => {
  const db = openDb();
  try {
    const rows = await allAsync(db, 'SELECT * FROM users');
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  } finally { db.close(); }
});

app.get('/api/rooms', async (req, res) => {
  const db = openDb();
  try {
    const rows = await allAsync(db, 'SELECT * FROM rooms');
    res.json(rows);
  } catch (err) { res.status(500).json({ error: err.message }); } finally { db.close(); }
});

app.get('/api/leases', async (req, res) => {
  const db = openDb();
  try {
    const usersWithLease = await allAsync(db, `SELECT id,name,room,lease_id,lease_room,lease_start_date AS start_date,lease_end_date AS end_date,lease_rent AS rent,lease_deposit AS deposit,lease_status AS status FROM users WHERE lease_start_date IS NOT NULL OR lease_id IS NOT NULL`);
    const leases = usersWithLease.map(u => ({
      id: u.lease_id || null,
      room: u.lease_room || u.room || null,
      tenant: u.name,
      start_date: u.start_date,
      end_date: u.end_date,
      rent: u.rent,
      deposit: u.deposit,
      status: u.status
    }));
    res.json(leases);
  } catch (err) { res.status(500).json({ error: err.message }); } finally { db.close(); }
});

app.get('/api/maintenance', async (req, res) => {
  const db = openDb();
  try {
    const rows = await allAsync(db, 'SELECT * FROM maintenance');
    res.json(rows);
  } catch (err) { res.status(500).json({ error: err.message }); } finally { db.close(); }
});

app.get('/api/bills', async (req, res) => {
  const db = openDb();
  try {
    const rows = await allAsync(db, 'SELECT * FROM bills');
    res.json(rows);
  } catch (err) { res.status(500).json({ error: err.message }); } finally { db.close(); }
});

app.get('/api/master', async (req, res) => {
  const db = openDb();
  try {
    const [users, rooms, maintenance, bills] = await Promise.all([
      allAsync(db, 'SELECT * FROM users'),
      allAsync(db, 'SELECT * FROM rooms'),
      allAsync(db, 'SELECT * FROM maintenance'),
      allAsync(db, 'SELECT * FROM bills')
    ]);

    // synthesize leases from users where present
    const leases = users.filter(u => u.lease_start_date || u.lease_id).map(u => ({
      id: u.lease_id || null,
      room: u.lease_room || u.room || null,
      tenant: u.name,
      start_date: u.lease_start_date,
      end_date: u.lease_end_date,
      rent: u.lease_rent,
      deposit: u.lease_deposit,
      status: u.lease_status
    }));

    const usersByName = Object.fromEntries(users.map(u => [u.name, u]));
    const leasesByRoom = {};
    for (const l of leases) leasesByRoom[l.room] = leasesByRoom[l.room] || [], leasesByRoom[l.room].push(l);
    const maintenanceByRoom = {};
    for (const m of maintenance) maintenanceByRoom[m.room] = maintenanceByRoom[m.room] || [], maintenanceByRoom[m.room].push(m);
    const billsByRoom = {};
    for (const b of bills) billsByRoom[b.room] = billsByRoom[b.room] || [], billsByRoom[b.room].push(b);

    const records = [];
    for (const r of rooms) {
      const tenantUser = usersByName[r.tenant] || users.find(u => u.room == r.no) || null;
      records.push({
        kind: 'room',
        room: r.no,
        floor: r.floor,
        roomType: r.type,
        price: r.price,
        status: r.status,
        tenant: tenantUser ? { id: tenantUser.id, name: tenantUser.name, username: tenantUser.username, room: tenantUser.room, status: tenantUser.status, role: tenantUser.type } : null,
        leases: leasesByRoom[r.no] || [],
        maintenance: maintenanceByRoom[r.no] || [],
        bills: billsByRoom[r.no] || []
      });
    }

    for (const u of users) {
      if (!u.room || u.room === '-' || !rooms.find(rr => rr.no === u.room)) {
        records.push({
          kind: 'user',
          userId: u.id,
          name: u.name,
          username: u.username,
          room: u.room,
          status: u.status,
          role: u.type,
          leases: leases.filter(l => l.tenant === u.name),
          maintenance: maintenance.filter(m => m.room === u.room),
          bills: bills.filter(b => b.room === u.room)
        });
      }
    }

    res.json({ users, rooms, leases, maintenance, bills, master: records });
  } catch (err) { res.status(500).json({ error: err.message }); } finally { db.close(); }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Tulip DB init server listening on ${PORT}`));
