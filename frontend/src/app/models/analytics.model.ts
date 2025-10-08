import { Checkin } from "./checkin.model";
import { ControlPoint } from "./control-point.model";

// frontend/src/app/models/analytics.model.ts
export interface Segment {
  from: string;
  to: string;
  distance: string;
  time: string;
  speed: string;
}

export interface OverallStats {
  totalDistance: string;
  totalTime: string;
  avgSpeed: string;
}

export interface RiderAnalytics {
  segments: Segment[];
  overall: OverallStats;
  checkins: Checkin[];
}

export interface EventStatistics {
  totalRiders: number;
  statusCounts: StatusCount[];
  controlPointStats: ControlPointStat[];
}

export interface StatusCount {
  status: 'registered' | 'started' | 'dnf' | 'finished';
  count: number;
}

export interface ControlPointStat {
  controlPointId: string;
  checkinCount: number;
  ControlPoint: ControlPoint;
}
