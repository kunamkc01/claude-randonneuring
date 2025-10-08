// frontend/src/app/models/qr-code.model.ts
export interface QRCodeData {
  type: 'control_point' | 'rider' | 'event' | 'volunteer_assignment';
  controlPointId?: string;
  eventId?: string;
  riderId?: string;
  riderNumber?: string;
  volunteerId?: string;
  name?: string;
  controlType?: 'start' | 'control' | 'finish';
  sequence?: number;
  timestamp: string;
}
