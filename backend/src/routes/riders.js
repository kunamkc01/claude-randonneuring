// backend/src/routes/riders.js
const express = require('express');
const { Rider, Event, EventRider, User, Club, ControlPoint } = require('../models');
const { authenticateToken, requireClubAdmin } = require('../middleware/auth');

const router = express.Router();

// Generate random PIN
const generatePin = () => {
  return Math.floor(100000 + Math.random() * 900000).toString();
};

// Get all riders
router.get('/', authenticateToken, async (req, res) => {
  try {
    const riders = await Rider.findAll({
      attributes: { exclude: ['pin'] },
      include: [{
        model: User,
        attributes: ['id', 'email']
      }],
      order: [['riderNumber', 'ASC']]
    });
    res.json(riders);
  } catch (error) {
    console.error('Error fetching riders:', error);
    res.status(500).json({ message: 'Error fetching riders', error: error.message });
  }
});

// Get rider by ID
router.get('/:id', authenticateToken, async (req, res) => {
  try {
    const rider = await Rider.findByPk(req.params.id, {
      attributes: { exclude: ['pin'] },
      include: [
        {
          model: User,
          attributes: ['id', 'email']
        },
        {
          model: Event,
          as: 'events',
          through: { attributes: ['status'] }
        }
      ]
    });
    
    if (!rider) {
      return res.status(404).json({ message: 'Rider not found' });
    }
    
    res.json(rider);
  } catch (error) {
    console.error('Error fetching rider:', error);
    res.status(500).json({ message: 'Error fetching rider', error: error.message });
  }
});

// Create rider
router.post('/', authenticateToken, requireClubAdmin, async (req, res) => {
  try {
    const {
      riderNumber,
      firstName,
      lastName,
      phone,
      email,
      emergencyContact,
      emergencyPhone,
      userId
    } = req.body;
    
    if (!riderNumber || !firstName || !lastName || !phone) {
      return res.status(400).json({ message: 'Missing required fields' });
    }

    // Check if rider number already exists
    const existing = await Rider.findOne({ where: { riderNumber } });
    if (existing) {
      return res.status(400).json({ message: 'Rider number already exists' });
    }
    
    const rider = await Rider.create({
      riderNumber,
      firstName,
      lastName,
      phone,
      email,
      emergencyContact,
      emergencyPhone,
      userId,
      pin: generatePin()
    });
    
    res.status(201).json({
      id: rider.id,
      riderNumber: rider.riderNumber,
      firstName: rider.firstName,
      lastName: rider.lastName,
      phone: rider.phone,
      email: rider.email,
      emergencyContact: rider.emergencyContact,
      emergencyPhone: rider.emergencyPhone
    });
  } catch (error) {
    console.error('Error creating rider:', error);
    res.status(500).json({ message: 'Error creating rider', error: error.message });
  }
});

// Bulk create riders
router.post('/bulk', authenticateToken, requireClubAdmin, async (req, res) => {
  try {
    const { riders } = req.body;
    
    if (!riders || !Array.isArray(riders) || riders.length === 0) {
      return res.status(400).json({ message: 'Riders array is required' });
    }

    const ridersWithPins = riders.map(rider => ({
      ...rider,
      pin: generatePin()
    }));
    
    const createdRiders = await Rider.bulkCreate(ridersWithPins, {
      ignoreDuplicates: true,
      returning: true,
      validate: true
    });
    
    res.status(201).json({
      message: `${createdRiders.length} riders created successfully`,
      riders: createdRiders.map(r => ({
        id: r.id,
        riderNumber: r.riderNumber,
        firstName: r.firstName,
        lastName: r.lastName,
        phone: r.phone,
        email: r.email
      }))
    });
  } catch (error) {
    console.error('Error bulk creating riders:', error);
    res.status(500).json({ message: 'Error bulk creating riders', error: error.message });
  }
});

// Update rider
router.put('/:id', authenticateToken, requireClubAdmin, async (req, res) => {
  try {
    const rider = await Rider.findByPk(req.params.id);
    
    if (!rider) {
      return res.status(404).json({ message: 'Rider not found' });
    }
    
    const {
      firstName,
      lastName,
      phone,
      email,
      emergencyContact,
      emergencyPhone,
      riderNumber
    } = req.body;
    
    const updateData = {};
    
    if (firstName) updateData.firstName = firstName;
    if (lastName) updateData.lastName = lastName;
    if (phone) updateData.phone = phone;
    if (email !== undefined) updateData.email = email;
    if (emergencyContact !== undefined) updateData.emergencyContact = emergencyContact;
    if (emergencyPhone !== undefined) updateData.emergencyPhone = emergencyPhone;
    if (riderNumber) {
      // Check if new rider number is already taken
      const existing = await Rider.findOne({ 
        where: { riderNumber },
        attributes: ['id']
      });
      if (existing && existing.id !== rider.id) {
        return res.status(400).json({ message: 'Rider number already exists' });
      }
      updateData.riderNumber = riderNumber;
    }

    await rider.update(updateData);
    
    res.json({
      id: rider.id,
      riderNumber: rider.riderNumber,
      firstName: rider.firstName,
      lastName: rider.lastName,
      phone: rider.phone,
      email: rider.email,
      emergencyContact: rider.emergencyContact,
      emergencyPhone: rider.emergencyPhone
    });
  } catch (error) {
    console.error('Error updating rider:', error);
    res.status(500).json({ message: 'Error updating rider', error: error.message });
  }
});

// Delete rider
router.delete('/:id', authenticateToken, requireClubAdmin, async (req, res) => {
  try {
    const rider = await Rider.findByPk(req.params.id);
    
    if (!rider) {
      return res.status(404).json({ message: 'Rider not found' });
    }
    
    await rider.destroy();
    res.json({ message: 'Rider deleted successfully' });
  } catch (error) {
    console.error('Error deleting rider:', error);
    res.status(500).json({ message: 'Error deleting rider', error: error.message });
  }
});

// Reset rider PIN
router.post('/:id/reset-pin', authenticateToken, requireClubAdmin, async (req, res) => {
  try {
    const rider = await Rider.findByPk(req.params.id);
    
    if (!rider) {
      return res.status(404).json({ message: 'Rider not found' });
    }
    
    const newPin = generatePin();
    await rider.update({ pin: newPin });
    
    // TODO: Send SMS with new PIN using Twilio or similar service
    // Example implementation:
    // await sendSMS(rider.phone, `Your new PIN for rider ${rider.riderNumber} is: ${newPin}`);
    
    res.json({ 
      message: 'PIN reset successfully and sent to rider',
      // In development, return the PIN. Remove this in production!
      ...(process.env.NODE_ENV === 'development' && { pin: newPin })
    });
  } catch (error) {
    console.error('Error resetting PIN:', error);
    res.status(500).json({ message: 'Error resetting PIN', error: error.message });
  }
});

// Get rider's events
router.get('/:id/events', authenticateToken, async (req, res) => {
  try {
    const eventRiders = await EventRider.findAll({
      where: { riderId: req.params.id },
      include: [{
        model: Event,
        include: [{
          model: Club,
          attributes: ['id', 'name', 'logo']
        }, {
          model: ControlPoint,
          as: 'controlPoints',
          //order: [['sequence', 'ASC']]
        }],
      }],
      order: [[Event, 'startTime', 'DESC']]
    });
    
    console.log(eventRiders);
    res.json(eventRiders);
  } catch (error) {
    console.error('Error fetching rider events:', error);
    res.status(500).json({ message: 'Error fetching rider events', error: error.message });
  }
});

module.exports = router;