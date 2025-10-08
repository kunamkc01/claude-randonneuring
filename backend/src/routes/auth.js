// backend/src/routes/auth.js
const express = require('express');
const jwt = require('jsonwebtoken');
const { User, Rider } = require('../models/index');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

// Generate JWT token
const generateToken = (userId) => {
  return jwt.sign({ userId }, process.env.JWT_SECRET, { expiresIn: '7d' });
};

// User login (email/password)
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ message: 'Email and password required' });
    }

    const user = await User.findOne({ where: { email } });

    if (!user || !user.isActive) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }

    const isValidPassword = await user.comparePassword(password);
    
    if (!isValidPassword) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }

    const token = generateToken(user.id);

    res.json({
      token,
      user: {
        id: user.id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        isGlobalAdmin: user.isGlobalAdmin
      }
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ message: 'Login failed', error: error.message });
  }
});

// Rider login (rider number + PIN)
router.post('/rider-login', async (req, res) => {
  try {
    const { riderNumber, pin } = req.body;
   
    if (!riderNumber || !pin) {
      return res.status(400).json({ message: 'Rider number and PIN required' });
    }

    const rider = await Rider.findOne({ 
      where: { riderNumber }
    });
    
     console.log("Rider login1 ")
      console.log(rider.dataValues.pin)
      console.log(pin);
    if (!rider || rider.dataValues.pin !== pin) {
      return res.status(401).json({ message: 'Invalid rider number or PIN' });
    }

    const token = generateToken(rider.dataValues.userId);

    res.json({
      token,
      rider: {
        id: rider.id,
        riderNumber: rider.riderNumber,
        firstName: rider.firstName,
        lastName: rider.lastName,
        phone: rider.phone
      }
    });
  } catch (error) {
    console.error('Rider login error:', error);
    res.status(500).json({ message: 'Login failed', error: error.message });
  }
});

// Register new user
router.post('/register', async (req, res) => {
  try {
    const { email, password, firstName, lastName, phone, isGlobalAdmin } = req.body;

    if (!email || !password || !firstName || !lastName) {
      return res.status(400).json({ message: 'All fields required' });
    }

    const existingUser = await User.findOne({ where: { email } });
    
    if (existingUser) {
      return res.status(400).json({ message: 'Email already registered' });
    }

    const user = await User.create({
      email,
      password,
      firstName,
      lastName,
      phone,
      isGlobalAdmin: isGlobalAdmin || false
    });

    const token = generateToken(user.id);

    res.status(201).json({
      token,
      user: {
        id: user.id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        isGlobalAdmin: user.isGlobalAdmin
      }
    });
  } catch (error) {
    console.error('Registration error:', error);
    res.status(500).json({ message: 'Registration failed', error: error.message });
  }
});

// Get current user
router.get('/me', authenticateToken, async (req, res) => {
  try {
    res.json({
      user: {
        id: req.user.id,
        email: req.user.email,
        firstName: req.user.firstName,
        lastName: req.user.lastName,
        isGlobalAdmin: req.user.isGlobalAdmin
      }
    });
  } catch (error) {
    res.status(500).json({ message: 'Error fetching user', error: error.message });
  }
});

// Generate new PIN for rider
router.post('/rider/generate-pin', async (req, res) => {
  try {
    const { riderNumber, phone } = req.body;

    if (!riderNumber || !phone) {
      return res.status(400).json({ message: 'Rider number and phone required' });
    }

    const rider = await Rider.findOne({ 
      where: { riderNumber, phone }
    });
    
    if (!rider) {
      return res.status(404).json({ message: 'Rider not found' });
    }

    // Generate 6-digit PIN
    const newPin = Math.floor(100000 + Math.random() * 900000).toString();
    rider.pin = newPin;
    await rider.save();

    // TODO: Send SMS with the PIN using Twilio or similar service
    // Example: await sendSMS(rider.phone, `Your new PIN is: ${newPin}`);

    res.json({ message: 'PIN sent to registered phone number' });
  } catch (error) {
    res.status(500).json({ message: 'Error generating PIN', error: error.message });
  }
});

module.exports = router;