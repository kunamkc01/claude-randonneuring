// backend/src/utils/gpx.js
const fs = require('fs').promises;
const path = require('path');
const { parseStringPromise } = require('xml2js');

/**
 * Parse GPX file and extract route information
 * @param {string} filePath - Path to GPX file
 * @returns {Promise<Object>} Parsed GPX data
 */
const parseGPXFile = async (filePath) => {
  try {
    const gpxContent = await fs.readFile(filePath, 'utf8');
    const gpxData = await parseStringPromise(gpxContent);
    
    const result = {
      metadata: extractMetadata(gpxData),
      waypoints: extractWaypoints(gpxData),
      tracks: extractTracks(gpxData),
      routes: extractRoutes(gpxData),
      totalDistance: 0,
      elevationGain: 0,
      elevationLoss: 0,
      bounds: null
    };

    // Calculate total distance and elevation
    if (result.tracks.length > 0) {
      const calculations = calculateTrackStats(result.tracks[0].points);
      result.totalDistance = calculations.distance;
      result.elevationGain = calculations.elevationGain;
      result.elevationLoss = calculations.elevationLoss;
      result.bounds = calculations.bounds;
    } else if (result.routes.length > 0) {
      const calculations = calculateRouteStats(result.routes[0].points);
      result.totalDistance = calculations.distance;
      result.elevationGain = calculations.elevationGain;
      result.elevationLoss = calculations.elevationLoss;
      result.bounds = calculations.bounds;
    }

    return result;
  } catch (error) {
    console.error('Error parsing GPX file:', error);
    throw new Error('Failed to parse GPX file');
  }
};

/**
 * Extract metadata from GPX data
 * @param {Object} gpxData - Parsed GPX XML data
 * @returns {Object} Metadata
 */
const extractMetadata = (gpxData) => {
  const metadata = gpxData?.gpx?.metadata?.[0] || {};
  
  return {
    name: metadata.name?.[0] || 'Unnamed Route',
    description: metadata.desc?.[0] || '',
    author: metadata.author?.[0]?.name?.[0] || '',
    time: metadata.time?.[0] || null,
    keywords: metadata.keywords?.[0] || '',
    bounds: metadata.bounds?.[0] || null
  };
};

/**
 * Extract waypoints from GPX data
 * @param {Object} gpxData - Parsed GPX XML data
 * @returns {Array} Waypoints
 */
const extractWaypoints = (gpxData) => {
  const waypoints = gpxData?.gpx?.wpt || [];
  
  return waypoints.map((wpt, index) => ({
    id: index,
    name: wpt.name?.[0] || `Waypoint ${index + 1}`,
    description: wpt.desc?.[0] || '',
    latitude: parseFloat(wpt.$.lat),
    longitude: parseFloat(wpt.$.lon),
    elevation: wpt.ele ? parseFloat(wpt.ele[0]) : null,
    time: wpt.time?.[0] || null,
    symbol: wpt.sym?.[0] || null,
    type: wpt.type?.[0] || 'waypoint'
  }));
};

/**
 * Extract tracks from GPX data
 * @param {Object} gpxData - Parsed GPX XML data
 * @returns {Array} Tracks
 */
const extractTracks = (gpxData) => {
  const tracks = gpxData?.gpx?.trk || [];
  
  return tracks.map((trk, trackIndex) => {
    const segments = trk.trkseg || [];
    const points = [];

    segments.forEach((seg) => {
      const segmentPoints = seg.trkpt || [];
      segmentPoints.forEach((pt, ptIndex) => {
        points.push({
          id: points.length,
          latitude: parseFloat(pt.$.lat),
          longitude: parseFloat(pt.$.lon),
          elevation: pt.ele ? parseFloat(pt.ele[0]) : null,
          time: pt.time?.[0] || null
        });
      });
    });

    return {
      id: trackIndex,
      name: trk.name?.[0] || `Track ${trackIndex + 1}`,
      description: trk.desc?.[0] || '',
      points: points
    };
  });
};

/**
 * Extract routes from GPX data
 * @param {Object} gpxData - Parsed GPX XML data
 * @returns {Array} Routes
 */
const extractRoutes = (gpxData) => {
  const routes = gpxData?.gpx?.rte || [];
  
  return routes.map((rte, routeIndex) => {
    const routePoints = rte.rtept || [];
    const points = routePoints.map((pt, ptIndex) => ({
      id: ptIndex,
      latitude: parseFloat(pt.$.lat),
      longitude: parseFloat(pt.$.lon),
      elevation: pt.ele ? parseFloat(pt.ele[0]) : null,
      name: pt.name?.[0] || null,
      description: pt.desc?.[0] || null
    }));

    return {
      id: routeIndex,
      name: rte.name?.[0] || `Route ${routeIndex + 1}`,
      description: rte.desc?.[0] || '',
      points: points
    };
  });
};

