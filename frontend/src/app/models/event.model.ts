import { Club } from "./club.model";
import { ControlPoint } from "./control-point.model";
import { Rider } from "./rider.model";

// frontend/src/app/models/event.model.ts
export interface Event {
  id: string;
  clubId: string;
  name: string;
  description?: string;
  distance: number;
  distanceUnit: 'km' | 'miles';
  startTime: Date;
  timeLimit: number; // in minutes
  picture?: string;
  gpxFile?: string;
  rideWithGpsUrl?: string;
  requireGpsTag: boolean;
  requireSelfie: boolean;
  isActive: boolean;
  Club?: Club;
  controlPoints?: ControlPoint[];
  riders?: Rider[];
  createdAt?: Date;
  updatedAt?: Date;
}

export interface EventCreate {
  clubId: string;
  name: string;
  description?: string;
  distance: number;
  distanceUnit?: 'km' | 'miles';
  startTime: Date | string;
  timeLimit: number;
  picture?: File;
  gpxFile?: File;
  rideWithGpsUrl?: string;
  requireGpsTag?: boolean;
  requireSelfie?: boolean;
}

export interface EventUpdate {
  name?: string;
  description?: string;
  distance?: number;
  distanceUnit?: 'km' | 'miles';
  startTime?: Date | string;
  timeLimit?: number;
  picture?: File;
  gpxFile?: File;
  rideWithGpsUrl?: string;
  requireGpsTag?: boolean;
  requireSelfie?: boolean;
}

