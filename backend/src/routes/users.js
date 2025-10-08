const express = require('express');
const { User,Rider } = require('../models');
const { authenticateToken, requireClubAdmin } = require('../middleware/auth');

const router = express.Router();

// Get all riders
router.get('/', authenticateToken, requireClubAdmin, async (req, res) => {
  try {
    const users = await User.findAll({
      attributes: { exclude: ['password'] },
      include: [],
      order: [['lastName', 'ASC']]
    });
    res.json(users);
  } catch (error) {
    console.error('Error fetching riders:', error);
    res.status(500).json({ message: 'Error fetching riders', error: error.message });
  }
});

module.exports = router;