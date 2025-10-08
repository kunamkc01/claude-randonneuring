// backend/src/middleware/upload.js
const multer = require('multer');
const path = require('path');
const fs = require('fs');

// Ensure upload directories exist
const ensureDirectoryExists = (dirPath) => {
  if (!fs.existsSync(dirPath)) {
    fs.mkdirSync(dirPath, { recursive: true });
  }
};

// Initialize all upload directories
const initializeUploadDirectories = () => {
  const directories = [
    'uploads/clubs',
    'uploads/events',
    'uploads/gpx',
    'uploads/selfies',
    'uploads/temp'
  ];
  
  directories.forEach(dir => ensureDirectoryExists(dir));
};

// Storage configuration for different file types
const createStorage = (subfolder) => {
  return multer.diskStorage({
    destination: (req, file, cb) => {
      const uploadPath = `uploads/${subfolder}`;
      ensureDirectoryExists(uploadPath);
      cb(null, uploadPath);
    },
    filename: (req, file, cb) => {
      const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
      const sanitizedFilename = file.originalname.replace(/[^a-zA-Z0-9.-]/g, '_');
      cb(null, `${subfolder}-${uniqueSuffix}-${sanitizedFilename}`);
    }
  });
};

// File filter for images
const imageFileFilter = (req, file, cb) => {
  const allowedMimes = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif'];
  const allowedExts = /jpeg|jpg|png|gif/;
  
  const extname = allowedExts.test(path.extname(file.originalname).toLowerCase());
  const mimetype = allowedMimes.includes(file.mimetype);
  
  if (mimetype && extname) {
    return cb(null, true);
  }
  
  cb(new Error(`Only image files are allowed (${allowedExts})`));
};

// File filter for GPX files
const gpxFileFilter = (req, file, cb) => {
  const allowedMimes = ['application/gpx+xml', 'application/xml', 'text/xml'];
  const allowedExts = /gpx|xml/;
  
  const extname = allowedExts.test(path.extname(file.originalname).toLowerCase());
  const mimetype = allowedMimes.includes(file.mimetype) || file.mimetype.includes('xml');
  
  if (mimetype || extname) {
    return cb(null, true);
  }
  
  cb(new Error('Only GPX/XML files are allowed'));
};

// File filter for any file type (with size limits)
const anyFileFilter = (req, file, cb) => {
  // Block executable files for security
  const blockedExts = /exe|bat|sh|cmd|com/;
  const extname = path.extname(file.originalname).toLowerCase();
  
  if (blockedExts.test(extname)) {
    return cb(new Error('Executable files are not allowed'));
  }
  
  cb(null, true);
};

// Upload configurations for different purposes
const uploadConfigs = {
  // Club logo upload
  clubLogo: multer({
    storage: createStorage('clubs'),
    limits: {
      fileSize: 5 * 1024 * 1024, // 5MB
      files: 1
    },
    fileFilter: imageFileFilter
  }),

  // Event picture upload
  eventPicture: multer({
    storage: createStorage('events'),
    limits: {
      fileSize: 10 * 1024 * 1024, // 10MB
      files: 1
    },
    fileFilter: imageFileFilter
  }),

  // GPX file upload
  gpxFile: multer({
    storage: createStorage('gpx'),
    limits: {
      fileSize: 10 * 1024 * 1024, // 10MB
      files: 1
    },
    fileFilter: gpxFileFilter
  }),

  // Selfie upload
  selfie: multer({
    storage: createStorage('selfies'),
    limits: {
      fileSize: 5 * 1024 * 1024, // 5MB
      files: 1
    },
    fileFilter: imageFileFilter
  }),

  // Multiple selfies for offline sync
  multipleSelfies: multer({
    storage: createStorage('selfies'),
    limits: {
      fileSize: 5 * 1024 * 1024, // 5MB per file
      files: 50 // Maximum 50 files in one upload
    },
    fileFilter: imageFileFilter
  }),

  // Event files (picture + GPX)
  eventFiles: multer({
    storage: multer.diskStorage({
      destination: (req, file, cb) => {
        const subfolder = file.fieldname === 'gpxFile' ? 'gpx' : 'events';
        const uploadPath = `uploads/${subfolder}`;
        ensureDirectoryExists(uploadPath);
        cb(null, uploadPath);
      },
      filename: (req, file, cb) => {
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
        const subfolder = file.fieldname === 'gpxFile' ? 'gpx' : 'event';
        const sanitizedFilename = file.originalname.replace(/[^a-zA-Z0-9.-]/g, '_');
        cb(null, `${subfolder}-${uniqueSuffix}-${sanitizedFilename}`);
      }
    }),
    limits: {
      fileSize: 10 * 1024 * 1024, // 10MB
      files: 2
    },
    fileFilter: (req, file, cb) => {
      if (file.fieldname === 'gpxFile') {
        return gpxFileFilter(req, file, cb);
      } else if (file.fieldname === 'picture') {
        return imageFileFilter(req, file, cb);
      }
      cb(new Error('Unexpected field'));
    }
  }),

  // Bulk rider CSV upload
  csvFile: multer({
    storage: createStorage('temp'),
    limits: {
      fileSize: 2 * 1024 * 1024, // 2MB
      files: 1
    },
    fileFilter: (req, file, cb) => {
      const allowedExts = /csv|txt/;
      const extname = allowedExts.test(path.extname(file.originalname).toLowerCase());
      
      if (extname || file.mimetype === 'text/csv') {
        return cb(null, true);
      }
      
      cb(new Error('Only CSV files are allowed'));
    }
  })
};

// Error handling middleware for multer
const handleUploadError = (err, req, res, next) => {
  if (err instanceof multer.MulterError) {
    if (err.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({ 
        message: 'File too large', 
        maxSize: '10MB' 
      });
    }
    if (err.code === 'LIMIT_FILE_COUNT') {
      return res.status(400).json({ 
        message: 'Too many files', 
        maxFiles: err.limit 
      });
    }
    if (err.code === 'LIMIT_UNEXPECTED_FILE') {
      return res.status(400).json({ 
        message: 'Unexpected file field',
        field: err.field
      });
    }
    return res.status(400).json({ 
      message: 'File upload error', 
      error: err.message 
    });
  }
  
  if (err) {
    return res.status(400).json({ 
      message: err.message || 'File upload failed' 
    });
  }
  
  next();
};

// Helper function to delete uploaded file
const deleteFile = (filePath) => {
  try {
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
      return true;
    }
    return false;
  } catch (error) {
    console.error('Error deleting file:', error);
    return false;
  }
};

// Helper function to get file info
const getFileInfo = (file) => {
  if (!file) return null;
  
  return {
    filename: file.filename,
    originalname: file.originalname,
    mimetype: file.mimetype,
    size: file.size,
    path: file.path,
    url: `/${file.path.replace(/\\/g, '/')}`
  };
};

// Initialize directories on module load
initializeUploadDirectories();

module.exports = {
  uploadConfigs,
  handleUploadError,
  deleteFile,
  getFileInfo,
  initializeUploadDirectories,
  imageFileFilter,
  gpxFileFilter,
  anyFileFilter
};