export type UserRole = "coach" | "technician";

export interface User {
  id: number;
  username: string;
  role: UserRole;
  name: string;
  createdAt: string;
}

export type Discipline = "track" | "road";

export interface Athlete {
  id: number;
  name: string;
  height: number;
  armSpan: number;
  discipline: Discipline;
  powerRangeMin: number;
  powerRangeMax: number;
  ridingPosition: string;
  createdAt: string;
  createdBy: number;
}

export interface BikeGeometry {
  stack: number;
  reach: number;
  headTubeAngle: number;
  seatTubeAngle: number;
  wheelBase: number;
}

export interface Bike {
  id: number;
  frameNumber: string;
  type: Discipline;
  weight: number;
  geometry: BikeGeometry;
  wheelset: string;
  handlebarPosition: number;
  seatHeight: number;
  athleteId: number | null;
  athlete?: Athlete;
  createdAt: string;
  createdBy: number;
}

export type InspectionStatus = "pending" | "passed" | "rectify";

export interface InspectionItems {
  weight: { pass: boolean; value: number | null; note?: string };
  dimensions: { pass: boolean; note?: string };
  brakes: { pass: boolean; note?: string };
  tirePressure: {
    pass: boolean;
    front: number | null;
    rear: number | null;
    note?: string;
  };
  serialNumber: { pass: boolean; observedFrameNumber?: string; note?: string };
}

export interface InspectionRuleLimit {
  min: number;
  max: number;
  label: string;
}

export interface InspectionRules {
  weight: Record<Discipline, InspectionRuleLimit>;
  dimensions: {
    wheelBase: Record<Discipline, InspectionRuleLimit>;
    headTubeAngle: Record<Discipline, InspectionRuleLimit>;
    seatTubeAngle: Record<Discipline, InspectionRuleLimit>;
  };
  tirePressure: Record<
    Discipline,
    { front: InspectionRuleLimit; rear: InspectionRuleLimit }
  >;
  serialNumber: { mustMatch: boolean };
}

export interface InspectionValidationResult {
  item: keyof InspectionItems;
  pass: boolean;
  reason?: string;
}

export interface Inspection {
  id: number;
  bikeId: number;
  athleteId: number;
  status: InspectionStatus;
  items: InspectionItems;
  rectifyCount: number;
  inspectedAt: string;
  passedAt?: string;
  athlete?: Athlete;
  bike?: Bike;
}

export interface AdjustmentHistory {
  id: number;
  bikeId: number;
  athleteId: number;
  field: string;
  oldValue: string;
  newValue: string;
  adjustedBy: string;
  adjustedAt: string;
  note?: string;
  athlete?: Athlete;
  bike?: Bike;
}

export interface StatsPassRate {
  passRate: number;
  totalInspected: number;
  passedCount: number;
  rectifyCount: number;
  averageRectifyTimes: number;
}

export interface RectifyCountItem {
  athleteId: number;
  athleteName: string;
  bikeId: number;
  frameNumber: string;
  rectifyCount: number;
}

export interface LoginRequest {
  username: string;
  password: string;
}

export interface LoginResponse {
  user: User;
  token: string;
}

export type FieldLabelMap = Record<string, string>;

export type EquipmentRequestType = "borrow" | "replace";
export type EquipmentRequestReason =
  | "project_change"
  | "injury"
  | "inspection_fail"
  | "other";
export type EquipmentRequestStatus = "pending" | "approved" | "rejected";

export interface EquipmentRequest {
  id: number;
  athleteId: number;
  oldBikeId: number | null;
  newBikeId: number;
  requestType: EquipmentRequestType;
  reasonType: EquipmentRequestReason;
  reason: string;
  status: EquipmentRequestStatus;
  createdBy: number;
  createdAt: string;
  reviewedBy?: number;
  reviewedAt?: string;
  rejectReason?: string;
  athlete?: Athlete;
  oldBike?: Bike;
  newBike?: Bike;
  creator?: User;
  reviewer?: User;
  inspection?: Inspection;
  adjustments?: AdjustmentHistory[];
}

export interface AthleteBikeChangeCount {
  athleteId: number;
  athleteName: string;
  changeCount: number;
  discipline: Discipline;
}
