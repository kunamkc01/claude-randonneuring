import { ControlPoint } from "./control-point.model";
import { Rider } from "./rider.model";
import { User } from "./user.model";

// frontend/src/app/models/checkin.model.ts
export interface Checkin {
  id: string;
  riderId: string;
  eventId: string;
  controlPointId: string;
  checkinTime: Date;
  latitude?: number;
  longitude?: number;
  selfieUrl?: string;
  volunteerId?: string;
  isOffline: boolean;
  syncedAt?: Date;
  modifiedBy?: string;
  Rider?: Rider;
  Event?: Event;
  ControlPoint?: ControlPoint;
  volunteer?: User;
  createdAt?: Date;
  updatedAt?: Date;
}

export interface CheckinCreate {
  riderId: string;
  eventId: string;
  controlPointId: string;
  checkinTime?: Date | string;
  latitude?: number;
  longitude?: number;
  selfie?: File;
  isOffline?: boolean;
}

export interface CheckinUpdate {
  checkinTime: Date | string;
}

export interface QRCheckin {
  qrData: string;
  riderId: string;
  eventId: string;
  latitude?: number;
  longitude?: number;
  selfie?: File;
}

export interface OfflineCheckin {
  riderId: string;
  eventId: string;
  controlPointId: string;
  checkinTime: string;
  latitude?: number;
  longitude?: number;
  selfieBlob?: Blob;
  volunteerId?: string;
}