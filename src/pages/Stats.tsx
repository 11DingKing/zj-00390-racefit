import { useEffect, useState } from "react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend,
} from "recharts";
import {
  TrendingUp,
  CheckCircle,
  AlertTriangle,
  XCircle,
  History,
  User,
  Bike,
  RefreshCw,
} from "lucide-react";
import { StatCard } from "@/components/StatCard";
import { athleteApi, statsApi } from "@/lib/api";
import type {
  StatsPassRate,
  RectifyCountItem,
  AdjustmentHistory,
  Athlete,
  AthleteBikeChangeCount,
} from "../../shared/types";

const FIELD_LABELS: Record<string, string> = {
  weight: "重量",
  geometry: "几何参数",
  wheelset: "轮组",
  handlebarPosition: "把位",
  seatHeight: "座高",
  tirePressure: "胎压",
  brakes: "刹车",
  serialNumber: "编号一致性",
};

export function Stats() {
  const [passRate, setPassRate] = useState<StatsPassRate | null>(null);
  const [rectifyCount, setRectifyCount] = useState<RectifyCountItem[]>([]);
  const [adjustHistory, setAdjustHistory] = useState<AdjustmentHistory[]>([]);
  const [athletes, setAthletes] = useState<Athlete[]>([]);
  const [bikeChangeCount, setBikeChangeCount] = useState<
    AthleteBikeChangeCount[]
  >([]);
  const [selectedAthlete, setSelectedAthlete] = useState<number | "all">("all");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadData = async () => {
      try {
        const [
          passRateData,
          rectifyCountData,
          adjustHistoryData,
          athletesData,
          bikeChangeCountData,
        ] = await Promise.all([
          statsApi.getPassRate(),
          statsApi.getRectifyCount(),
          statsApi.getAdjustHistory(),
          athleteApi.getAll(),
          statsApi.getBikeChangeCount(),
        ]);
        setPassRate(passRateData);
        setRectifyCount(rectifyCountData);
        setAdjustHistory(adjustHistoryData);
        setAthletes(athletesData);
        setBikeChangeCount(bikeChangeCountData);
      } finally {
        setLoading(false);
      }
    };
    loadData();
  }, []);

  useEffect(() => {
    const loadFilteredHistory = async () => {
      if (selectedAthlete === "all") {
        const data = await statsApi.getAdjustHistory();
        setAdjustHistory(data);
      } else {
        const data = await statsApi.getAdjustHistory(selectedAthlete);
        setAdjustHistory(data);
      }
    };
    loadFilteredHistory();
  }, [selectedAthlete]);

  const pieData = passRate
    ? [
        { name: "已通过", value: passRate.passedCount, color: "#10b981" },
        { name: "待整改", value: passRate.rectifyCount, color: "#dc2626" },
        {
          name: "待检查",
          value:
            passRate.totalInspected -
            passRate.passedCount -
            passRate.rectifyCount,
          color: "#f59e0b",
        },
      ]
    : [];

  const barData = rectifyCount.map((item) => ({
    name: item.athleteName,
    rectifyCount: item.rectifyCount,
    frameNumber: item.frameNumber,
  }));

  const bikeChangeBarData = bikeChangeCount.map((item) => ({
    name: item.athleteName,
    changeCount: item.changeCount,
    discipline: item.discipline === "track" ? "场地赛" : "公路赛",
  }));

  const totalBikeChanges = bikeChangeCount.reduce(
    (sum, item) => sum + item.changeCount,
    0,
  );

  if (loading) {
    return (
      <div className="flex h-full items-center justify-center">
        <div className="text-slate-400">加载中...</div>
      </div>
    );
  }

  return (
    <div className="p-8">
      <div className="mb-8 flex items-center justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-100 mb-2">
            统计分析
          </h1>
          <p className="text-slate-400 text-sm">
            器材通过率、整改追踪与调整历史数据分析
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8 animate-stagger">
        <StatCard
          title="总检录次数"
          value={passRate?.totalInspected || 0}
          icon={CheckCircle}
          delay={0.05}
        />
        <StatCard
          title="器材通过率"
          value={`${passRate?.passRate || 0}%`}
          icon={TrendingUp}
          delay={0.1}
        />
        <StatCard
          title="整改次数总计"
          value={passRate?.rectifyCount || 0}
          icon={XCircle}
          delay={0.15}
        />
        <StatCard
          title="平均整改次数"
          value={passRate?.averageRectifyTimes || 0}
          icon={RefreshCw}
          delay={0.2}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
        <div className="metal-card">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display text-lg font-semibold text-slate-100">
              检录状态分布
            </h2>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer
              width="100%"
              height="100%"
              minWidth={300}
              minHeight={256}
            >
              <PieChart>
                <Pie
                  data={pieData}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={90}
                  paddingAngle={2}
                  dataKey="value"
                  label={({ name, percent }) =>
                    `${name} ${(percent * 100).toFixed(1)}%`
                  }
                  labelLine={false}
                >
                  {pieData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#0f172a",
                    border: "1px solid rgba(148, 163, 184, 0.2)",
                    borderRadius: "8px",
                    color: "#e2e8f0",
                  }}
                />
                <Legend
                  formatter={(value) => (
                    <span className="text-slate-400 text-sm">{value}</span>
                  )}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="metal-card">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display text-lg font-semibold text-slate-100">
              整改次数排行
            </h2>
            <span className="text-xs text-slate-500">
              Top {rectifyCount.length}
            </span>
          </div>
          {barData.length > 0 ? (
            <div className="h-64 w-full">
              <ResponsiveContainer
                width="100%"
                height="100%"
                minWidth={300}
                minHeight={256}
              >
                <BarChart
                  data={barData}
                  margin={{ top: 10, right: 30, left: 0, bottom: 10 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                  <XAxis
                    dataKey="name"
                    stroke="#94a3b8"
                    fontSize={12}
                    tickLine={false}
                    axisLine={false}
                  />
                  <YAxis
                    stroke="#94a3b8"
                    fontSize={12}
                    tickLine={false}
                    axisLine={false}
                    allowDecimals={false}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "#0f172a",
                      border: "1px solid rgba(148, 163, 184, 0.2)",
                      borderRadius: "8px",
                      color: "#e2e8f0",
                    }}
                    formatter={(value: number) => [`${value} 次`, `整改次数`]}
                    labelFormatter={(label, payload: any) =>
                      `${label} - ${payload[0]?.payload?.frameNumber || ""}`
                    }
                  />
                  <Bar
                    dataKey="rectifyCount"
                    fill="#dc2626"
                    radius={[4, 4, 0, 0]}
                    name="整改次数"
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="h-64 flex items-center justify-center text-slate-500">
              暂无整改数据
            </div>
          )}
        </div>
      </div>

      <div className="metal-card mb-8">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-3">
            <RefreshCw className="h-5 w-5 text-race-orange" />
            <h2 className="font-display text-lg font-semibold text-slate-100">
              赛前换车次数统计
            </h2>
          </div>
          <span className="text-xs text-slate-500">
            总计 {totalBikeChanges} 次换车
          </span>
        </div>
        {bikeChangeBarData.length > 0 ? (
          <div className="h-64 w-full">
            <ResponsiveContainer
              width="100%"
              height="100%"
              minWidth={300}
              minHeight={256}
            >
              <BarChart
                data={bikeChangeBarData}
                margin={{ top: 10, right: 30, left: 0, bottom: 10 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                <XAxis
                  dataKey="name"
                  stroke="#94a3b8"
                  fontSize={12}
                  tickLine={false}
                  axisLine={false}
                />
                <YAxis
                  stroke="#94a3b8"
                  fontSize={12}
                  tickLine={false}
                  axisLine={false}
                  allowDecimals={false}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#0f172a",
                    border: "1px solid rgba(148, 163, 184, 0.2)",
                    borderRadius: "8px",
                    color: "#e2e8f0",
                  }}
                  formatter={(value: number) => [`${value} 次`, `换车次数`]}
                  labelFormatter={(label, payload: any) =>
                    `${label} - ${payload[0]?.payload?.discipline || ""}`
                  }
                />
                <Bar
                  dataKey="changeCount"
                  fill="#f59e0b"
                  radius={[4, 4, 0, 0]}
                  name="换车次数"
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        ) : (
          <div className="h-64 flex items-center justify-center text-slate-500">
            暂无换车数据
          </div>
        )}
      </div>

      <div className="metal-card">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <History className="h-5 w-5 text-race-green" />
            <h2 className="font-display text-lg font-semibold text-slate-100">
              调整历史追踪
            </h2>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-xs text-slate-500">筛选运动员</span>
            <select
              value={selectedAthlete}
              onChange={(e) =>
                setSelectedAthlete(
                  e.target.value === "all" ? "all" : Number(e.target.value),
                )
              }
              className="input-field w-40"
            >
              <option value="all">全部运动员</option>
              {athletes.map((athlete) => (
                <option key={athlete.id} value={athlete.id}>
                  {athlete.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        {adjustHistory.length > 0 ? (
          <div className="space-y-3 max-h-96 overflow-y-auto pr-2">
            {adjustHistory.map((history, idx) => (
              <div
                key={history.id}
                className="flex items-start gap-4 p-4 rounded-lg bg-slate-800/30 border border-slate-700/30 hover:bg-slate-800/50 transition-colors"
                style={{ animationDelay: `${0.25 + idx * 0.03}s` }}
              >
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-race-green/10 shrink-0">
                  <RefreshCw className="h-4 w-4 text-race-green" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-3 mb-1">
                    <div className="flex items-center gap-2">
                      <User className="h-3.5 w-3.5 text-slate-500" />
                      <span className="text-sm font-medium text-slate-200">
                        {history.athlete?.name || history.athleteId}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Bike className="h-3.5 w-3.5 text-slate-500" />
                      <span className="text-xs font-mono text-slate-400">
                        {history.bike?.frameNumber || history.bikeId}
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 mb-2">
                    <span className="text-xs px-2 py-0.5 rounded bg-slate-700/50 text-slate-300">
                      {FIELD_LABELS[history.field] || history.field}
                    </span>
                    <span className="text-xs text-slate-500">
                      {history.oldValue} →{" "}
                      <span className="text-race-green">
                        {history.newValue}
                      </span>
                    </span>
                  </div>
                  {history.note && (
                    <p className="text-xs text-slate-500 mb-1">
                      备注：{history.note}
                    </p>
                  )}
                  <p className="text-xs text-slate-600">
                    调整人：{history.adjustedBy} ·{" "}
                    {new Date(history.adjustedAt).toLocaleString("zh-CN")}
                  </p>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="py-12 text-center text-slate-500">
            <AlertTriangle className="h-12 w-12 mx-auto mb-3 opacity-30" />
            <p>暂无调整历史记录</p>
          </div>
        )}
      </div>
    </div>
  );
}
