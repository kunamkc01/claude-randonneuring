// backend/src/routes/checkins.js
const express = require('express');
const multer = require('multer');
const path = require('path');
const { Checkin, Rider, Event, ControlPoint, EventRider, User } = require('../models');
const { authenticateToken, requireEventAccess } = require('../middleware/auth');

const router = express.Router();

// File upload for selfies
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, 'uploads/selfies/');
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, 'selfie-' + uniqueSuffix + path.extname(file.originalname));
  }
});

const upload = multer({ 
  storage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB
  fileFilter: (req, file, cb) => {
    const allowedTypes = /jpeg|jpg|png/;
    const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = allowedTypes.test(file.mimetype);
    
    if (mimetype && extname) {
      return cb(null, true);
    }
    cb(new Error('Only image files (JPEG, JPG, PNG) are allowed'));
  }
});

// Create check-in
router.post('/', authenticateToken, upload.single('selfie'), async (req, res) => {
  try {
    const {
      riderId,
      eventId,
      controlPointId,
      latitude,
      longitude,
      isOffline,
      checkinTime
    } = req.body;
    
    if (!riderId || !eventId || !controlPointId) {
      return res.status(400).json({ message: 'Missing required fields' });
    }

    // Verify rider is registered for event
    const eventRider = await EventRider.findOne({
      where: { eventId, riderId }
    });
    
    if (!eventRider) {
      return res.status(400).json({ message: 'Rider not registered for this event' });
    }
    
    // Check if already checked in at this control
    const existing = await Checkin.findOne({
      where: { riderId, eventId, controlPointId }
    });
    
    if (existing) {
      return res.status(400).json({ message: 'Already checked in at this control point' });
    }
    
    const checkin = await Checkin.create({
      riderId,
      eventId,
      controlPointId,
      checkinTime: checkinTime ? new Date(checkinTime) : new Date(),
      latitude: latitude ? parseFloat(latitude) : null,
      longitude: longitude ? parseFloat(longitude) : null,
      selfieUrl: req.file ? `/uploads/selfies/${req.file.filename}` : null,
      volunteerId: req.user.id,
      isOffline: isOffline === 'true',
      syncedAt: isOffline === 'true' ? null : new Date()
    });
    
    // Update rider status based on control point type
    const controlPoint = await ControlPoint.findByPk(controlPointId);
    if (controlPoint.type === 'start') {
      await eventRider.update({ status: 'started' });
    } else if (controlPoint.type === 'finish') {
      await eventRider.update({ status: 'finished' });
    }
    
    res.status(201).json(checkin);
  } catch (error) {
    console.error('Error creating check-in:', error);
    res.status(500).json({ message: 'Error creating check-in', error: error.message });
  }
});

// Sync offline check-ins
router.post('/sync', authenticateToken, upload.array('selfies'), async (req, res) => {
  try {
    const { checkins } = req.body;
    
    if (!checkins) {
      return res.status(400).json({ message: 'Checkins data required' });
    }

    const checkinArray = Array.isArray(checkins) ? checkins : [checkins];
    const results = [];
    
    for (let i = 0; i < checkinArray.length; i++) {
      const checkinData = typeof checkinArray[i] === 'string' 
        ? JSON.parse(checkinArray[i]) 
        : checkinArray[i];
      const selfie = req.files?.[i];
      
      // Check if already exists
      const existing = await Checkin.findOne({
        where: { 
          riderId: checkinData.riderId,
          eventId: checkinData.eventId,
          controlPointId: checkinData.controlPointId
        }
      });

      if (!existing) {
        const checkin = await Checkin.create({
          riderId: checkinData.riderId,
          eventId: checkinData.eventId,
          controlPointId: checkinData.controlPointId,
          checkinTime: new Date(checkinData.checkinTime),
          latitude: checkinData.latitude ? parseFloat(checkinData.latitude) : null,
          longitude: checkinData.longitude ? parseFloat(checkinData.longitude) : null,
          selfieUrl: selfie ? `/uploads/selfies/${selfie.filename}` : null,
          volunteerId: checkinData.volunteerId || req.user.id,
          isOffline: true,
          syncedAt: new Date()
        });
        
        results.push(checkin);
      }
    }
    
    res.json({ 
      message: `${results.length} check-ins synced successfully`,
      checkins: results 
    });
  } catch (error) {
    console.error('Error syncing check-ins:', error);
    res.status(500).json({ message: 'Error syncing check-ins', error: error.message });
  }
});

