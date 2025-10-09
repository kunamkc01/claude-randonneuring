// backend/src/routes/events.js
const express = require('express');
const multer = require('multer');
const path = require('path');
const QRCode = require('qrcode');
const { Event, ControlPoint, Club, Rider, EventRider, ControlVolunteer, User, Checkin } = require('../models');
const { authenticateToken, requireEventClubAdmin, requireEventAccess, getUserClubs } = require('../middleware/auth');


const router = express.Router();

// File upload configuration
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const folder = file.fieldname === 'gpxFile' ? 'uploads/gpx/' : 'uploads/events/';
    cb(null, folder);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, file.fieldname + '-' + uniqueSuffix + path.extname(file.originalname));
  }
});

const upload = multer({ 
  storage,
  limits: { fileSize: 10 * 1024 * 1024 } // 10MB
});

// Update "Get all events" to filter by user access
router.get('/', authenticateToken, async (req, res) => {
  try {
    const { clubId } = req.query;
    const where = { isActive: true };
    
    // Global admins see everything
    if (!req.user.isGlobalAdmin) {
      // Get user's accessible clubs
      const userClubIds = await getUserClubs(req.user.id, false);
      
      if (clubId) {
        // Check if user has access to requested club
        if (!userClubIds.includes(clubId)) {
          return res.status(403).json({ message: 'Access denied to this club' });
        }
        where.clubId = clubId;
      } else {
        // Filter to only user's clubs
        if (userClubIds.length === 0) {
          return res.json([]); // No access to any clubs
        }
        where.clubId = userClubIds;
      }
    } else if (clubId) {
      where.clubId = clubId;
    }
    
    const events = await Event.findAll({
      where,
      include: [
        { model: Club, attributes: ['id', 'name', 'logo'] },
        { model: ControlPoint, as: 'controlPoints' }
      ],
      order: [
        ['startTime', 'DESC'],
        [{ model: ControlPoint, as: 'controlPoints' }, 'sequence', 'ASC']
      ]
    });
    
    res.json(events);
  } catch (error) {
    console.error('Error fetching events:', error);
    res.status(500).json({ message: 'Error fetching events', error: error.message });
  }
});

// Update "Get event by ID" to check access
router.get('/:id', authenticateToken, requireEventAccess, async (req, res) => {
  try {
    // Event is already loaded and verified in middleware
    const event = await Event.findByPk(req.params.id, {
      include: [
        { model: Club, attributes: ['id', 'name', 'logo'] },
        { 
          model: ControlPoint, 
          as: 'controlPoints',
          include: [
            {
              model: User,
              as: 'volunteers',
              attributes: ['id', 'firstName', 'lastName'],
              through: { attributes: [] }
            }
          ]
        },
        {
          model: Rider,
          as: 'riders',
          through: { attributes: ['status', 'id'] }
        }
      ],
      order: [[{ model: ControlPoint, as: 'controlPoints' }, 'sequence', 'ASC']]
    });
    
    if (!event) {
      return res.status(404).json({ message: 'Event not found' });
    }
    
    res.json(event);
  } catch (error) {
    console.error('Error fetching event:', error);
    res.status(500).json({ message: 'Error fetching event', error: error.message });
  }
});


// Update "Create event" - use requireEventClubAdmin
router.post('/', authenticateToken, upload.fields([
  { name: 'picture', maxCount: 1 },
  { name: 'gpxFile', maxCount: 1 }
]), async (req, res) => {
  try {
    const {
      clubId,
      name,
      description,
      distance,
      distanceUnit,
      startTime,
      timeLimit,
      rideWithGpsUrl,
      requireGpsTag,
      requireSelfie
    } = req.body;
    
    if (!clubId || !name || !distance || !startTime || !timeLimit) {
      return res.status(400).json({ message: 'Missing required fields' });
    }

    // Check if user has admin access to this club
    if (!req.user.isGlobalAdmin) {
      const { isClubAdmin } = require('../middleware/auth');
      const hasAccess = await isClubAdmin(req.user.id, clubId);
      
      if (!hasAccess) {
        return res.status(403).json({ message: 'Club admin access required' });
      }
    }

    const event = await Event.create({
      clubId,
      name,
      description,
      distance: parseFloat(distance),
      distanceUnit: distanceUnit || 'km',
      startTime: new Date(startTime),
      timeLimit: parseInt(timeLimit),
      rideWithGpsUrl,
      requireGpsTag: requireGpsTag === 'true',
      requireSelfie: requireSelfie === 'true',
      picture: req.files?.picture ? `/uploads/events/${req.files.picture[0].filename}` : null,
      gpxFile: req.files?.gpxFile ? `/uploads/gpx/${req.files.gpxFile[0].filename}` : null
    });
    
    res.status(201).json(event);
  } catch (error) {
    console.error('Error creating event:', error);
    res.status(500).json({ message: 'Error creating event', error: error.message });
  }
});

