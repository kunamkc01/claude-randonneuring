// backend/src/routes/clubs.js
const express = require('express');
const multer = require('multer');
const path = require('path');
const { Club, User, ClubAdmin, ClubVolunteer } = require('../models');
const { authenticateToken, requireGlobalAdmin, requireClubAdmin } = require('../middleware/auth');

const router = express.Router();

// File upload configuration
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, 'uploads/clubs/');
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, 'club-' + uniqueSuffix + path.extname(file.originalname));
  }
});

const upload = multer({ 
  storage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB
  fileFilter: (req, file, cb) => {
    const allowedTypes = /jpeg|jpg|png|gif/;
    const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = allowedTypes.test(file.mimetype);
    
    if (mimetype && extname) {
      return cb(null, true);
    }
    cb(new Error('Only image files are allowed'));
  }
});

// Update "Get all clubs" to filter by user access
router.get('/', authenticateToken, async (req, res) => {
  try {
    let clubs;
    
    if (req.user.isGlobalAdmin) {
      // Global admins see all clubs
      clubs = await Club.findAll({
        where: { isActive: true },
        include: [
          { 
            model: User, 
            as: 'admins', 
            attributes: ['id', 'firstName', 'lastName', 'email'],
            through: { attributes: [] }
          },
          { 
            model: User, 
            as: 'volunteers', 
            attributes: ['id', 'firstName', 'lastName', 'email'],
            through: { attributes: [] }
          }
        ],
        order: [['name', 'ASC']]
      });
    } else {
      // Get user's accessible club IDs
      const { getUserClubs } = require('../middleware/auth');
      const clubIds = await getUserClubs(req.user.id, false);
      
      if (clubIds.length === 0) {
        return res.json([]);
      }
      
      clubs = await Club.findAll({
        where: { 
          isActive: true,
          id: clubIds
        },
        include: [
          { 
            model: User, 
            as: 'admins', 
            attributes: ['id', 'firstName', 'lastName', 'email'],
            through: { attributes: [] }
          },
          { 
            model: User, 
            as: 'volunteers', 
            attributes: ['id', 'firstName', 'lastName', 'email'],
            through: { attributes: [] }
          }
        ],
        order: [['name', 'ASC']]
      });
    }
    
    res.json(clubs);
  } catch (error) {
    console.error('Error fetching clubs:', error);
    res.status(500).json({ message: 'Error fetching clubs', error: error.message });
  }
});

// Update "Get club by ID" to check access
router.get('/:id', authenticateToken, async (req, res) => {
  try {
    // Check if user has access to this club
    if (!req.user.isGlobalAdmin) {
      const { isClubAdmin, isClubVolunteer } = require('../middleware/auth');
      const clubId = req.params.id;
      
      const hasAdminAccess = await isClubAdmin(req.user.id, clubId);
      const hasVolunteerAccess = await isClubVolunteer(req.user.id, clubId);
      
      if (!hasAdminAccess && !hasVolunteerAccess) {
        return res.status(403).json({ message: 'Access denied to this club' });
      }
    }
    
    const club = await Club.findByPk(req.params.id, {
      include: [
        { 
          model: User, 
          as: 'admins', 
          attributes: ['id', 'firstName', 'lastName', 'email', 'phone'],
          through: { attributes: [] }
        },
        { 
          model: User, 
          as: 'volunteers', 
          attributes: ['id', 'firstName', 'lastName', 'email', 'phone'],
          through: { attributes: [] }
        }
      ]
    });
    
    if (!club) {
      return res.status(404).json({ message: 'Club not found' });
    }
    
    res.json(club);
  } catch (error) {
    console.error('Error fetching club:', error);
    res.status(500).json({ message: 'Error fetching club', error: error.message });
  }
});

// Create club (Global Admin only)
router.post('/', authenticateToken, requireGlobalAdmin, upload.single('logo'), async (req, res) => {
  try {
    const { name, description, slogan, location } = req.body;
    
    if (!name) {
      return res.status(400).json({ message: 'Club name is required' });
    }

    const existingClub = await Club.findOne({ where: { name } });
    if (existingClub) {
      return res.status(400).json({ message: 'Club with this name already exists' });
    }

    const club = await Club.create({
      name,
      description,
      slogan,
      location,
      logo: req.file ? `/uploads/clubs/${req.file.filename}` : null
    });
    
    res.status(201).json(club);
  } catch (error) {
    console.error('Error creating club:', error);
    res.status(500).json({ message: 'Error creating club', error: error.message });
  }
});

// Update club
router.put('/:id', authenticateToken, requireGlobalAdmin, upload.single('logo'), async (req, res) => {
  try {
    const { name, description, slogan, location } = req.body;
    const club = await Club.findByPk(req.params.id);
    
    if (!club) {
      return res.status(404).json({ message: 'Club not found' });
    }
    
    const updateData = {
      name: name || club.name,
      description: description !== undefined ? description : club.description,
      slogan: slogan !== undefined ? slogan : club.slogan,
      location: location !== undefined ? location : club.location
    };

    if (req.file) {
      updateData.logo = `/uploads/clubs/${req.file.filename}`;
    }

    await club.update(updateData);
    
    res.json(club);
  } catch (error) {
    console.error('Error updating club:', error);
    res.status(500).json({ message: 'Error updating club', error: error.message });
  }
});

