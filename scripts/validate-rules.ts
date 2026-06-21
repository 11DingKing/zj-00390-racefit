import {
  WEIGHT_RULES,
  DIMENSION_RULES,
  TIRE_PRESSURE_RULES,
  SERIAL_NUMBER_RULES,
  INSPECTION_RULES,
  INSPECTION_ITEM_LABELS,
} from "../shared/rules.js";
import type { Discipline } from "../shared/types.js";

const errors: string[] = [];

function addError(msg: string) {
  errors.push(`❌ ${msg}`);
}

function assertRuleLimit(
  rule: { min: number; max: number; label: string },
  context: string,
) {
  if (typeof rule.min !== "number" || isNaN(rule.min)) {
    addError(`${context} min 不是有效数字`);
  }
  if (typeof rule.max !== "number" || isNaN(rule.max)) {
    addError(`${context} max 不是有效数字`);
  }
  if (rule.min >= rule.max) {
    addError(`${context} min(${rule.min}) >= max(${rule.max})，范围无效`);
  }
  if (rule.min < 0) {
    addError(`${context} min(${rule.min}) 为负数，不合理`);
  }
  if (!rule.label || rule.label.trim() === "") {
    addError(`${context} label 为空`);
  }
}

const disciplines: Discipline[] = ["track", "road"];

console.log("[validate:rules] 开始校验检录标准...\n");

for (const d of disciplines) {
  if (!WEIGHT_RULES[d]) {
    addError(`WEIGHT_RULES 缺少 ${d} 配置`);
  } else {
    assertRuleLimit(WEIGHT_RULES[d], `WEIGHT_RULES[${d}]`);
  }
}
console.log("  ✓ 重量规则已检查");

for (const dimKey of ["wheelBase", "headTubeAngle", "seatTubeAngle"] as const) {
  if (!DIMENSION_RULES[dimKey]) {
    addError(`DIMENSION_RULES 缺少 ${dimKey} 配置`);
    continue;
  }
  for (const d of disciplines) {
    if (!DIMENSION_RULES[dimKey][d]) {
      addError(`DIMENSION_RULES.${dimKey} 缺少 ${d} 配置`);
    } else {
      assertRuleLimit(DIMENSION_RULES[dimKey][d], `DIMENSION_RULES.${dimKey}[${d}]`);
    }
  }
}
console.log("  ✓ 尺寸规则已检查");

for (const d of disciplines) {
  if (!TIRE_PRESSURE_RULES[d]) {
    addError(`TIRE_PRESSURE_RULES 缺少 ${d} 配置`);
    continue;
  }
  for (const wheel of ["front", "rear"] as const) {
    if (!TIRE_PRESSURE_RULES[d][wheel]) {
      addError(`TIRE_PRESSURE_RULES[${d}].${wheel} 缺失`);
    } else {
      assertRuleLimit(TIRE_PRESSURE_RULES[d][wheel], `TIRE_PRESSURE_RULES[${d}].${wheel}`);
    }
  }
}
console.log("  ✓ 胎压规则已检查");

if (typeof SERIAL_NUMBER_RULES.mustMatch !== "boolean") {
  addError(`SERIAL_NUMBER_RULES.mustMatch 不是布尔值`);
}
console.log("  ✓ 编号规则已检查");

if (!INSPECTION_RULES.weight) addError("INSPECTION_RULES 缺少 weight");
if (!INSPECTION_RULES.dimensions) addError("INSPECTION_RULES 缺少 dimensions");
if (!INSPECTION_RULES.tirePressure) addError("INSPECTION_RULES 缺少 tirePressure");
if (!INSPECTION_RULES.serialNumber) addError("INSPECTION_RULES 缺少 serialNumber");

const expectedItems: (keyof typeof INSPECTION_ITEM_LABELS)[] = [
  "weight",
  "dimensions",
  "brakes",
  "tirePressure",
  "serialNumber",
];
for (const item of expectedItems) {
  if (!INSPECTION_ITEM_LABELS[item]) {
    addError(`INSPECTION_ITEM_LABELS 缺少 ${item}`);
  }
}
console.log("  ✓ 检录项标签已检查");

console.log("");
errors.forEach((e) => console.log(e));

console.log("");
if (errors.length > 0) {
  console.log(`[validate:rules] ❌ 检录标准校验失败，发现 ${errors.length} 个错误`);
  process.exit(1);
} else {
  console.log("[validate:rules] ✅ 检录标准校验全部通过");
}
