import { Rider } from "./rider.model";

// frontend/src/app/models/event-rider.model.ts
export interface EventRider {
  id: string;
  eventId: string;
  riderId: string;
  status: 'registered' | 'started' | 'dnf' | 'finished';
  Event?: Event;
  Rider?: Rider;
  createdAt?: Date;
  updatedAt?: Date;
}