// Get check-ins for a rider
router.get('/rider/:riderId', authenticateToken, async (req, res) => {
  try {
    const { eventId } = req.query;
    const where = { riderId: req.params.riderId };
    
    if (eventId) {
      where.eventId = eventId;
    }
    
    const checkins = await Checkin.findAll({
      where,
      include: [
        { 
          model: ControlPoint,
          attributes: ['id', 'name', 'type', 'sequence', 'distanceFromStart']
        },
        {
          model: Event,
          attributes: ['id', 'name', 'distance', 'distanceUnit']
        },
        {
          model: User,
          as: 'volunteer',
          attributes: ['id', 'firstName', 'lastName']
        }
      ],
      order: [['checkinTime', 'ASC']]
    });
    
    res.json(checkins);
  } catch (error) {
    console.error('Error fetching check-ins:', error);
    res.status(500).json({ message: 'Error fetching check-ins', error: error.message });
  }
});

// Get check-ins for an event
router.get('/event/:eventId', authenticateToken, requireEventAccess, async (req, res) => {
  try {
    const { controlPointId } = req.query;
    const where = { eventId: req.params.eventId };
    
    if (controlPointId) {
      where.controlPointId = controlPointId;
    }

    const checkins = await Checkin.findAll({
      where,
      include: [
        { 
          model: Rider,
          attributes: ['id', 'riderNumber', 'firstName', 'lastName', 'phone']
        },
        {
          model: ControlPoint,
          attributes: ['id', 'name', 'type', 'sequence']
        },
        {
          model: User,
          as: 'volunteer',
          attributes: ['id', 'firstName', 'lastName']
        }
      ],
      order: [['checkinTime', 'ASC']]
    });
    
    res.json(checkins);
  } catch (error) {
    console.error('Error fetching check-ins:', error);
    res.status(500).json({ message: 'Error fetching check-ins', error: error.message });
  }
});

// Update check-in timing (Club Admin only)
router.put('/:id', authenticateToken, async (req, res) => {
  try {
    const { checkinTime } = req.body;
    
    if (!checkinTime) {
      return res.status(400).json({ message: 'Check-in time required' });
    }

    const checkin = await Checkin.findByPk(req.params.id);
    
    if (!checkin) {
      return res.status(404).json({ message: 'Check-in not found' });
    }
    
    await checkin.update({
      checkinTime: new Date(checkinTime),
      modifiedBy: req.user.id
    });
    
    res.json(checkin);
  } catch (error) {
    console.error('Error updating check-in:', error);
    res.status(500).json({ message: 'Error updating check-in', error: error.message });
  }
});

// Delete check-in
router.delete('/:id', authenticateToken, async (req, res) => {
  try {
    const checkin = await Checkin.findByPk(req.params.id);
    
    if (!checkin) {
      return res.status(404).json({ message: 'Check-in not found' });
    }
    
    await checkin.destroy();
    res.json({ message: 'Check-in deleted successfully' });
  } catch (error) {
    console.error('Error deleting check-in:', error);
    res.status(500).json({ message: 'Error deleting check-in', error: error.message });
  }
});

// Get rider analytics
router.get('/rider/:riderId/analytics', authenticateToken, async (req, res) => {
  try {
    const { eventId } = req.query;
    
    if (!eventId) {
      return res.status(400).json({ message: 'Event ID required' });
    }
    
    const checkins = await Checkin.findAll({
      where: { riderId: req.params.riderId, eventId },
      include: [{
        model: ControlPoint,
        attributes: ['id', 'name', 'type', 'sequence', 'distanceFromStart']
      }],
      order: [['checkinTime', 'ASC']]
    });
    
    if (checkins.length < 2) {
      return res.json({ 
        message: 'Insufficient data for analytics',
        checkins 
      });
    }
    
    // Calculate speeds between control points
    const analytics = [];
    
    for (let i = 1; i < checkins.length; i++) {
      const prev = checkins[i - 1];
      const curr = checkins[i];
      
      const timeDiff = (new Date(curr.checkinTime) - new Date(prev.checkinTime)) / (1000 * 60 * 60); // hours
      const distanceDiff = parseFloat(curr.ControlPoint.distanceFromStart) - parseFloat(prev.ControlPoint.distanceFromStart);
      const speed = timeDiff > 0 ? distanceDiff / timeDiff : 0;
      
      analytics.push({
        from: prev.ControlPoint.name,
        to: curr.ControlPoint.name,
        distance: distanceDiff.toFixed(2),
        time: (timeDiff * 60).toFixed(2), // minutes
        speed: speed.toFixed(2)
      });
    }
    
    // Overall stats
    const totalTime = (new Date(checkins[checkins.length - 1].checkinTime) - new Date(checkins[0].checkinTime)) / (1000 * 60 * 60);
    const totalDistance = parseFloat(checkins[checkins.length - 1].ControlPoint.distanceFromStart);
    const avgSpeed = totalTime > 0 ? totalDistance / totalTime : 0;
    
    res.json({
      segments: analytics,
      overall: {
        totalDistance: totalDistance.toFixed(2),
        totalTime: (totalTime * 60).toFixed(2), // minutes
        avgSpeed: avgSpeed.toFixed(2)
      },
      checkins
    });
  } catch (error) {
    console.error('Error calculating analytics:', error);
    res.status(500).json({ message: 'Error calculating analytics', error: error.message });
  }
});

