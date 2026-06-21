import type {
  Athlete,
  Bike,
  Discipline,
  InspectionItems,
  InspectionStatus,
  InspectionValidationResult,
  StatsPassRate,
  EquipmentRequestStatus,
  EquipmentRequestType,
  EquipmentRequestReason,
} from "./types";

export const WEIGHT_RULES: Record<
  Discipline,
  { min: number; max: number; label: string }
> = {
  track: { min: 5.0, max: 6.8, label: "场地车限重 ≤ 6.800 kg" },
  road: { min: 5.0, max: 7.5, label: "公路车限重 ≤ 7.500 kg" },
};

export const DIMENSION_RULES = {
  wheelBase: {
    track: { min: 950, max: 1000, label: "场地车轴距 950~1000mm" },
    road: { min: 960, max: 1010, label: "公路车轴距 960~1010mm" },
  },
  headTubeAngle: {
    track: { min: 71.0, max: 76.0, label: "场地车头管角 71°~76°" },
    road: { min: 70.0, max: 75.0, label: "公路车头管角 70°~75°" },
  },
  seatTubeAngle: {
    track: { min: 72.0, max: 78.0, label: "场地车座管角 72°~78°" },
    road: { min: 70.0, max: 76.0, label: "公路车座管角 70°~76°" },
  },
};

export const TIRE_PRESSURE_RULES: Record<
  Discipline,
  {
    front: { min: number; max: number; label: string };
    rear: { min: number; max: number; label: string };
  }
> = {
  track: {
    front: { min: 8.0, max: 12.0, label: "场地车前轮 8.0~12.0 bar" },
    rear: { min: 8.0, max: 12.0, label: "场地车后轮 8.0~12.0 bar" },
  },
  road: {
    front: { min: 6.0, max: 10.0, label: "公路车前轮 6.0~10.0 bar" },
    rear: { min: 6.0, max: 10.0, label: "公路车后轮 6.0~10.0 bar" },
  },
};

export const SERIAL_NUMBER_RULES = { mustMatch: true };

export const INSPECTION_RULES = {
  weight: WEIGHT_RULES,
  dimensions: DIMENSION_RULES,
  tirePressure: TIRE_PRESSURE_RULES,
  serialNumber: SERIAL_NUMBER_RULES,
};

export const FIELD_LABELS: Record<string, string> = {
  weight: "重量",
  geometry: "几何参数",
  geometry_stack: "几何 Stack",
  geometry_reach: "几何 Reach",
  wheelset: "轮组",
  handlebarPosition: "把位",
  handlebar_position: "把位",
  seatHeight: "座高",
  seat_height: "座高",
  tirePressure: "胎压",
  brakes: "刹车",
  serialNumber: "编号一致性",
  athlete: "运动员分配",
  bike: "车辆替换",
  dimensions: "尺寸",
};

export const INSPECTION_ITEM_LABELS: Record<keyof InspectionItems, string> = {
  weight: "重量",
  dimensions: "尺寸",
  brakes: "刹车",
  tirePressure: "胎压",
  serialNumber: "编号",
};

export const STATUS_LABELS: Record<InspectionStatus, string> = {
  pending: "待检",
  passed: "已通过",
  rectify: "需整改",
};

export const STATUS_BADGE_CONFIG: Record<
  InspectionStatus,
  { label: string; dotClass: string; textClass: string; bgClass: string }
> = {
  pending: {
    label: "待检",
    dotClass: "status-dot-pending",
    textClass: "text-race-orange",
    bgClass: "bg-race-orange/10 border-race-orange/30",
  },
  passed: {
    label: "已通过",
    dotClass: "status-dot-passed",
    textClass: "text-race-green",
    bgClass: "bg-race-green/10 border-race-green/30",
  },
  rectify: {
    label: "需整改",
    dotClass: "status-dot-rectify",
    textClass: "text-race-red",
    bgClass: "bg-race-red/10 border-race-red/30",
  },
};

export const DISCIPLINE_LABELS: Record<Discipline, string> = {
  track: "场地赛",
  road: "公路赛",
};

export const BIKE_TYPE_LABELS: Record<Discipline, string> = {
  track: "场地车",
  road: "公路车",
};

export function getWeightRuleLabel(discipline: Discipline): string {
  return WEIGHT_RULES[discipline].label;
}

export function getDimensionRuleLabels(discipline: Discipline): string[] {
  return [
    DIMENSION_RULES.wheelBase[discipline].label,
    DIMENSION_RULES.headTubeAngle[discipline].label,
    DIMENSION_RULES.seatTubeAngle[discipline].label,
  ];
}