// Update event
router.put('/:id', authenticateToken, requireEventClubAdmin, upload.fields([
  { name: 'picture', maxCount: 1 },
  { name: 'gpxFile', maxCount: 1 }
]), async (req, res) => {
  try {
    const event = await Event.findByPk(req.params.id);
    
    if (!event) {
      return res.status(404).json({ message: 'Event not found' });
    }
    
    const {
      name,
      description,
      distance,
      distanceUnit,
      startTime,
      timeLimit,
      rideWithGpsUrl,
      requireGpsTag,
      requireSelfie
    } = req.body;
    
    const updateData = {};
    
    if (name) updateData.name = name;
    if (description !== undefined) updateData.description = description;
    if (distance) updateData.distance = parseFloat(distance);
    if (distanceUnit) updateData.distanceUnit = distanceUnit;
    if (startTime) updateData.startTime = new Date(startTime);
    if (timeLimit) updateData.timeLimit = parseInt(timeLimit);
    if (rideWithGpsUrl !== undefined) updateData.rideWithGpsUrl = rideWithGpsUrl;
    if (requireGpsTag !== undefined) updateData.requireGpsTag = requireGpsTag === 'true';
    if (requireSelfie !== undefined) updateData.requireSelfie = requireSelfie === 'true';
    
    if (req.files?.picture) {
      updateData.picture = `/uploads/events/${req.files.picture[0].filename}`;
    }
    
    if (req.files?.gpxFile) {
      updateData.gpxFile = `/uploads/gpx/${req.files.gpxFile[0].filename}`;
    }

    await event.update(updateData);
    
    res.json(event);
  } catch (error) {
    console.error('Error updating event:', error);
    res.status(500).json({ message: 'Error updating event', error: error.message });
  }
});

// Delete event
router.delete('/:id', authenticateToken, requireEventClubAdmin, async (req, res) => {
  try {
    const event = await Event.findByPk(req.params.id);
    
    if (!event) {
      return res.status(404).json({ message: 'Event not found' });
    }
    
    await event.update({ isActive: false });
    res.json({ message: 'Event deleted successfully' });
  } catch (error) {
    console.error('Error deleting event:', error);
    res.status(500).json({ message: 'Error deleting event', error: error.message });
  }
});

// Add control point to event
router.post('/:id/control-points', authenticateToken, requireEventClubAdmin, async (req, res) => {
  try {
    const {
      name,
      type,
      sequence,
      latitude,
      longitude,
      distanceFromStart
    } = req.body;
    
    if (!name || !type || sequence === undefined || !latitude || !longitude) {
      return res.status(400).json({ message: 'Missing required fields' });
    }

    const eventId = req.params.id;
    
    const controlPoint = await ControlPoint.create({
      eventId,
      name,
      type,
      sequence: parseInt(sequence),
      latitude: parseFloat(latitude),
      longitude: parseFloat(longitude),
      distanceFromStart: parseFloat(distanceFromStart || 0)
    });
    
    // Generate QR code
    const qrData = JSON.stringify({
      controlPointId: controlPoint.id,
      eventId,
      name: controlPoint.name,
      type: controlPoint.type
    });
    
    const qrCode = await QRCode.toDataURL(qrData);
    await controlPoint.update({ qrCode });
    
    res.status(201).json(controlPoint);
  } catch (error) {
    console.error('Error creating control point:', error);
    res.status(500).json({ message: 'Error creating control point', error: error.message });
  }
});

