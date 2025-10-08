// frontend/src/app/models/enums.ts
export enum UserRole {
  GLOBAL_ADMIN = 'globalAdmin',
  CLUB_ADMIN = 'clubAdmin',
  VOLUNTEER = 'volunteer',
  RIDER = 'rider'
}

export enum EventStatus {
  UPCOMING = 'upcoming',
  ONGOING = 'ongoing',
  COMPLETED = 'completed',
  DNF = 'dnf'
}

export enum ControlPointType {
  START = 'start',
  CONTROL = 'control',
  FINISH = 'finish'
}

export enum RiderStatus {
  REGISTERED = 'registered',
  STARTED = 'started',
  DNF = 'dnf',
  FINISHED = 'finished'
}

export enum DistanceUnit {
  KM = 'km',
  MILES = 'miles'
}

export enum QRCodeType {
  CONTROL_POINT = 'control_point',
  RIDER = 'rider',
  EVENT = 'event',
  VOLUNTEER_ASSIGNMENT = 'volunteer_assignment'
}