/**
 * Calculate distance between two GPS coordinates (Haversine formula)
 * @param {number} lat1 - Latitude of first point
 * @param {number} lon1 - Longitude of first point
 * @param {number} lat2 - Latitude of second point
 * @param {number} lon2 - Longitude of second point
 * @returns {number} Distance in kilometers
 */
const calculateDistance = (lat1, lon1, lat2, lon2) => {
  const R = 6371; // Earth's radius in kilometers
  const dLat = toRadians(lat2 - lat1);
  const dLon = toRadians(lon2 - lon1);
  
  const a = 
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRadians(lat1)) * Math.cos(toRadians(lat2)) *
    Math.sin(dLon / 2) * Math.sin(dLon / 2);
  
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  const distance = R * c;
  
  return distance;
};

/**
 * Convert degrees to radians
 * @param {number} degrees - Degrees
 * @returns {number} Radians
 */
const toRadians = (degrees) => {
  return degrees * (Math.PI / 180);
};

/**
 * Calculate track statistics
 * @param {Array} points - Track points
 * @returns {Object} Statistics
 */
const calculateTrackStats = (points) => {
  let totalDistance = 0;
  let elevationGain = 0;
  let elevationLoss = 0;
  
  let minLat = Infinity, maxLat = -Infinity;
  let minLon = Infinity, maxLon = -Infinity;

  for (let i = 1; i < points.length; i++) {
    const prev = points[i - 1];
    const curr = points[i];

    // Calculate distance
    const dist = calculateDistance(
      prev.latitude, prev.longitude,
      curr.latitude, curr.longitude
    );
    totalDistance += dist;

    // Calculate elevation changes
    if (prev.elevation !== null && curr.elevation !== null) {
      const elevDiff = curr.elevation - prev.elevation;
      if (elevDiff > 0) {
        elevationGain += elevDiff;
      } else {
        elevationLoss += Math.abs(elevDiff);
      }
    }

    // Update bounds
    minLat = Math.min(minLat, curr.latitude);
    maxLat = Math.max(maxLat, curr.latitude);
    minLon = Math.min(minLon, curr.longitude);
    maxLon = Math.max(maxLon, curr.longitude);
  }

  return {
    distance: totalDistance,
    elevationGain,
    elevationLoss,
    bounds: {
      minLat,
      maxLat,
      minLon,
      maxLon
    }
  };
};

/**
 * Calculate route statistics (same as track)
 * @param {Array} points - Route points
 * @returns {Object} Statistics
 */
const calculateRouteStats = calculateTrackStats;

/**
 * Extract control points from GPX waypoints
 * @param {string} filePath - Path to GPX file
 * @param {number} minDistance - Minimum distance between control points (km)
 * @returns {Promise<Array>} Suggested control points
 */
const extractControlPointsFromGPX = async (filePath, minDistance = 50) => {
  try {
    const gpxData = await parseGPXFile(filePath);
    const controlPoints = [];

    // First, use waypoints if available
    if (gpxData.waypoints.length > 0) {
      gpxData.waypoints.forEach((wpt, index) => {
        controlPoints.push({
          name: wpt.name,
          description: wpt.description,
          latitude: wpt.latitude,
          longitude: wpt.longitude,
          elevation: wpt.elevation,
          sequence: index,
          type: index === 0 ? 'start' : 
                index === gpxData.waypoints.length - 1 ? 'finish' : 'control'
        });
      });
    } else if (gpxData.tracks.length > 0) {
      // If no waypoints, generate from track points
      const points = gpxData.tracks[0].points;
      let cumulativeDistance = 0;
      let lastControlDistance = 0;

      controlPoints.push({
        name: 'Start',
        latitude: points[0].latitude,
        longitude: points[0].longitude,
        elevation: points[0].elevation,
        sequence: 0,
        type: 'start',
        distanceFromStart: 0
      });

      for (let i = 1; i < points.length; i++) {
        const dist = calculateDistance(
          points[i - 1].latitude, points[i - 1].longitude,
          points[i].latitude, points[i].longitude
        );
        cumulativeDistance += dist;

        // Add control point if distance threshold met
        if (cumulativeDistance - lastControlDistance >= minDistance) {
          controlPoints.push({
            name: `Control ${controlPoints.length}`,
            latitude: points[i].latitude,
            longitude: points[i].longitude,
            elevation: points[i].elevation,
            sequence: controlPoints.length,
            type: 'control',
            distanceFromStart: cumulativeDistance
          });
          lastControlDistance = cumulativeDistance;
        }
      }

      // Add finish point
      const lastPoint = points[points.length - 1];
      controlPoints.push({
        name: 'Finish',
        latitude: lastPoint.latitude,
        longitude: lastPoint.longitude,
        elevation: lastPoint.elevation,
        sequence: controlPoints.length,
        type: 'finish',
        distanceFromStart: cumulativeDistance
      });
    }

    return controlPoints;
  } catch (error) {
    console.error('Error extracting control points:', error);
    throw new Error('Failed to extract control points from GPX');
  }
};