// Update control point
router.put('/:eventId/control-points/:controlId', authenticateToken, requireEventClubAdmin, async (req, res) => {
  try {
    const controlPoint = await ControlPoint.findByPk(req.params.controlId);
    
    if (!controlPoint) {
      return res.status(404).json({ message: 'Control point not found' });
    }
    
    const {
      name,
      type,
      sequence,
      latitude,
      longitude,
      distanceFromStart
    } = req.body;
    
    const updateData = {};
    
    if (name) updateData.name = name;
    if (type) updateData.type = type;
    if (sequence !== undefined) updateData.sequence = parseInt(sequence);
    if (latitude) updateData.latitude = parseFloat(latitude);
    if (longitude) updateData.longitude = parseFloat(longitude);
    if (distanceFromStart !== undefined) updateData.distanceFromStart = parseFloat(distanceFromStart);

    await controlPoint.update(updateData);
    
    // Regenerate QR code if name changed
    if (name || type) {
      const qrData = JSON.stringify({
        controlPointId: controlPoint.id,
        eventId: controlPoint.eventId,
        name: controlPoint.name,
        type: controlPoint.type
      });
      const qrCode = await QRCode.toDataURL(qrData);
      await controlPoint.update({ qrCode });
    }
    
    res.json(controlPoint);
  } catch (error) {
    console.error('Error updating control point:', error);
    res.status(500).json({ message: 'Error updating control point', error: error.message });
  }
});

// Delete control point
router.delete('/:eventId/control-points/:controlId', authenticateToken, requireEventClubAdmin, async (req, res) => {
  try {
    const controlPoint = await ControlPoint.findByPk(req.params.controlId);
    
    if (!controlPoint) {
      return res.status(404).json({ message: 'Control point not found' });
    }
    
    await controlPoint.destroy();
    res.json({ message: 'Control point deleted successfully' });
  } catch (error) {
    console.error('Error deleting control point:', error);
    res.status(500).json({ message: 'Error deleting control point', error: error.message });
  }
});

// Assign volunteer to control point
router.post('/:eventId/control-points/:controlId/volunteers', authenticateToken, requireEventClubAdmin, async (req, res) => {
  try {
    const { volunteerId } = req.body;
    const { controlId } = req.params;
    
    if (!volunteerId) {
      return res.status(400).json({ message: 'Volunteer ID is required' });
    }

    const existing = await ControlVolunteer.findOne({
      where: { controlPointId: controlId, volunteerId }
    });
    
    if (existing) {
      return res.status(400).json({ message: 'Volunteer already assigned to this control point' });
    }
    
    await ControlVolunteer.create({
      controlPointId: controlId,
      volunteerId
    });
    
    res.status(201).json({ message: 'Volunteer assigned successfully' });
  } catch (error) {
    console.error('Error assigning volunteer:', error);
    res.status(500).json({ message: 'Error assigning volunteer', error: error.message });
  }
});

// Remove volunteer from control point
router.delete('/:eventId/control-points/:controlId/volunteers/:volunteerId', authenticateToken, requireEventClubAdmin, async (req, res) => {
  try {
    const { controlId, volunteerId } = req.params;
    
    const assignment = await ControlVolunteer.findOne({
      where: { controlPointId: controlId, volunteerId }
    });
    
    if (!assignment) {
      return res.status(404).json({ message: 'Volunteer assignment not found' });
    }
    
    await assignment.destroy();
    res.json({ message: 'Volunteer removed from control point' });
  } catch (error) {
    console.error('Error removing volunteer:', error);
    res.status(500).json({ message: 'Error removing volunteer', error: error.message });
  }
});

// Add rider to event
router.post('/:id/riders', authenticateToken, requireEventClubAdmin, async (req, res) => {
  try {
    const { riderId } = req.body;
    const eventId = req.params.id;
    
    if (!riderId) {
      return res.status(400).json({ message: 'Rider ID is required' });
    }

    const existing = await EventRider.findOne({
      where: { eventId, riderId }
    });
    
    if (existing) {
      return res.status(400).json({ message: 'Rider already registered for this event' });
    }
    
    await EventRider.create({ eventId, riderId, status: 'registered' });
    res.status(201).json({ message: 'Rider added successfully' });
  } catch (error) {
    console.error('Error adding rider:', error);
    res.status(500).json({ message: 'Error adding rider', error: error.message });
  }
});

