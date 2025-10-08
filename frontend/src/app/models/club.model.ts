import { User } from "./user.model";

// frontend/src/app/models/club.model.ts
export interface Club {
  id: string;
  name: string;
  description?: string;
  slogan?: string;
  logo?: string;
  location?: string;
  isActive: boolean;
  admins?: User[];
  volunteers?: User[];
  createdAt?: Date;
  updatedAt?: Date;
}

export interface ClubCreate {
  name: string;
  description?: string;
  slogan?: string;
  logo?: File;
  location?: string;
}

export interface ClubUpdate {
  name?: string;
  description?: string;
  slogan?: string;
  logo?: File;
  location?: string;
}
