const express = require('express');
const mysql = require('mysql2/promise');
const bcrypt = require('bcrypt');          // only ONE bcrypt import
const jwt = require('jsonwebtoken');
const cors = require('cors');

const app = express();
const PORT = 4000;
const JWT_SECRET = 'change_this_secret';

// middleware
app.use(cors());
app.use(express.json());

// MySQL pool – update to match your DB
const pool = mysql.createPool({
  host: 'localhost',
  user: 'root',
  password: 'Sathu@2007',
  database: 'user_management'
});

// auth middleware
function authMiddleware(req, res, next) {
  const authHeader = req.headers.authorization || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : null;
  if (!token) return res.status(401).json({ message: 'No token provided' });

  try {
    const payload = jwt.verify(token, JWT_SECRET);
    req.user = payload;
    next();
  } catch (err) {
    return res.status(401).json({ message: 'Invalid token' });
  }
}

/* ---------- AUTH ROUTES ---------- */

// login
app.post('/api/auth/login', async (req, res) => {
  const { email, password } = req.body;

  try {
    const [rows] = await pool.query('SELECT * FROM users WHERE email = ?', [email]);
    if (rows.length === 0) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }

    const user = rows[0];
    const ok = await bcrypt.compare(password, user.password_hash);
    if (!ok) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }

    const token = jwt.sign(
      { id: user.id, email: user.email, role: user.role },
      JWT_SECRET,
      { expiresIn: '1h' }
    );

    res.json({ token, email: user.email, role: user.role });
  } catch (err) {
    console.error('Login error:', err);
    res.status(500).json({ message: 'Server error during login' });
  }
});

/* ---------- USER ROUTES (protected) ---------- */

// list users
app.get('/api/users', authMiddleware, async (req, res) => {
  try {
    const [rows] = await pool.query(
      'SELECT id, name, email, role, created_at FROM users ORDER BY id'
    );
    res.json(rows);
  } catch (err) {
    console.error('List users error:', err);
    res.status(500).json({ message: 'Server error while loading users' });
  }
});

// create user
app.post('/api/users', authMiddleware, async (req, res) => {
  const { name, email, role, password } = req.body;

  if (!name || !email || !role || !password) {
    return res.status(400).json({ message: 'All fields are required' });
  }

  try {
    const [existing] = await pool.query('SELECT id FROM users WHERE email = ?', [email]);
    if (existing.length > 0) {
      return res.status(409).json({ message: 'Email already exists' });
    }

    const hash = await bcrypt.hash(password, 10);

    await pool.query(
      'INSERT INTO users (name, email, role, password_hash) VALUES (?, ?, ?, ?)',
      [name, email, role, hash]
    );

    res.status(201).json({ message: 'User created' });
  } catch (err) {
    console.error('Create user error:', err);
    res.status(500).json({ message: 'Server error while creating user' });
  }
});

// delete user
app.delete('/api/users/:id', authMiddleware, async (req, res) => {
  const userId = req.params.id;

  try {
    const [result] = await pool.query('DELETE FROM users WHERE id = ?', [userId]);

    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'User not found' });
    }

    res.json({ message: 'User deleted' });
  } catch (err) {
    console.error('Delete user error:', err);
    res.status(500).json({ message: 'Server error while deleting user' });
  }
});

// reset password
app.put('/api/users/:id/password', authMiddleware, async (req, res) => {
  const userId = req.params.id;
  const { tempPassword } = req.body;

  if (!tempPassword) {
    return res.status(400).json({ message: 'Temp password is required' });
  }

  try {
    const hash = await bcrypt.hash(tempPassword, 10);

    const [result] = await pool.query(
      'UPDATE users SET password_hash = ? WHERE id = ?',
      [hash, userId]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'User not found' });
    }

    res.json({ message: 'Password reset successful' });
  } catch (err) {
    console.error('Reset password error:', err);
    res.status(500).json({ message: 'Server error while resetting password' });
  }
});

/* ---------- START SERVER ---------- */

app.listen(PORT, () => {
  console.log(`API running on http://localhost:4000`);
});