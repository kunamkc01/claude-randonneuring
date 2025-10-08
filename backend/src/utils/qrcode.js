// backend/src/utils/qrcode.js
const QRCode = require('qrcode');

/**
 * Generate QR code for a control point
 * @param {Object} controlPoint - Control point data
 * @returns {Promise<string>} Base64 encoded QR code image
 */
const generateControlPointQR = async (controlPoint) => {
  try {
    const data = {
      type: 'control_point',
      controlPointId: controlPoint.id,
      eventId: controlPoint.eventId,
      name: controlPoint.name,
      controlType: controlPoint.type,
      sequence: controlPoint.sequence,
      timestamp: new Date().toISOString()
    };

    const qrCodeOptions = {
      errorCorrectionLevel: 'H', // High error correction
      type: 'image/png',
      quality: 0.95,
      margin: 2,
      color: {
        dark: '#000000',
        light: '#FFFFFF'
      },
      width: 400 // Size in pixels
    };

    const qrCodeDataURL = await QRCode.toDataURL(JSON.stringify(data), qrCodeOptions);
    return qrCodeDataURL;
  } catch (error) {
    console.error('Error generating QR code:', error);
    throw new Error('Failed to generate QR code');
  }
};

/**
 * Generate QR code for rider check-in
 * @param {Object} rider - Rider data
 * @returns {Promise<string>} Base64 encoded QR code image
 */
const generateRiderQR = async (rider) => {
  try {
    const data = {
      type: 'rider',
      riderId: rider.id,
      riderNumber: rider.riderNumber,
      firstName: rider.firstName,
      lastName: rider.lastName,
      timestamp: new Date().toISOString()
    };

    const qrCodeOptions = {
      errorCorrectionLevel: 'M',
      type: 'image/png',
      quality: 0.9,
      margin: 1,
      width: 300
    };

    const qrCodeDataURL = await QRCode.toDataURL(JSON.stringify(data), qrCodeOptions);
    return qrCodeDataURL;
  } catch (error) {
    console.error('Error generating rider QR code:', error);
    throw new Error('Failed to generate rider QR code');
  }
};

/**
 * Generate QR code for event
 * @param {Object} event - Event data
 * @returns {Promise<string>} Base64 encoded QR code image
 */
const generateEventQR = async (event) => {
  try {
    const data = {
      type: 'event',
      eventId: event.id,
      eventName: event.name,
      clubId: event.clubId,
      startTime: event.startTime,
      distance: event.distance,
      timestamp: new Date().toISOString()
    };

    const qrCodeOptions = {
      errorCorrectionLevel: 'M',
      type: 'image/png',
      quality: 0.9,
      margin: 2,
      width: 350
    };

    const qrCodeDataURL = await QRCode.toDataURL(JSON.stringify(data), qrCodeOptions);
    return qrCodeDataURL;
  } catch (error) {
    console.error('Error generating event QR code:', error);
    throw new Error('Failed to generate event QR code');
  }
};

/**
 * Generate generic QR code from any data
 * @param {Object|string} data - Data to encode
 * @param {Object} options - QR code options
 * @returns {Promise<string>} Base64 encoded QR code image
 */
const generateQRCode = async (data, options = {}) => {
  try {
    const defaultOptions = {
      errorCorrectionLevel: 'M',
      type: 'image/png',
      quality: 0.9,
      margin: 1,
      width: 300,
      color: {
        dark: '#000000',
        light: '#FFFFFF'
      }
    };

    const qrCodeOptions = { ...defaultOptions, ...options };
    
    const dataString = typeof data === 'string' ? data : JSON.stringify(data);
    const qrCodeDataURL = await QRCode.toDataURL(dataString, qrCodeOptions);
    
    return qrCodeDataURL;
  } catch (error) {
    console.error('Error generating QR code:', error);
    throw new Error('Failed to generate QR code');
  }
};

/**
 * Generate QR code as SVG
 * @param {Object|string} data - Data to encode
 * @param {Object} options - QR code options
 * @returns {Promise<string>} SVG string
 */
const generateQRCodeSVG = async (data, options = {}) => {
  try {
    const defaultOptions = {
      errorCorrectionLevel: 'M',
      type: 'svg',
      margin: 1,
      width: 300,
      color: {
        dark: '#000000',
        light: '#FFFFFF'
      }
    };

    const qrCodeOptions = { ...defaultOptions, ...options };
    
    const dataString = typeof data === 'string' ? data : JSON.stringify(data);
    const qrCodeSVG = await QRCode.toString(dataString, qrCodeOptions);
    
    return qrCodeSVG;
  } catch (error) {
    console.error('Error generating QR code SVG:', error);
    throw new Error('Failed to generate QR code SVG');
  }
};