// Delete club (soft delete)
router.delete('/:id', authenticateToken, requireGlobalAdmin, async (req, res) => {
  try {
    const club = await Club.findByPk(req.params.id);
    
    if (!club) {
      return res.status(404).json({ message: 'Club not found' });
    }
    
    await club.update({ isActive: false });
    res.json({ message: 'Club deleted successfully' });
  } catch (error) {
    console.error('Error deleting club:', error);
    res.status(500).json({ message: 'Error deleting club', error: error.message });
  }
});

// Add admin to club
router.post('/:id/admins', authenticateToken, async (req, res) => {
  try {
    console.log(req.body);
    const { userIds } = req.body;
    const clubId = req.params.id;
    console.log(userIds);
    if (!userIds) {
      return res.status(400).json({ message: 'User ID is required' });
    }

    // Check permissions
    if (!req.user.isGlobalAdmin) {
      const isAdmin = await ClubAdmin.findOne({
        where: { userId: req.user.id, clubId }
      });
      
      if (!isAdmin) {
        return res.status(403).json({ message: 'Only club admins can add other admins' });
      }
    }
    
    const user = await User.findByPk(userIds[0]);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }
    
    const userId = userIds[0];
    const existingAdmin = await ClubAdmin.findOne({
      where: { userId, clubId }
    });
    
    if (existingAdmin) {
      return res.status(400).json({ message: 'User is already an admin' });
    }
    
    await ClubAdmin.create({ userId, clubId });
    res.status(201).json({ message: 'Admin added successfully' });
  } catch (error) {
    console.error('Error adding admin:', error);
    res.status(500).json({ message: 'Error adding admin', error: error.message });
  }
});

// Remove admin from club
router.delete('/:clubId/admins/:userId', authenticateToken, async (req, res) => {
  try {
    const { clubId, userId } = req.params;
    
    if (!req.user.isGlobalAdmin) {
      return res.status(403).json({ message: 'Only global admins can remove club admins' });
    }
    
    const admin = await ClubAdmin.findOne({
      where: { userId, clubId }
    });
    
    if (!admin) {
      return res.status(404).json({ message: 'Admin not found' });
    }
    
    await admin.destroy();
    res.json({ message: 'Admin removed successfully' });
  } catch (error) {
    console.error('Error removing admin:', error);
    res.status(500).json({ message: 'Error removing admin', error: error.message });
  }
});

// Add volunteer to club
router.post('/:id/volunteers', authenticateToken, requireClubAdmin, async (req, res) => {
  try {
    const { userId } = req.body;
    const clubId = req.params.id;
    
    if (!userId) {
      return res.status(400).json({ message: 'User ID is required' });
    }

    const user = await User.findByPk(userId);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }
    
    const existingVolunteer = await ClubVolunteer.findOne({
      where: { userId, clubId }
    });
    
    if (existingVolunteer) {
      return res.status(400).json({ message: 'User is already a volunteer' });
    }
    
    await ClubVolunteer.create({ userId, clubId });
    res.status(201).json({ message: 'Volunteer added successfully' });
  } catch (error) {
    console.error('Error adding volunteer:', error);
    res.status(500).json({ message: 'Error adding volunteer', error: error.message });
  }
});

// Remove volunteer from club
router.delete('/:clubId/volunteers/:userId', authenticateToken, requireClubAdmin, async (req, res) => {
  try {
    const { clubId, userId } = req.params;
    
    const volunteer = await ClubVolunteer.findOne({
      where: { userId, clubId }
    });
    
    if (!volunteer) {
      return res.status(404).json({ message: 'Volunteer not found' });
    }
    
    await volunteer.destroy();
    res.json({ message: 'Volunteer removed successfully' });
  } catch (error) {
    console.error('Error removing volunteer:', error);
    res.status(500).json({ message: 'Error removing volunteer', error: error.message });
  }
});

// Get club admins
router.get('/:id/admins', authenticateToken, async (req, res) => {
  try {
    const admins = await ClubAdmin.findAll({
      where: { clubId: req.params.id },
      include: [{ 
        model: User, 
        attributes: ['id', 'firstName', 'lastName', 'email', 'phone'] 
      }]
    });
    res.json(admins);
  } catch (error) {
    console.error('Error fetching admins:', error);
    res.status(500).json({ message: 'Error fetching admins', error: error.message });
  }
});

// Get club volunteers
router.get('/:id/volunteers', authenticateToken, async (req, res) => {
  try {
    const volunteers = await ClubVolunteer.findAll({
      where: { clubId: req.params.id },
      include: [{ 
        model: User, 
        attributes: ['id', 'firstName', 'lastName', 'email', 'phone'] 
      }]
    });
    res.json(volunteers);
  } catch (error) {
    console.error('Error fetching volunteers:', error);
    res.status(500).json({ message: 'Error fetching volunteers', error: error.message });
  }
});

module.exports = router;