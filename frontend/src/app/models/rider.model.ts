// frontend/src/app/models/rider.model.ts
export interface Rider {
  id: string;
  userId?: string;
  riderNumber: string;
  firstName: string;
  lastName: string;
  phone: string;
  email?: string;
  emergencyContact?: string;
  emergencyPhone?: string;
  events?: Event[];
  createdAt?: Date;
  updatedAt?: Date;
}

export interface RiderCreate {
  riderNumber: string;
  firstName: string;
  lastName: string;
  phone: string;
  email?: string;
  emergencyContact?: string;
  emergencyPhone?: string;
  userId?: string;
}

export interface RiderUpdate {
  firstName?: string;
  lastName?: string;
  phone?: string;
  email?: string;
  emergencyContact?: string;
  emergencyPhone?: string;
  riderNumber?: string;
}

export interface RiderBulkCreate {
  riders: RiderCreate[];
}