export function getTirePressureRuleLabels(discipline: Discipline): {
  front: string;
  rear: string;
} {
  return {
    front: TIRE_PRESSURE_RULES[discipline].front.label,
    rear: TIRE_PRESSURE_RULES[discipline].rear.label,
  };
}

export function getFieldLabel(field: string): string {
  return FIELD_LABELS[field] || field;
}

export function validateWeight(
  measuredValue: number | null,
  discipline: Discipline,
): { pass: boolean; reason?: string } {
  if (measuredValue === null || measuredValue === undefined) {
    return { pass: false, reason: "未填写实测重量" };
  }
  const rule = WEIGHT_RULES[discipline];
  if (measuredValue < rule.min) {
    return {
      pass: false,
      reason: `实测重量 ${measuredValue.toFixed(3)}kg 低于下限 ${rule.min}kg`,
    };
  }
  if (measuredValue > rule.max) {
    return {
      pass: false,
      reason: `实测重量 ${measuredValue.toFixed(3)}kg 超标，上限 ${rule.max}kg`,
    };
  }
  return { pass: true };
}

export function validateDimensions(
  bike: Bike,
): { pass: boolean; reason?: string } {
  const d = bike.type as Discipline;
  const reasons: string[] = [];

  const wbRule = DIMENSION_RULES.wheelBase[d];
  if (
    bike.geometry.wheelBase < wbRule.min ||
    bike.geometry.wheelBase > wbRule.max
  ) {
    reasons.push(
      `轴距 ${bike.geometry.wheelBase}mm 不在 ${wbRule.min}~${wbRule.max}mm 范围内`,
    );
  }

  const htaRule = DIMENSION_RULES.headTubeAngle[d];
  if (
    bike.geometry.headTubeAngle < htaRule.min ||
    bike.geometry.headTubeAngle > htaRule.max
  ) {
    reasons.push(
      `头管角 ${bike.geometry.headTubeAngle}° 不在 ${htaRule.min}°~${htaRule.max}° 范围内`,
    );
  }

  const staRule = DIMENSION_RULES.seatTubeAngle[d];
  if (
    bike.geometry.seatTubeAngle < staRule.min ||
    bike.geometry.seatTubeAngle > staRule.max
  ) {
    reasons.push(
      `座管角 ${bike.geometry.seatTubeAngle}° 不在 ${staRule.min}°~${staRule.max}° 范围内`,
    );
  }

  if (reasons.length > 0) {
    return { pass: false, reason: reasons.join("；") };
  }
  return { pass: true };
}

export function validateBrakes(items: InspectionItems): {
  pass: boolean;
  reason?: string;
} {
  if (!items.brakes.pass) {
    return { pass: false, reason: items.brakes.note || "刹车检查未通过" };
  }
  return { pass: true };
}

export function validateTirePressure(
  front: number | null,
  rear: number | null,
  discipline: Discipline,
): { pass: boolean; reason?: string } {
  const rule = TIRE_PRESSURE_RULES[discipline];
  const reasons: string[] = [];

  if (front === null || front === undefined) {
    return { pass: false, reason: "未填写前轮胎压" };
  }
  if (rear === null || rear === undefined) {
    return { pass: false, reason: "未填写后轮胎压" };
  }

  if (front < rule.front.min || front > rule.front.max) {
    reasons.push(
      `前轮 ${front}bar 不在 ${rule.front.min}~${rule.front.max}bar`,
    );
  }
  if (rear < rule.rear.min || rear > rule.rear.max) {
    reasons.push(`后轮 ${rear}bar 不在 ${rule.rear.min}~${rule.rear.max}bar`);
  }

  if (reasons.length > 0) {
    return { pass: false, reason: reasons.join("；") };
  }
  return { pass: true };
}

export function validateSerialNumber(
  observedFrameNumber: string | undefined,
  registeredFrameNumber: string,
): { pass: boolean; reason?: string } {
  if (!observedFrameNumber) {
    return { pass: false, reason: "未填写实测编号" };
  }
  if (observedFrameNumber.trim() !== registeredFrameNumber.trim()) {
    return {
      pass: false,
      reason: `实测编号 "${observedFrameNumber}" 与登记编号 "${registeredFrameNumber}" 不一致`,
    };
  }
  return { pass: true };
}

export function validateInspection(
  items: InspectionItems,
  bike: Bike,
): InspectionValidationResult[] {
  const discipline = bike.type as Discipline;
  return [
    {
      item: "weight",
      ...validateWeight(items.weight.value, discipline),
    },
    {
      item: "dimensions",
      ...validateDimensions(bike),
    },
    {
      item: "brakes",
      ...validateBrakes(items),
    },
    {
      item: "tirePressure",
      ...validateTirePressure(
        items.tirePressure.front,
        items.tirePressure.rear,
        discipline,
      ),
    },
    {
      item: "serialNumber",
      ...validateSerialNumber(
        items.serialNumber.observedFrameNumber,
        bike.frameNumber,
      ),
    },
  ];
}

