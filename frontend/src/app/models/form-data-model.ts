// frontend/src/app/models/form-data.model.ts
export interface ClubFormData {
  name: string;
  description: string;
  slogan: string;
  location: string;
  logoFile?: File;
  logoPreview?: string;
}

export interface EventFormData {
  clubId: string;
  name: string;
  description: string;
  distance: number;
  distanceUnit: 'km' | 'miles';
  startTime: Date;
  timeLimit: number;
  requireGpsTag: boolean;
  requireSelfie: boolean;
  pictureFile?: File;
  picturePreview?: string;
  gpxFile?: File;
  rideWithGpsUrl: string;
}

export interface ControlPointFormData {
  name: string;
  type: 'start' | 'control' | 'finish';
  sequence: number;
  latitude: number;
  longitude: number;
  distanceFromStart: number;
}

export interface RiderFormData {
  riderNumber: string;
  firstName: string;
  lastName: string;
  phone: string;
  email: string;
  emergencyContact: string;
  emergencyPhone: string;
}

export interface CheckinFormData {
  eventId: string;
  controlPointId: string;
  riderId: string;
  riderNumber?: string;
  selfieFile?: File;
  selfiePreview?: string;
  latitude?: number;
  longitude?: number;
  useCurrentLocation: boolean;
}