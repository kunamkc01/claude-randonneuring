import { ControlPoint } from "./control-point.model";
import { User } from "./user.model";

// frontend/src/app/models/control-volunteer.model.ts
export interface ControlVolunteer {
  id: string;
  controlPointId: string;
  volunteerId: string;
  ControlPoint?: ControlPoint;
  volunteer?: User;
  createdAt?: Date;
  updatedAt?: Date;
}