export function isAllInspectionItemsPassed(items: InspectionItems): boolean {
  return (
    items.weight.pass &&
    items.dimensions.pass &&
    items.brakes.pass &&
    items.tirePressure.pass &&
    items.serialNumber.pass
  );
}

export function determineInspectionStatus(
  items: InspectionItems,
): InspectionStatus {
  return isAllInspectionItemsPassed(items) ? "passed" : "rectify";
}

export function applyValidationResults(
  items: InspectionItems,
  validationResults: InspectionValidationResult[],
): InspectionItems {
  const forcedItems: InspectionItems = {
    weight: {
      ...items.weight,
      pass: validationResults.find((v) => v.item === "weight")!.pass,
    },
    dimensions: {
      ...items.dimensions,
      pass: validationResults.find((v) => v.item === "dimensions")!.pass,
    },
    brakes: {
      ...items.brakes,
      pass: validationResults.find((v) => v.item === "brakes")!.pass,
    },
    tirePressure: {
      ...items.tirePressure,
      pass: validationResults.find((v) => v.item === "tirePressure")!.pass,
    },
    serialNumber: {
      ...items.serialNumber,
      pass: validationResults.find((v) => v.item === "serialNumber")!.pass,
    },
  };

  for (const vr of validationResults) {
    if (!vr.pass) {
      const key = vr.item as keyof InspectionItems;
      if (!forcedItems[key].note) {
        forcedItems[key].note = vr.reason;
      }
    }
  }

  return forcedItems;
}

export function canCreateInspection(
  existingActiveInspections: Array<{
    bikeId: number;
    athleteId: number;
    status: InspectionStatus;
  }>,
  bikeId: number,
  athleteId: number,
): { allowed: boolean; reason?: string } {
  const hasActive = existingActiveInspections.some(
    (i) =>
      i.bikeId === bikeId &&
      i.athleteId === athleteId &&
      (i.status === "pending" || i.status === "rectify"),
  );
  if (hasActive) {
    return { allowed: false, reason: "该车辆已有未完成的检录记录" };
  }
  return { allowed: true };
}

export function canRectify(
  inspection: { status: InspectionStatus },
): { allowed: boolean; reason?: string } {
  if (inspection.status !== "rectify") {
    return { allowed: false, reason: "只有需整改状态的检录才能提交整改" };
  }
  return { allowed: true };
}

export function createRectifiedInspectionState(
  currentRectifyCount: number,
): {
  status: InspectionStatus;
  rectifyCount: number;
  resetItems: boolean;
} {
  return {
    status: "pending",
    rectifyCount: currentRectifyCount + 1,
    resetItems: true,
  };
}

export function isBikeAssigned(bike: Bike): boolean {
  return bike.athleteId !== null;
}

export function isBikeAvailable(bike: Bike): boolean {
  return !isBikeAssigned(bike);
}

export function canAssignBike(
  bike: Bike,
  targetAthleteId: number | null,
): { allowed: boolean; reason?: string } {
  if (targetAthleteId === null) {
    return { allowed: true };
  }
  if (bike.athleteId && bike.athleteId !== targetAthleteId) {
    return { allowed: false, reason: "目标车辆已被其他运动员占用" };
  }
  return { allowed: true };
}

export function getMatchedBikes(bikes: Bike[]): Bike[] {
  return bikes.filter((b) => b.athleteId !== null);
}

export function getUnmatchedBikes(bikes: Bike[]): Bike[] {
  return bikes.filter((b) => b.athleteId === null);
}

export function getAthleteBike(athlete: Athlete, bikes: Bike[]): Bike | undefined {
  return bikes.find((b) => b.athleteId === athlete.id);
}

export function calculatePassRate(
  totalInspected: number,
  passedCount: number,
): number {
  if (totalInspected <= 0) return 0;
  return Math.round((passedCount / totalInspected) * 1000) / 10;
}

export function calculateAverageRectifyTimes(
  avgRaw: number | null | undefined,
): number {
  return Math.round((avgRaw || 0) * 10) / 10;
}

export function buildStatsPassRate(data: {
  totalInspected: number;
  passedCount: number;
  rectifyCount: number;
  avgRectifyTimes: number | null;
}): StatsPassRate {
  return {
    passRate: calculatePassRate(data.totalInspected, data.passedCount),
    totalInspected: data.totalInspected,
    passedCount: data.passedCount,
    rectifyCount: data.rectifyCount,
    averageRectifyTimes: calculateAverageRectifyTimes(data.avgRectifyTimes),
  };
}