/**
 * Parse QR code data
 * @param {string} qrData - QR code data string
 * @returns {Object} Parsed data
 */
const parseQRData = (qrData) => {
  try {
    const data = JSON.parse(qrData);
    
    // Validate required fields based on type
    if (!data.type) {
      throw new Error('QR code type is missing');
    }

    switch (data.type) {
      case 'control_point':
        if (!data.controlPointId || !data.eventId) {
          throw new Error('Invalid control point QR code');
        }
        break;
      
      case 'rider':
        if (!data.riderId || !data.riderNumber) {
          throw new Error('Invalid rider QR code');
        }
        break;
      
      case 'event':
        if (!data.eventId) {
          throw new Error('Invalid event QR code');
        }
        break;
      
      default:
        // Generic QR code, no specific validation
        break;
    }

    return data;
  } catch (error) {
    console.error('Error parsing QR data:', error);
    throw new Error('Invalid QR code data');
  }
};

/**
 * Validate QR code data for control point check-in
 * @param {string} qrData - QR code data string
 * @param {string} eventId - Expected event ID
 * @returns {Object} Validated data
 */
const validateControlPointQR = (qrData, eventId) => {
  try {
    const data = parseQRData(qrData);
    
    if (data.type !== 'control_point') {
      throw new Error('QR code is not for a control point');
    }

    if (data.eventId !== eventId) {
      throw new Error('QR code is for a different event');
    }

    return data;
  } catch (error) {
    console.error('Error validating control point QR:', error);
    throw error;
  }
};

/**
 * Generate QR code with custom styling
 * @param {Object} data - Data to encode
 * @param {Object} styling - Custom styling options
 * @returns {Promise<string>} Base64 encoded QR code image
 */
const generateStyledQRCode = async (data, styling = {}) => {
  try {
    const {
      darkColor = '#000000',
      lightColor = '#FFFFFF',
      size = 300,
      margin = 1,
      errorCorrectionLevel = 'M'
    } = styling;

    const qrCodeOptions = {
      errorCorrectionLevel,
      type: 'image/png',
      quality: 0.95,
      margin,
      width: size,
      color: {
        dark: darkColor,
        light: lightColor
      }
    };

    const dataString = typeof data === 'string' ? data : JSON.stringify(data);
    const qrCodeDataURL = await QRCode.toDataURL(dataString, qrCodeOptions);
    
    return qrCodeDataURL;
  } catch (error) {
    console.error('Error generating styled QR code:', error);
    throw new Error('Failed to generate styled QR code');
  }
};

/**
 * Batch generate QR codes for multiple control points
 * @param {Array} controlPoints - Array of control point objects
 * @returns {Promise<Array>} Array of control points with QR codes
 */
const batchGenerateControlPointQRs = async (controlPoints) => {
  try {
    const results = await Promise.all(
      controlPoints.map(async (cp) => {
        const qrCode = await generateControlPointQR(cp);
        return {
          ...cp,
          qrCode
        };
      })
    );
    
    return results;
  } catch (error) {
    console.error('Error batch generating QR codes:', error);
    throw new Error('Failed to batch generate QR codes');
  }
};

/**
 * Generate QR code for volunteer assignment
 * @param {Object} assignment - Volunteer assignment data
 * @returns {Promise<string>} Base64 encoded QR code image
 */
const generateVolunteerAssignmentQR = async (assignment) => {
  try {
    const data = {
      type: 'volunteer_assignment',
      volunteerId: assignment.volunteerId,
      controlPointId: assignment.controlPointId,
      eventId: assignment.eventId,
      timestamp: new Date().toISOString()
    };

    const qrCodeOptions = {
      errorCorrectionLevel: 'M',
      type: 'image/png',
      quality: 0.9,
      margin: 1,
      width: 300
    };

    const qrCodeDataURL = await QRCode.toDataURL(JSON.stringify(data), qrCodeOptions);
    return qrCodeDataURL;
  } catch (error) {
    console.error('Error generating volunteer assignment QR code:', error);
    throw new Error('Failed to generate volunteer assignment QR code');
  }
};

module.exports = {
  generateControlPointQR,
  generateRiderQR,
  generateEventQR,
  generateQRCode,
  generateQRCodeSVG,
  generateStyledQRCode,
  parseQRData,
  validateControlPointQR,
  batchGenerateControlPointQRs,
  generateVolunteerAssignmentQR
};