import { Club } from "./club.model";
import { User } from "./user.model";

// frontend/src/app/models/club-admin.model.ts
export interface ClubAdmin {
  id: string;
  userId: string;
  clubId: string;
  User?: User;
  Club?: Club;
  createdAt?: Date;
  updatedAt?: Date;
}