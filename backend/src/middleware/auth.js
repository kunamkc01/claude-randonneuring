// backend/src/middleware/auth.js
const jwt = require('jsonwebtoken');
const { User, ClubAdmin, ClubVolunteer } = require('../models/index');

const authenticateToken = async (req, res, next) => {
  try {
    const token = req.headers.authorization?.split(' ')[1];
    
    if (!token) {
      return res.status(401).json({ message: 'Authentication required' });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    console.log(decoded);
    const user = await User.findByPk(decoded.userId);
    if (!user || !user.isActive) {
      return res.status(401).json({ message: 'Invalid or inactive user' });
    }

    req.user = user;
    next();
  } catch (error) {
    return res.status(403).json({ message: 'Invalid token' });
  }
};

const requireGlobalAdmin = (req, res, next) => {
  if (!req.user.isGlobalAdmin) {
    return res.status(403).json({ message: 'Global admin access required' });
  }
  next();
};

const requireClubAdmin = async (req, res, next) => {
  try {
    const clubId = req.params.clubId || req.body.clubId;
    
    if (req.user.isGlobalAdmin) {
      return next();
    }

    const isAdmin = await ClubAdmin.findOne({
      where: { userId: req.user.id, clubId }
    });

    if (!isAdmin) {
      return res.status(403).json({ message: 'Club admin access required' });
    }

    next();
  } catch (error) {
    return res.status(500).json({ message: 'Error checking permissions' });
  }
};

const requireVolunteer = async (req, res, next) => {
  try {
    const clubId = req.params.clubId || req.body.clubId;
    
    if (req.user.isGlobalAdmin) {
      return next();
    }

    const isAdmin = await ClubAdmin.findOne({
      where: { userId: req.user.id, clubId }
    });

    const isVolunteer = await ClubVolunteer.findOne({
      where: { userId: req.user.id, clubId }
    });

    if (!isAdmin && !isVolunteer) {
      return res.status(403).json({ message: 'Volunteer access required' });
    }

    next();
  } catch (error) {
    return res.status(500).json({ message: 'Error checking permissions' });
  }
};

module.exports = {
  authenticateToken,
  requireGlobalAdmin,
  requireClubAdmin,
  requireVolunteer
};