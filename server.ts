import express from 'express';
import { createServer as createViteServer } from 'vite';
import path from 'path';
import { fileURLToPath } from 'url';
import fs from 'fs';
import Database from 'better-sqlite3';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import dotenv from 'dotenv';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const db = new Database('househunt.db');
const JWT_SECRET = process.env.JWT_SECRET || 'househunt-super-secret-key';

// Initialize Database
db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    email TEXT UNIQUE NOT NULL,
    password TEXT NOT NULL,
    role TEXT DEFAULT 'user',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS properties (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    owner_id INTEGER NOT NULL,
    title TEXT NOT NULL,
    description TEXT,
    price REAL NOT NULL,
    location TEXT NOT NULL,
    type TEXT NOT NULL,
    amenities TEXT,
    images TEXT,
    is_approved INTEGER DEFAULT 0,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (owner_id) REFERENCES users (id)
  );

  CREATE TABLE IF NOT EXISTS bookings (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    property_id INTEGER NOT NULL,
    status TEXT DEFAULT 'pending',
    booking_date DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users (id),
    FOREIGN KEY (property_id) REFERENCES properties (id)
  );
`);

// Seed Admin if not exists
const adminEmail = 'admin@househunt.com';
const existingAdmin = db.prepare('SELECT id FROM users WHERE email = ?').get(adminEmail);
if (!existingAdmin) {
  const hashedPassword = bcrypt.hashSync('admin123', 10);
  db.prepare('INSERT INTO users (name, email, password, role) VALUES (?, ?, ?, ?)').run('Admin User', adminEmail, hashedPassword, 'admin');
}

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // --- Auth Middleware ---
  const authenticateToken = (req: any, res: any, next: any) => {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];
    if (!token) return res.sendStatus(401);

    jwt.verify(token, JWT_SECRET, (err: any, user: any) => {
      if (err) return res.sendStatus(403);
      req.user = user;
      next();
    });
  };

  // --- API Routes ---

  // Auth Routes
  app.post('/api/auth/register', (req, res) => {
    const { name, email, password, role } = req.body;
    const hashedPassword = bcrypt.hashSync(password, 10);
    try {
      const result = db.prepare('INSERT INTO users (name, email, password, role) VALUES (?, ?, ?, ?)').run(name, email, hashedPassword, role || 'user');
      res.status(201).json({ id: result.lastInsertRowid, name, email, role: role || 'user' });
    } catch (e) {
      res.status(400).json({ error: 'Email already exists' });
    }
  });

  app.post('/api/auth/login', (req, res) => {
    const { email, password } = req.body;
    const user = db.prepare('SELECT * FROM users WHERE email = ?').get(email) as any;
    if (!user || !bcrypt.compareSync(password, user.password)) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }
    const token = jwt.sign({ id: user.id, email: user.email, role: user.role }, JWT_SECRET, { expiresIn: '1d' });
    res.json({ token, user: { id: user.id, name: user.name, email: user.email, role: user.role } });
  });

  // Property Routes
  app.get('/api/properties', (req, res) => {
    const { location, maxPrice, type } = req.query;
    let query = 'SELECT * FROM properties WHERE is_approved = 1';
    const params: any[] = [];

    if (location) {
      query += ' AND location LIKE ?';
      params.push(`%${location}%`);
    }
    if (maxPrice) {
      query += ' AND price <= ?';
      params.push(maxPrice);
    }
    if (type) {
      query += ' AND type = ?';
      params.push(type);
    }

    const properties = db.prepare(query).all(...params);
    res.json(properties);
  });

  app.post('/api/properties', authenticateToken, (req: any, res) => {
    const { title, description, price, location, type, amenities, images } = req.body;
    const result = db.prepare('INSERT INTO properties (owner_id, title, description, price, location, type, amenities, images) VALUES (?, ?, ?, ?, ?, ?, ?, ?)')
      .run(req.user.id, title, description, price, location, type, amenities, images);
    res.status(201).json({ id: result.lastInsertRowid });
  });

  // Admin Routes
  app.get('/api/admin/pending', authenticateToken, (req: any, res) => {
    if (req.user.role !== 'admin') return res.sendStatus(403);
    const properties = db.prepare('SELECT * FROM properties WHERE is_approved = 0').all();
    res.json(properties);
  });

  app.put('/api/admin/approve/:id', authenticateToken, (req: any, res) => {
    if (req.user.role !== 'admin') return res.sendStatus(403);
    db.prepare('UPDATE properties SET is_approved = 1 WHERE id = ?').run(req.params.id);
    res.json({ success: true });
  });

  // Booking Routes
  app.post('/api/bookings', authenticateToken, (req: any, res) => {
    const { propertyId } = req.body;
    const result = db.prepare('INSERT INTO bookings (user_id, property_id) VALUES (?, ?)').run(req.user.id, propertyId);
    res.status(201).json({ id: result.lastInsertRowid });
  });

  app.get('/api/dashboard', authenticateToken, (req: any, res) => {
    const userId = req.user.id;
    if (req.user.role === 'admin') {
      const stats = {
        totalUsers: db.prepare('SELECT COUNT(*) as count FROM users').get() as any,
        totalProperties: db.prepare('SELECT COUNT(*) as count FROM properties').get() as any,
        pendingApprovals: db.prepare('SELECT COUNT(*) as count FROM properties WHERE is_approved = 0').get() as any,
      };
      res.json({ stats });
    } else {
      const userBookings = db.prepare('SELECT b.*, p.title, p.location, p.price FROM bookings b JOIN properties p ON b.property_id = p.id WHERE b.user_id = ?').all(userId);
      const userProperties = db.prepare('SELECT * FROM properties WHERE owner_id = ?').all(userId);
      res.json({ bookings: userBookings, ownProperties: userProperties });
    }
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(path.join(__dirname, 'dist')));
    app.get('*', (req, res) => {
      res.sendFile(path.join(__dirname, 'dist', 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
