import { Club } from "./club.model";
import { User } from "./user.model";

// frontend/src/app/models/club-volunteer.model.ts
export interface ClubVolunteer {
  id: string;
  userId: string;
  clubId: string;
  User?: User;
  Club?: Club;
  createdAt?: Date;
  updatedAt?: Date;
}