// Bulk upload riders
router.post('/:id/riders/bulk', authenticateToken, requireEventClubAdmin, async (req, res) => {
  try {
    const { riders } = req.body;
    const eventId = req.params.id;
    
    if (!riders || !Array.isArray(riders) || riders.length === 0) {
      return res.status(400).json({ message: 'Riders array is required' });
    }

    const eventRiders = riders.map(riderId => ({
      eventId,
      riderId,
      status: 'registered'
    }));
    
    await EventRider.bulkCreate(eventRiders, { ignoreDuplicates: true });
    
    res.status(201).json({ 
      message: `${riders.length} riders added successfully` 
    });
  } catch (error) {
    console.error('Error bulk uploading riders:', error);
    res.status(500).json({ message: 'Error bulk uploading riders', error: error.message });
  }
});

// Remove rider from event
router.delete('/:eventId/riders/:riderId', authenticateToken, requireEventClubAdmin, async (req, res) => {
  try {
    const { eventId, riderId } = req.params;
    
    const eventRider = await EventRider.findOne({
      where: { eventId, riderId }
    });
    
    if (!eventRider) {
      return res.status(404).json({ message: 'Rider registration not found' });
    }
    
    await eventRider.destroy();
    res.json({ message: 'Rider removed from event' });
  } catch (error) {
    console.error('Error removing rider:', error);
    res.status(500).json({ message: 'Error removing rider', error: error.message });
  }
});

// Get event riders
router.get('/:id/riders', authenticateToken, requireEventClubAdmin, async (req, res) => {
  try {
    const eventRiders = await EventRider.findAll({
      where: { eventId: req.params.id },
      include: [{
        model: Rider,
        attributes: ['id', 'riderNumber', 'firstName', 'lastName', 'phone', 'email', 'emergencyContact', 'emergencyPhone', 'bibNumber', 'address', 'dateOfBirth', 'medicalInfo']
      }],
      order: [[Rider, 'riderNumber', 'ASC']]
    });
    
    res.json(eventRiders);
  } catch (error) {
    console.error('Error fetching riders:', error);
    res.status(500).json({ message: 'Error fetching riders', error: error.message });
  }
});

router.put('/:eventId/riders/:eventRiderId/status', authenticateToken, requireEventClubAdmin, async (req, res) => {
  try {
    const { eventRiderId } = req.params;
    const { status } = req.body;
    
    if (!status) {
      return res.status(400).json({ message: 'Status is required' });
    }

    // Validate status
    const validStatuses = ['registered', 'started', 'dnf', 'finished'];
    if (!validStatuses.includes(status)) {
      return res.status(400).json({ message: 'Invalid status value' });
    }

    const eventRider = await EventRider.findByPk(eventRiderId);
    
    if (!eventRider) {
      return res.status(404).json({ message: 'Event rider not found' });
    }
    
    await eventRider.update({ status });
    
    res.json({ message: 'Status updated successfully', eventRider });
  } catch (error) {
    console.error('Error updating rider status:', error);
    res.status(500).json({ message: 'Error updating rider status', error: error.message });
  }
});

