// backend/src/middleware/auth.js
const jwt = require('jsonwebtoken');
const { User, ClubAdmin, ClubVolunteer, ControlVolunteer, ControlPoint } = require('../models');

// Authenticate JWT token
const authenticateToken = async (req, res, next) => {
  try {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];

    if (!token) {
      return res.status(401).json({ message: 'Access token required' });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findByPk(decoded.userId, {
      attributes: { exclude: ['password'] }
    });

    if (!user || !user.isActive) {
      return res.status(403).json({ message: 'User not found or inactive' });
    }

    req.user = user;
    next();
  } catch (error) {
    console.error('Authentication error:', error);
    return res.status(403).json({ message: 'Invalid or expired token' });
  }
};

// Require global admin
const requireGlobalAdmin = (req, res, next) => {
  if (!req.user.isGlobalAdmin) {
    return res.status(403).json({ message: 'Global admin access required' });
  }
  next();
};

// Check if user is club admin for a specific club
const isClubAdmin = async (userId, clubId) => {
  const clubAdmin = await ClubAdmin.findOne({
    where: { userId, clubId }
  });
  return !!clubAdmin;
};

// Check if user is club volunteer for a specific club
const isClubVolunteer = async (userId, clubId) => {
  const clubVolunteer = await ClubVolunteer.findOne({
    where: { userId, clubId }
  });
  return !!clubVolunteer;
};

// Require club admin (for specific club from params or body)
const requireClubAdmin = async (req, res, next) => {
  try {
    // Global admins have access to everything
    if (req.user.isGlobalAdmin) {
      return next();
    }

    // Get clubId from various sources
    const clubId = req.params.clubId || req.body.clubId || req.query.clubId;
    
    if (!clubId) {
      return res.status(400).json({ message: 'Club ID required' });
    }

    const admin = await isClubAdmin(req.user.id, clubId);
    
    if (!admin) {
      return res.status(403).json({ message: 'Club admin access required' });
    }

    next();
  } catch (error) {
    console.error('Authorization error:', error);
    res.status(500).json({ message: 'Authorization check failed' });
  }
};

// Require club admin for event (checks event's club)
const requireEventClubAdmin = async (req, res, next) => {
  try {
    if (req.user.isGlobalAdmin) {
      return next();
    }

    const { Event } = require('../models');
    const eventId = req.params.id || req.params.eventId || req.body.eventId;
    
    if (!eventId) {
      return res.status(400).json({ message: 'Event ID required' });
    }

    const event = await Event.findByPk(eventId);
    
    if (!event) {
      return res.status(404).json({ message: 'Event not found' });
    }

    const admin = await isClubAdmin(req.user.id, event.clubId);
    
    if (!admin) {
      return res.status(403).json({ message: 'Club admin access required for this event' });
    }

    req.event = event; // Attach event to request
    next();
  } catch (error) {
    console.error('Authorization error:', error);
    res.status(500).json({ message: 'Authorization check failed' });
  }
};

// Check if user has access to event (admin, volunteer, or global admin)
const requireEventAccess = async (req, res, next) => {
  try {
    if (req.user.isGlobalAdmin) {
      return next();
    }

    const { Event } = require('../models');
    const eventId = req.params.id || req.params.eventId || req.query.eventId;
    
    if (!eventId) {
      return res.status(400).json({ message: 'Event ID required' });
    }

    const event = await Event.findByPk(eventId, {
      include: [{
        model: ControlPoint,
        as: 'controlPoints',
        attributes: ['id']
      }]
    });
    
    if (!event) {
      return res.status(404).json({ message: 'Event not found' });
    }

    // Check if club admin
    const admin = await isClubAdmin(req.user.id, event.clubId);
    if (admin) {
      req.event = event;
      req.userRole = 'admin';
      return next();
    }

    // Check if club volunteer
    const volunteer = await isClubVolunteer(req.user.id, event.clubId);
    if (volunteer) {
      req.event = event;
      req.userRole = 'volunteer';
      return next();
    }

    // Check if assigned to any control point in this event
    const controlPointIds = event.controlPoints.map(cp => cp.id);
    const controlAssignment = await ControlVolunteer.findOne({
      where: {
        volunteerId: req.user.id,
        controlPointId: controlPointIds
      }
    });

    if (controlAssignment) {
      req.event = event;
      req.userRole = 'volunteer';
      return next();
    }

    return res.status(403).json({ message: 'Access denied to this event' });
  } catch (error) {
    console.error('Authorization error:', error);
    res.status(500).json({ message: 'Authorization check failed' });
  }
};

// Get user's accessible clubs
const getUserClubs = async (userId, isGlobalAdmin) => {
  if (isGlobalAdmin) {
    const { Club } = require('../models');
    return await Club.findAll({
      where: { isActive: true },
      attributes: ['id']
    });
  }

  // Get clubs where user is admin
  const adminClubs = await ClubAdmin.findAll({
    where: { userId },
    attributes: ['clubId']
  });

  // Get clubs where user is volunteer
  const volunteerClubs = await ClubVolunteer.findAll({
    where: { userId },
    attributes: ['clubId']
  });

  const clubIds = [
    ...adminClubs.map(ca => ca.clubId),
    ...volunteerClubs.map(cv => cv.clubId)
  ];

  return [...new Set(clubIds)]; // Remove duplicates
};

module.exports = {
  authenticateToken,
  requireGlobalAdmin,
  requireClubAdmin,
  requireEventClubAdmin,
  requireEventAccess,
  isClubAdmin,
  isClubVolunteer,
  getUserClubs
};