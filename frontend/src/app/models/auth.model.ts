import { Rider } from "./rider.model";
import { User } from "./user.model";

// frontend/src/app/models/auth.model.ts
export interface LoginRequest {
  email: string;
  password: string;
}

export interface RiderLoginRequest {
  riderNumber: string;
  pin: string;
}

export interface AuthResponse {
  token: string;
  user?: User;
  rider?: Rider;
}

export interface RegisterRequest {
  email: string;
  password: string;
  firstName: string;
  lastName: string;
  phone?: string;
  isGlobalAdmin?: boolean;
}