// Get event leaderboard
router.get('/:id/leaderboard', authenticateToken, async (req, res) => {
  try {
    const eventId = req.params.id;

    // Get all riders for this event with their check-ins
    const eventRiders = await EventRider.findAll({
      where: { eventId },
      include: [{
        model: Rider,
        attributes: ['id', 'firstName', 'lastName', 'riderNumber']
      }]
    });

    // Get all check-ins for this event
    const checkins = await Checkin.findAll({
      where: { eventId },
      include: [{
        model: ControlPoint,
        attributes: ['id', 'sequence', 'type', 'distanceFromStart']
      }],
      order: [['checkinTime', 'ASC']]
    });

    // Calculate leaderboard
    const leaderboard = eventRiders.map(er => {
      const riderCheckins = checkins.filter(c => c.riderId === er.riderId);
      const completedControls = riderCheckins.length;
      
      // Calculate average speed if possible
      let avgSpeed = 0;
      if (riderCheckins.length >= 2) {
        const startCheckin = riderCheckins.find(c => c.ControlPoint.type === 'start') || riderCheckins[0];
        const latestCheckin = riderCheckins[riderCheckins.length - 1];
        
        const timeInHours = (new Date(latestCheckin.checkinTime) - new Date(startCheckin.checkinTime)) / (1000 * 60 * 60);
        const distance = latestCheckin.ControlPoint.distanceFromStart;
        
        if (timeInHours > 0 && distance > 0) {
          avgSpeed = distance / timeInHours;
        }
      }

      return {
        riderId: er.riderId,
        eventRiderId: er.id,
        riderName: `${er.Rider.firstName} ${er.Rider.lastName}`,
        riderNumber: er.Rider.riderNumber,
        completedControls,
        lastCheckinTime: riderCheckins.length > 0 ? riderCheckins[riderCheckins.length - 1].checkinTime : null,
        avgSpeed: avgSpeed.toFixed(2),
        status: er.status
      };
    });

    // Sort by completed controls (desc), then by last checkin time (asc)
    leaderboard.sort((a, b) => {
      if (b.completedControls !== a.completedControls) {
        return b.completedControls - a.completedControls;
      }
      
      if (a.lastCheckinTime && b.lastCheckinTime) {
        return new Date(a.lastCheckinTime) - new Date(b.lastCheckinTime);
      }
      
      return 0;
    });

    res.json(leaderboard);
  } catch (error) {
    console.error('Error fetching leaderboard:', error);
    res.status(500).json({ message: 'Error fetching leaderboard', error: error.message });
  }
});

// Get event summary statistics
router.get('/:id/summary', authenticateToken, async (req, res) => {
  try {
    const eventId = req.params.id;

    // Get event details
    const event = await Event.findByPk(eventId, {
      include: [{
        model: ControlPoint,
        as: 'controlPoints'
      }]
    });

    if (!event) {
      return res.status(404).json({ message: 'Event not found' });
    }

    // Get all event riders
    const eventRiders = await EventRider.findAll({
      where: { eventId },
      include: [{
        model: Rider,
        attributes: ['id', 'firstName', 'lastName', 'riderNumber']
      }]
    });

    // Get all check-ins
    const checkins = await Checkin.findAll({
      where: { eventId },
      include: [{
        model: ControlPoint,
        attributes: ['id', 'name', 'sequence', 'type']
      }, {
        model: Rider,
        attributes: ['id', 'riderNumber']
      }]
    });

    // Calculate event end time
    const eventStart = new Date(event.startTime);
    const eventEnd = new Date(eventStart.getTime() + event.timeLimit * 60000);
    const now = new Date();
    const isEventFinished = now > eventEnd;

    // Calculate summary statistics
    const totalRiders = eventRiders.length;
    const started = eventRiders.filter(er => er.status !== 'registered').length;
    const finished = eventRiders.filter(er => er.status === 'finished').length;
    const dnf = eventRiders.filter(er => er.status === 'dnf').length;
    const notStarted = eventRiders.filter(er => er.status === 'registered').length;

    // Calculate late finishers
    let lateFinish = 0;
    if (isEventFinished) {
      eventRiders.forEach(er => {
        if (er.status === 'finished' && er.checkInTime) {
          const finishTime = new Date(er.checkInTime);
          if (finishTime > eventEnd) {
            lateFinish++;
          }
        }
      });
    }

    // Calculate control point statistics
    const controlPointStats = event.controlPoints.map(cp => {
      const cpCheckins = checkins.filter(c => c.controlPointId === cp.id);
      const uniqueRiders = new Set(cpCheckins.map(c => c.riderId));
      
      return {
        id: cp.id,
        name: cp.name,
        type: cp.type,
        sequence: cp.sequence,
        ridersCheckedIn: uniqueRiders.size,
        percentage: totalRiders > 0 ? (uniqueRiders.size / totalRiders) * 100 : 0
      };
    });

    res.json({
      eventSummary: {
        totalRiders,
        started,
        finished,
        dnf,
        lateFinish,
        notStarted
      },
      controlPoints: controlPointStats,
      eventStatus: now < eventStart ? 'upcoming' : (now <= eventEnd ? 'ongoing' : 'finished'),
      timeRemaining: now <= eventEnd ? eventEnd - now : 0
    });
  } catch (error) {
    console.error('Error fetching event summary:', error);
    res.status(500).json({ message: 'Error fetching event summary', error: error.message });
  }
});


module.exports = router;