// Check-in by QR code
router.post('/qr-checkin', authenticateToken, upload.single('selfie'), async (req, res) => {
  try {
    const {
      qrData,
      riderId,
      eventId,
      latitude,
      longitude
    } = req.body;
    
    if (!qrData || !riderId || !eventId) {
      return res.status(400).json({ message: 'Missing required fields' });
    }

    let qrInfo;
    try {
      qrInfo = JSON.parse(qrData);
    } catch (e) {
      return res.status(400).json({ message: 'Invalid QR code data' });
    }
    
    // Verify QR code belongs to this event
    if (qrInfo.eventId !== eventId) {
      return res.status(400).json({ message: 'Invalid QR code for this event' });
    }

    // Check if rider is registered
    const eventRider = await EventRider.findOne({
      where: { eventId, riderId }
    });
    
    if (!eventRider) {
      return res.status(400).json({ message: 'Rider not registered for this event' });
    }

    // Check if already checked in
    const existing = await Checkin.findOne({
      where: { 
        riderId, 
        eventId, 
        controlPointId: qrInfo.controlPointId 
      }
    });
    
    if (existing) {
      return res.status(400).json({ message: 'Already checked in at this control point' });
    }
    
    const checkin = await Checkin.create({
      riderId,
      eventId,
      controlPointId: qrInfo.controlPointId,
      checkinTime: new Date(),
      latitude: latitude ? parseFloat(latitude) : null,
      longitude: longitude ? parseFloat(longitude) : null,
      selfieUrl: req.file ? `/uploads/selfies/${req.file.filename}` : null,
      volunteerId: req.user.id,
      syncedAt: new Date()
    });

    // Update rider status
    const controlPoint = await ControlPoint.findByPk(qrInfo.controlPointId);
    if (controlPoint.type === 'start') {
      await eventRider.update({ status: 'started' });
    } else if (controlPoint.type === 'finish') {
      await eventRider.update({ status: 'finished' });
    }
    
    res.status(201).json(checkin);
  } catch (error) {
    console.error('Error processing QR check-in:', error);
    res.status(500).json({ message: 'Error processing QR check-in', error: error.message });
  }
});

// Get check-in statistics for an event
router.get('/event/:eventId/statistics', authenticateToken, requireEventAccess, async (req, res) => {
  try {
    const eventId = req.params.eventId;
    
    const totalRiders = await EventRider.count({ where: { eventId } });
    
    const statusCounts = await EventRider.findAll({
      where: { eventId },
      attributes: [
        'status',
        [sequelize.fn('COUNT', sequelize.col('status')), 'count']
      ],
      group: ['status'],
      raw: true
    });

    const controlPointStats = await Checkin.findAll({
      where: { eventId },
      include: [{
        model: ControlPoint,
        attributes: ['id', 'name', 'type']
      }],
      attributes: [
        'controlPointId',
        [sequelize.fn('COUNT', sequelize.col('controlPointId')), 'checkinCount']
      ],
      group: ['controlPointId', 'ControlPoint.id', 'ControlPoint.name', 'ControlPoint.type'],
      raw: true
    });

    res.json({
      totalRiders,
      statusCounts,
      controlPointStats
    });
  } catch (error) {
    console.error('Error fetching statistics:', error);
    res.status(500).json({ message: 'Error fetching statistics', error: error.message });
  }
});

// Get all check-ins for a control point
router.get('/control-point/:controlPointId', authenticateToken, async (req, res) => {
  try {
    const { controlPointId } = req.params;

    const checkins = await Checkin.findAll({
      where: { controlPointId },
      include: [{
        model: Rider,
        attributes: ['id', 'riderNumber', 'firstName', 'lastName']
      }],
      order: [['checkinTime', 'DESC']]
    });

    res.json(checkins);
  } catch (error) {
    console.error('Error fetching check-ins:', error);
    res.status(500).json({ message: 'Error fetching check-ins', error: error.message });
  }
});

module.exports = router;