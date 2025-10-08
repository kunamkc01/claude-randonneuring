// frontend/src/app/models/gpx-data.model.ts
export interface GPXMetadata {
  name: string;
  description: string;
  author: string;
  time: string | null;
  keywords: string;
  bounds: any;
}

export interface GPXWaypoint {
  id: number;
  name: string;
  description: string;
  latitude: number;
  longitude: number;
  elevation: number | null;
  time: string | null;
  symbol: string | null;
  type: string;
}

export interface GPXPoint {
  id: number;
  latitude: number;
  longitude: number;
  elevation: number | null;
  time: string | null;
}

export interface GPXTrack {
  id: number;
  name: string;
  description: string;
  points: GPXPoint[];
}

export interface GPXRoute {
  id: number;
  name: string;
  description: string;
  points: GPXPoint[];
}

export interface GPXData {
  metadata: GPXMetadata;
  waypoints: GPXWaypoint[];
  tracks: GPXTrack[];
  routes: GPXRoute[];
  totalDistance: number;
  elevationGain: number;
  elevationLoss: number;
  bounds: {
    minLat: number;
    maxLat: number;
    minLon: number;
    maxLon: number;
  } | null;
}

export interface ElevationProfile {
  distance: number;
  elevation: number;
  latitude: number;
  longitude: number;
}