export function getFailedItems(items: InspectionItems): Array<{
  field: string;
  note: string;
}> {
  const failItems: Array<{ field: string; note: string }> = [];
  if (!items.weight.pass && items.weight.note) {
    failItems.push({ field: "weight", note: items.weight.note });
  }
  if (!items.dimensions.pass && items.dimensions.note) {
    failItems.push({ field: "dimensions", note: items.dimensions.note });
  }
  if (!items.brakes.pass && items.brakes.note) {
    failItems.push({ field: "brakes", note: items.brakes.note });
  }
  if (!items.tirePressure.pass && items.tirePressure.note) {
    failItems.push({ field: "tirePressure", note: items.tirePressure.note });
  }
  if (!items.serialNumber.pass && items.serialNumber.note) {
    failItems.push({ field: "serialNumber", note: items.serialNumber.note });
  }
  return failItems;
}

export const TRACKED_ADJUSTMENT_FIELDS: Record<string, string> = {
  weight: "weight",
  handlebarPosition: "handlebar_position",
  seatHeight: "seat_height",
  geometry_stack: "geometry_stack",
  geometry_reach: "geometry_reach",
  wheelset: "wheelset",
};

export function detectBikeChanges(
  oldBike: {
    weight: number;
    handlebar_position: number;
    seat_height: number;
    wheelset: string;
    geometry_stack: number;
    geometry_reach: number;
  },
  newBike: {
    weight: number;
    handlebarPosition: number;
    seatHeight: number;
    wheelset: string;
    geometry: { stack: number; reach: number };
  },
): Array<{ field: string; oldVal: string; newVal: string }> {
  const changes: Array<{ field: string; oldVal: string; newVal: string }> = [];
  if (oldBike.weight !== newBike.weight) {
    changes.push({
      field: "weight",
      oldVal: String(oldBike.weight),
      newVal: String(newBike.weight),
    });
  }
  if (oldBike.handlebar_position !== newBike.handlebarPosition) {
    changes.push({
      field: "handlebarPosition",
      oldVal: String(oldBike.handlebar_position),
      newVal: String(newBike.handlebarPosition),
    });
  }
  if (oldBike.seat_height !== newBike.seatHeight) {
    changes.push({
      field: "seatHeight",
      oldVal: String(oldBike.seat_height),
      newVal: String(newBike.seatHeight),
    });
  }
  if (oldBike.wheelset !== newBike.wheelset) {
    changes.push({
      field: "wheelset",
      oldVal: oldBike.wheelset,
      newVal: newBike.wheelset,
    });
  }
  return changes;
}

export function canApproveEquipmentRequest(
  status: string,
  newBikeAthleteId: number | null,
  requestAthleteId: number,
): { allowed: boolean; reason?: string } {
  if (status !== "pending") {
    return { allowed: false, reason: "该申请已处理，无法重复审批" };
  }
  if (newBikeAthleteId && newBikeAthleteId !== requestAthleteId) {
    return { allowed: false, reason: "目标车辆已被其他运动员占用" };
  }
  return { allowed: true };
}

export function canCreateEquipmentRequest(
  athletePendingRequests: number,
): { allowed: boolean; reason?: string } {
  if (athletePendingRequests > 0) {
    return { allowed: false, reason: "该运动员已有待审批的申请" };
  }
  return { allowed: true };
}

export const REASON_TYPE_LABELS: Record<EquipmentRequestReason, string> = {
  project_change: "临时更换项目",
  injury: "伤病调整骑姿",
  inspection_fail: "车辆检录失败",
  other: "其他原因",
};

export const REQUEST_TYPE_LABELS: Record<EquipmentRequestType, string> = {
  borrow: "借调",
  replace: "替换",
};

export const EQUIPMENT_REQUEST_STATUS_LABELS: Record<
  EquipmentRequestStatus,
  string
> = {
  pending: "待审批",
  approved: "已通过",
  rejected: "已驳回",
};

export const EQUIPMENT_REQUEST_STATUS_CONFIG: Record<
  EquipmentRequestStatus,
  { label: string; dotClass: string; textClass: string; bgClass: string }
> = {
  pending: {
    label: "待审批",
    dotClass: "status-dot-pending",
    textClass: "text-race-orange",
    bgClass: "bg-race-orange/10 border-race-orange/30",
  },
  approved: {
    label: "已通过",
    dotClass: "status-dot-passed",
    textClass: "text-race-green",
    bgClass: "bg-race-green/10 border-race-green/30",
  },
  rejected: {
    label: "已驳回",
    dotClass: "status-dot-rectify",
    textClass: "text-race-red",
    bgClass: "bg-race-red/10 border-race-red/30",
  },
};