/**
 * Validate GPX file format
 * @param {string} filePath - Path to GPX file
 * @returns {Promise<Object>} Validation result
 */
const validateGPXFile = async (filePath) => {
  try {
    const gpxContent = await fs.readFile(filePath, 'utf8');
    
    // Check if file is XML
    if (!gpxContent.trim().startsWith('<?xml') && !gpxContent.trim().startsWith('<gpx')) {
      return {
        valid: false,
        error: 'File is not a valid XML/GPX file'
      };
    }

    // Try to parse
    const gpxData = await parseStringPromise(gpxContent);
    
    // Check for GPX root element
    if (!gpxData.gpx) {
      return {
        valid: false,
        error: 'File does not contain GPX root element'
      };
    }

    // Check for at least one track, route, or waypoint
    const hasData = 
      (gpxData.gpx.trk && gpxData.gpx.trk.length > 0) ||
      (gpxData.gpx.rte && gpxData.gpx.rte.length > 0) ||
      (gpxData.gpx.wpt && gpxData.gpx.wpt.length > 0);

    if (!hasData) {
      return {
        valid: false,
        error: 'GPX file contains no tracks, routes, or waypoints'
      };
    }

    return {
      valid: true,
      message: 'GPX file is valid'
    };
  } catch (error) {
    return {
      valid: false,
      error: error.message || 'Failed to validate GPX file'
    };
  }
};

/**
 * Convert GPX to GeoJSON format
 * @param {string} filePath - Path to GPX file
 * @returns {Promise<Object>} GeoJSON object
 */
const convertGPXToGeoJSON = async (filePath) => {
  try {
    const gpxData = await parseGPXFile(filePath);
    
    const features = [];

    // Add waypoints as Point features
    gpxData.waypoints.forEach(wpt => {
      features.push({
        type: 'Feature',
        properties: {
          name: wpt.name,
          description: wpt.description,
          elevation: wpt.elevation,
          type: wpt.type
        },
        geometry: {
          type: 'Point',
          coordinates: [wpt.longitude, wpt.latitude, wpt.elevation || 0]
        }
      });
    });

    // Add tracks as LineString features
    gpxData.tracks.forEach(track => {
      const coordinates = track.points.map(pt => [
        pt.longitude,
        pt.latitude,
        pt.elevation || 0
      ]);

      features.push({
        type: 'Feature',
        properties: {
          name: track.name,
          description: track.description,
          type: 'track'
        },
        geometry: {
          type: 'LineString',
          coordinates: coordinates
        }
      });
    });

    // Add routes as LineString features
    gpxData.routes.forEach(route => {
      const coordinates = route.points.map(pt => [
        pt.longitude,
        pt.latitude,
        pt.elevation || 0
      ]);

      features.push({
        type: 'Feature',
        properties: {
          name: route.name,
          description: route.description,
          type: 'route'
        },
        geometry: {
          type: 'LineString',
          coordinates: coordinates
        }
      });
    });

    return {
      type: 'FeatureCollection',
      features: features,
      properties: {
        totalDistance: gpxData.totalDistance,
        elevationGain: gpxData.elevationGain,
        elevationLoss: gpxData.elevationLoss,
        bounds: gpxData.bounds
      }
    };
  } catch (error) {
    console.error('Error converting GPX to GeoJSON:', error);
    throw new Error('Failed to convert GPX to GeoJSON');
  }
};

/**
 * Get elevation profile from GPX
 * @param {string} filePath - Path to GPX file
 * @param {number} samplePoints - Number of sample points for profile
 * @returns {Promise<Array>} Elevation profile data
 */
const getElevationProfile = async (filePath, samplePoints = 100) => {
  try {
    const gpxData = await parseGPXFile(filePath);
    
    if (gpxData.tracks.length === 0) {
      throw new Error('No tracks found in GPX file');
    }

    const points = gpxData.tracks[0].points;
    const profile = [];
    let cumulativeDistance = 0;

    // Calculate distances for all points
    const pointsWithDistance = [{ ...points[0], distance: 0 }];
    
    for (let i = 1; i < points.length; i++) {
      const dist = calculateDistance(
        points[i - 1].latitude, points[i - 1].longitude,
        points[i].latitude, points[i].longitude
      );
      cumulativeDistance += dist;
      pointsWithDistance.push({
        ...points[i],
        distance: cumulativeDistance
      });
    }

    // Sample points evenly
    const totalDistance = cumulativeDistance;
    const interval = totalDistance / (samplePoints - 1);

    for (let i = 0; i < samplePoints; i++) {
      const targetDistance = i * interval;
      
      // Find closest point
      const closestPoint = pointsWithDistance.reduce((prev, curr) => {
        return Math.abs(curr.distance - targetDistance) < Math.abs(prev.distance - targetDistance) 
          ? curr 
          : prev;
      });

      profile.push({
        distance: closestPoint.distance,
        elevation: closestPoint.elevation || 0,
        latitude: closestPoint.latitude,
        longitude: closestPoint.longitude
      });
    }

    return profile;
  } catch (error) {
    console.error('Error getting elevation profile:', error);
    throw new Error('Failed to get elevation profile');
  }
};

