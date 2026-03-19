const express = require('express');
const jwt     = require('jsonwebtoken');
const User    = require('../models/User');
const { protect, adminOnly } = require('../middleware/auth');

const router = express.Router();

const generateToken = (id) =>
  jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES_IN });

// ── POST /api/auth/login ──
router.post('/login', async (req, res) => {
  try {
    const { userId, password } = req.body;
    if (!userId || !password)
      return res.status(400).json({ message: 'userId and password are required' });

    const user = await User.findOne({ userId });
    if (!user || !(await user.matchPassword(password)))
      return res.status(401).json({ message: 'Invalid credentials' });

    // Auto-expire membership check
    if (user.role === 'student' && user.membershipStatus === 'Active' && user.membershipEnd) {
      if (new Date(user.membershipEnd) < new Date()) {
        user.membershipStatus = 'Expired';
        await user.save();
      }
    }

    res.json({
      token: generateToken(user._id),
      user: {
        id:               user._id,
        userId:           user.userId,
        name:             user.name,
        email:            user.email,
        role:             user.role,
        membershipStatus: user.membershipStatus,
        membershipEnd:    user.membershipEnd,
      },
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// ── POST /api/auth/register — admin only, creates admin users ──
router.post('/register', protect, adminOnly, async (req, res) => {
  try {
    const { userId, name, email, password, role } = req.body;

    if (!userId || !name || !email || !password)
      return res.status(400).json({ message: 'All fields are required' });

    if (await User.findOne({ $or: [{ userId }, { email }] }))
      return res.status(409).json({ message: 'User ID or email already exists' });

    const user = await User.create({
      userId,
      name,
      email,
      password,
      role: role || 'student',
    });

    res.status(201).json({
      message: 'User created',
      user: { id: user._id, userId: user.userId, name: user.name, role: user.role },
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// ── GET /api/auth/me ──
router.get('/me', protect, async (req, res) => {
  try {
    const user = await User.findById(req.user._id).select('-password');
    res.json({ user });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// ── PUT /api/auth/change-password ──
router.put('/change-password', protect, async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;
    if (!currentPassword || !newPassword)
      return res.status(400).json({ message: 'currentPassword and newPassword are required' });

    const user = await User.findById(req.user._id);
    if (!(await user.matchPassword(currentPassword)))
      return res.status(401).json({ message: 'Current password is incorrect' });

    user.password = newPassword;
    await user.save();
    res.json({ message: 'Password changed successfully' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
