import { User } from "./user.model";

// frontend/src/app/models/control-point.model.ts
export interface ControlPoint {
  id: string;
  eventId: string;
  name: string;
  type: 'start' | 'control' | 'finish';
  sequence: number;
  latitude: number;
  longitude: number;
  qrCode?: string;
  distanceFromStart: number;
  volunteers?: User[];
  createdAt?: Date;
  updatedAt?: Date;
}

export interface ControlPointCreate {
  eventId: string;
  name: string;
  type: 'start' | 'control' | 'finish';
  sequence: number;
  latitude: number;
  longitude: number;
  distanceFromStart?: number;
}

export interface ControlPointUpdate {
  name?: string;
  type?: 'start' | 'control' | 'finish';
  sequence?: number;
  latitude?: number;
  longitude?: number;
  distanceFromStart?: number;
}