/**
 * Calculate estimated time based on distance and elevation
 * @param {number} distance - Distance in kilometers
 * @param {number} elevationGain - Elevation gain in meters
 * @param {number} avgSpeed - Average speed in km/h (default: 20)
 * @returns {number} Estimated time in minutes
 */
const calculateEstimatedTime = (distance, elevationGain, avgSpeed = 20) => {
  // Base time from distance
  const baseTime = (distance / avgSpeed) * 60; // in minutes
  
  // Add time for elevation (Naismith's rule: 1 hour per 600m elevation gain)
  const elevationTime = (elevationGain / 600) * 60; // in minutes
  
  return Math.round(baseTime + elevationTime);
};

/**
 * Import GPX from RideWithGPS URL
 * @param {string} url - RideWithGPS route URL
 * @returns {Promise<string>} Path to downloaded GPX file
 */
const importFromRideWithGPS = async (url) => {
  try {
    // Extract route ID from URL
    const routeIdMatch = url.match(/routes\/(\d+)/);
    if (!routeIdMatch) {
      throw new Error('Invalid RideWithGPS URL');
    }

    const routeId = routeIdMatch[1];
    const gpxUrl = `https://ridewithgps.com/routes/${routeId}.gpx`;

    // Note: In production, you would use fetch or axios to download
    // For now, return the URL that can be used to download
    return {
      gpxUrl,
      routeId,
      message: 'Use this URL to download GPX file'
    };
  } catch (error) {
    console.error('Error importing from RideWithGPS:', error);
    throw new Error('Failed to import from RideWithGPS');
  }
};

/**
 * Simplify GPS track (reduce number of points)
 * @param {Array} points - GPS points
 * @param {number} tolerance - Simplification tolerance
 * @returns {Array} Simplified points
 */
const simplifyTrack = (points, tolerance = 0.0001) => {
  if (points.length <= 2) return points;

  // Douglas-Peucker algorithm
  const douglasPeucker = (pts, tol) => {
    if (pts.length <= 2) return pts;

    let maxDistance = 0;
    let index = 0;

    // Find point with maximum distance from line
    for (let i = 1; i < pts.length - 1; i++) {
      const distance = perpendicularDistance(
        pts[i],
        pts[0],
        pts[pts.length - 1]
      );

      if (distance > maxDistance) {
        maxDistance = distance;
        index = i;
      }
    }

    // If max distance greater than tolerance, recursively simplify
    if (maxDistance > tol) {
      const left = douglasPeucker(pts.slice(0, index + 1), tol);
      const right = douglasPeucker(pts.slice(index), tol);

      return left.slice(0, -1).concat(right);
    } else {
      return [pts[0], pts[pts.length - 1]];
    }
  };

  return douglasPeucker(points, tolerance);
};

/**
 * Calculate perpendicular distance from point to line
 * @param {Object} point - Point
 * @param {Object} lineStart - Line start point
 * @param {Object} lineEnd - Line end point
 * @returns {number} Distance
 */
const perpendicularDistance = (point, lineStart, lineEnd) => {
  const area = Math.abs(
    0.5 * (
      lineStart.latitude * lineEnd.longitude +
      lineEnd.latitude * point.longitude +
      point.latitude * lineStart.longitude -
      lineEnd.latitude * lineStart.longitude -
      point.latitude * lineEnd.longitude -
      lineStart.latitude * point.longitude
    )
  );

  const bottom = Math.sqrt(
    Math.pow(lineStart.latitude - lineEnd.latitude, 2) +
    Math.pow(lineStart.longitude - lineEnd.longitude, 2)
  );

  return (2 * area) / bottom;
};

module.exports = {
  parseGPXFile,
  extractControlPointsFromGPX,
  validateGPXFile,
  convertGPXToGeoJSON,
  getElevationProfile,
  calculateDistance,
  calculateEstimatedTime,
  importFromRideWithGPS,
  simplifyTrack,
  calculateTrackStats,
  extractMetadata,
  extractWaypoints,
  extractTracks,
  extractRoutes
};