// USAGE EXAMPLES FOR BACKEND UTILITIES

// ===== Example 1: Using upload middleware in routes =====

const express = require('express');
const router = express.Router();
const { uploadConfigs, handleUploadError } = require('../middleware/upload');

// Upload club logo
router.post('/clubs', 
  uploadConfigs.clubLogo.single('logo'),
  handleUploadError,
  async (req, res) => {
    // File is available in req.file
    const logoPath = req.file ? req.file.path : null;
    // Create club with logo
  }
);

// Upload event files (picture + GPX)
router.post('/events',
  uploadConfigs.eventFiles.fields([
    { name: 'picture', maxCount: 1 },
    { name: 'gpxFile', maxCount: 1 }
  ]),
  handleUploadError,
  async (req, res) => {
    const picturePath = req.files?.picture?.[0]?.path;
    const gpxPath = req.files?.gpxFile?.[0]?.path;
    // Create event with files
  }
);

// ===== Example 2: Using QR Code utility =====

const { 
  generateControlPointQR, 
  validateControlPointQR,
  batchGenerateControlPointQRs 
} = require('../utils/qrcode');

// Generate QR code for a control point
router.post('/control-points', async (req, res) => {
  try {
    const controlPoint = await ControlPoint.create(req.body);
    
    // Generate QR code
    const qrCode = await generateControlPointQR(controlPoint);
    
    // Save QR code to control point
    await controlPoint.update({ qrCode });
    
    res.json(controlPoint);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Validate QR code during check-in
router.post('/checkin/qr', async (req, res) => {
  try {
    const { qrData, eventId } = req.body;
    
    // Validate QR code
    const validatedData = validateControlPointQR(qrData, eventId);
    
    // Process check-in with validatedData.controlPointId
    // ...
    
    res.json({ success: true });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Batch generate QR codes for all control points
router.post('/events/:id/generate-qr-codes', async (req, res) => {
  try {
    const controlPoints = await ControlPoint.findAll({
      where: { eventId: req.params.id }
    });
    
    // Generate QR codes for all control points
    const updatedPoints = await batchGenerateControlPointQRs(
      controlPoints.map(cp => cp.toJSON())
    );
    
    // Update database
    for (const point of updatedPoints) {
      await ControlPoint.update(
        { qrCode: point.qrCode },
        { where: { id: point.id } }
      );
    }
    
    res.json({ message: 'QR codes generated successfully' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// ===== Example 3: Using GPX utility =====

const { 
  parseGPXFile,
  validateGPXFile,
  extractControlPointsFromGPX,
  getElevationProfile,
  calculateEstimatedTime
} = require('../utils/gpx');

// Upload and parse GPX file
router.post('/events/:id/upload-gpx',
  uploadConfigs.gpxFile.single('gpxFile'),
  handleUploadError,
  async (req, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({ error: 'No GPX file uploaded' });
      }

      const gpxPath = req.file.path;
      
      // Validate GPX file
      const validation = await validateGPXFile(gpxPath);
      if (!validation.valid) {
        return res.status(400).json({ error: validation.error });
      }

      // Parse GPX file
      const gpxData = await parseGPXFile(gpxPath);
      
      // Update event with GPX data
      await Event.update({
        gpxFile: gpxPath,
        distance: gpxData.totalDistance,
        elevationGain: gpxData.elevationGain
      }, {
        where: { id: req.params.id }
      });

      res.json({
        message: 'GPX file processed successfully',
        data: {
          totalDistance: gpxData.totalDistance,
          elevationGain: gpxData.elevationGain,
          elevationLoss: gpxData.elevationLoss,
          waypoints: gpxData.waypoints.length,
          tracks: gpxData.tracks.length
        }
      });
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  }
);

// Extract control points from GPX
router.post('/events/:id/extract-control-points', async (req, res) => {
  try {
    const event = await Event.findByPk(req.params.id);
    
    if (!event.gpxFile) {
      return res.status(400).json({ error: 'No GPX file found for event' });
    }

    // Extract control points (one every 50km by default)
    const suggestedPoints = await extractControlPointsFromGPX(
      event.gpxFile,
      50 // minimum distance between controls in km
    );

    // Optionally create control points automatically
    for (const point of suggestedPoints) {
      await ControlPoint.create({
        eventId: event.id,
        name: point.name,
        type: point.type,
        sequence: point.sequence,
        latitude: point.latitude,
        longitude: point.longitude,
        distanceFromStart: point.distanceFromStart
      });
    }

    res.json({
      message: 'Control points extracted successfully',
      controlPoints: suggestedPoints
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get elevation profile
router.get('/events/:id/elevation-profile', async (req, res) => {
  try {
    const event = await Event.findByPk(req.params.id);
    
    if (!event.gpxFile) {
      return res.status(400).json({ error: 'No GPX file found' });
    }

    const profile = await getElevationProfile(event.gpxFile, 100);
    
    res.json({ profile });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Calculate estimated time for event
router.get('/events/:id/estimated-time', async (req, res) => {
  try {
    const event = await Event.findByPk(req.params.id);
    
    if (!event.gpxFile) {
      // Use manual distance if no GPX
      const estimatedTime = calculateEstimatedTime(
        event.distance,
        0, // no elevation data
        20 // average speed 20 km/h
      );
      
      return res.json({ estimatedTime });
    }

    const gpxData = await parseGPXFile(event.gpxFile);
    
    const estimatedTime = calculateEstimatedTime(
      gpxData.totalDistance,
      gpxData.elevationGain,
      20 // average speed 20 km/h
    );

    res.json({
      estimatedTime,
      distance: gpxData.totalDistance,
      elevationGain: gpxData.elevationGain
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// ===== Example 4: Complete event creation with all utilities =====

router.post('/events/complete',
  uploadConfigs.eventFiles.fields([
    { name: 'picture', maxCount: 1 },
    { name: 'gpxFile', maxCount: 1 }
  ]),
  handleUploadError,
  async (req, res) => {
    try {
      const { name, clubId, requireGpsTag, requireSelfie } = req.body;
      
      const picturePath = req.files?.picture?.[0]?.path;
      const gpxPath = req.files?.gpxFile?.[0]?.path;

      let distance = 0;
      let elevationGain = 0;
      let timeLimit = 0;

      // If GPX file uploaded, parse it
      if (gpxPath) {
        const validation = await validateGPXFile(gpxPath);
        if (!validation.valid) {
          return res.status(400).json({ error: validation.error });
        }

        const gpxData = await parseGPXFile(gpxPath);
        distance = gpxData.totalDistance;
        elevationGain = gpxData.elevationGain;
        
        // Calculate time limit
        timeLimit = calculateEstimatedTime(distance, elevationGain, 15);
      }

      // Create event
      const event = await Event.create({
        name,
        clubId,
        distance,
        timeLimit,
        picture: picturePath,
        gpxFile: gpxPath,
        requireGpsTag,
        requireSelfie,
        startTime: req.body.startTime
      });

      // Extract and create control points from GPX
      if (gpxPath) {
        const controlPoints = await extractControlPointsFromGPX(gpxPath, 50);
        
        const createdControls = [];
        for (const point of controlPoints) {
          const control = await ControlPoint.create({
            eventId: event.id,
            ...point
          });

          // Generate QR code
          const qrCode = await generateControlPointQR(control);
          await control.update({ qrCode });
          
          createdControls.push(control);
        }

        // Get elevation profile for frontend
        const elevationProfile = await getElevationProfile(gpxPath, 50);

        res.status(201).json({
          event,
          controlPoints: createdControls,
          elevationProfile,
          gpxData: {
            distance,
            elevationGain,
            estimatedTime: timeLimit
          }
        });
      } else {
        res.status(201).json({ event });
      }
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  }
);

// ===== Example 5: File cleanup utility =====

const { deleteFile } = require('../middleware/upload');

// Delete event and associated files
router.delete('/events/:id', async (req, res) => {
  try {
    const event = await Event.findByPk(req.params.id);
    
    if (!event) {
      return res.status(404).json({ error: 'Event not found' });
    }

    // Delete associated files
    if (event.picture) {
      deleteFile(event.picture);
    }
    if (event.gpxFile) {
      deleteFile(event.gpxFile);
    }

    // Delete event
    await event.destroy();

    res.json({ message: 'Event deleted successfully' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// ===== Example 6: Custom QR code styling =====

const { generateStyledQRCode } = require('../utils/qrcode');

// Generate custom styled QR code for club branding
router.post('/clubs/:id/branded-qr', async (req, res) => {
  try {
    const club = await Club.findByPk(req.params.id);
    
    const qrCode = await generateStyledQRCode(
      {
        type: 'club',
        clubId: club.id,
        name: club.name
      },
      {
        darkColor: '#1976d2', // Club brand color
        lightColor: '#ffffff',
        size: 500,
        errorCorrectionLevel: 'H'
      }
    );

    res.json({ qrCode });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;