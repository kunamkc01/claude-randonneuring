// frontend/src/app/models/user.model.ts
export interface User {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  phone?: string;
  isGlobalAdmin: boolean;
  isActive: boolean;
  createdAt?: Date;
  updatedAt?: Date;
}

export interface UserCreate {
  email: string;
  password: string;
  firstName: string;
  lastName: string;
  phone?: string;
  isGlobalAdmin?: boolean;
}

export interface UserUpdate {
  firstName?: string;
  lastName?: string;
  phone?: string;
  password?: string;
}
