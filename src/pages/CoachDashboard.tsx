import { useEffect, useState } from "react";
import {
  Users,
  Bike as BikeIcon,
  CheckCircle,
  AlertTriangle,
  TrendingUp,
  Shield,
  RefreshCw,
} from "lucide-react";
import { StatCard } from "@/components/StatCard";
import { StatusBadge } from "@/components/StatusBadge";
import { athleteApi, bikeApi, inspectionApi, statsApi } from "@/lib/api";
import type {
  Athlete,
  Bike,
  Inspection,
  StatsPassRate,
} from "../../shared/types";
import { getMatchedBikes, DISCIPLINE_LABELS } from "../../shared/rules";

export function CoachDashboard() {
  const [stats, setStats] = useState<StatsPassRate | null>(null);
  const [athletes, setAthletes] = useState<Athlete[]>([]);
  const [bikes, setBikes] = useState<Bike[]>([]);
  const [inspections, setInspections] = useState<Inspection[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadData = async () => {
      try {
        const [statsData, athletesData, bikesData, inspectionsData] =
          await Promise.all([
            statsApi.getPassRate(),
            athleteApi.getAll(),
            bikeApi.getAll(),
            inspectionApi.getAll(),
          ]);
        setStats(statsData);
        setAthletes(athletesData);
        setBikes(bikesData);
        setInspections(inspectionsData);
      } finally {
        setLoading(false);
      }
    };
    loadData();
  }, []);

  const matchedBikes = getMatchedBikes(bikes);
  const pendingInspections = inspections.filter((i) => i.status === "pending");
  const rectifyInspections = inspections.filter((i) => i.status === "rectify");

  if (loading) {
    return (
      <div className="flex h-full items-center justify-center">
        <div className="text-slate-400">加载中...</div>
      </div>
    );
  }

  return (
    <div className="p-8">
      <div className="mb-8">
        <h1 className="font-display text-2xl font-bold text-slate-100 mb-2">
          教练仪表盘
        </h1>
        <p className="text-slate-400 text-sm">
          实时查看团队器材状态与运动员匹配情况
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8 animate-stagger">
        <StatCard
          title="运动员总数"
          value={athletes.length}
          icon={Users}
          delay={0.05}
        />
        <StatCard
          title="已匹配车辆"
          value={matchedBikes.length}
          icon={BikeIcon}
          delay={0.1}
        />
        <StatCard
          title="器材通过率"
          value={`${stats?.passRate || 0}%`}
          icon={CheckCircle}
          trend={2.5}
          trendLabel="较上周"
          delay={0.15}
        />
        <StatCard
          title="待处理项"
          value={pendingInspections.length + rectifyInspections.length}
          icon={AlertTriangle}
          delay={0.2}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="metal-card">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display text-lg font-semibold text-slate-100">
              人车匹配情况
            </h2>
            <span className="text-xs text-slate-500">
              {matchedBikes.length}/{bikes.length} 已分配
            </span>
          </div>
          <div className="space-y-3">
            {bikes.slice(0, 5).map((bike, idx) => (
              <div
                key={bike.id}
                className="flex items-center justify-between p-3 rounded-lg bg-slate-800/30 hover:bg-slate-800/50 transition-colors"
                style={{ animationDelay: `${0.25 + idx * 0.05}s` }}
              >
                <div className="flex items-center gap-3">
                  <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-slate-700/50">
                    <BikeIcon className="h-4 w-4 text-slate-400" />
                  </div>
                  <div>
                    <p className="font-mono text-sm text-slate-200">
                      {bike.frameNumber}
                    </p>
                    <p className="text-xs text-slate-500">
                      {bike.type === "track" ? "场地车" : "公路车"} ·{" "}
                      {bike.weight.toFixed(3)}kg
                    </p>
                  </div>
                </div>
                <div className="text-right">
                  {bike.athlete ? (
                    <>
                      <p className="text-sm text-slate-200">
                        {bike.athlete.name}
                      </p>
                      <p className="text-xs text-race-green">已匹配</p>
                    </>
                  ) : (
                    <p className="text-sm text-slate-500">待分配</p>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="metal-card">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display text-lg font-semibold text-slate-100">
              最新检录状态
            </h2>
            <div className="flex items-center gap-2">
              <Shield className="h-3.5 w-3.5 text-race-blue" />
              <span className="text-xs text-slate-500">系统校验</span>
              <span className="text-xs text-slate-600 mx-1">·</span>
              <span className="text-xs text-slate-500">
                共 {inspections.length} 条
              </span>
            </div>
          </div>
          <div className="space-y-3">
            {inspections.slice(0, 5).map((inspection, idx) => (
              <div
                key={inspection.id}
                className="flex items-center justify-between p-3 rounded-lg bg-slate-800/30 hover:bg-slate-800/50 transition-colors"
                style={{ animationDelay: `${0.25 + idx * 0.05}s` }}
              >
                <div className="flex items-center gap-3">
                  <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-slate-700/50">
                    <TrendingUp className="h-4 w-4 text-slate-400" />
                  </div>
                  <div>
                    <p className="text-sm text-slate-200">
                      {inspection.athlete?.name}
                    </p>
                    <p className="text-xs text-slate-500">
                      {inspection.bike?.frameNumber}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  {inspection.rectifyCount > 0 && (
                    <span className="flex items-center gap-1 text-xs text-race-orange">
                      <RefreshCw className="h-3 w-3" />
                      {inspection.rectifyCount}次
                    </span>
                  )}
                  {inspection.status === "passed" && (
                    <Shield className="h-3.5 w-3.5 text-race-green" />
                  )}
                  <StatusBadge status={inspection.status} size="sm" />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="mt-6 metal-card">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-display text-lg font-semibold text-slate-100">
            功率区间分布
          </h2>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
          {athletes.map((athlete, idx) => (
            <div
              key={athlete.id}
              className="p-4 rounded-lg bg-slate-800/30 border border-slate-700/30"
              style={{ animationDelay: `${0.3 + idx * 0.05}s` }}
            >
              <p className="font-medium text-slate-200 mb-2">{athlete.name}</p>
              <div className="space-y-1">
                <div className="flex justify-between text-xs">
                  <span className="text-slate-500">项目</span>
                  <span className="text-slate-300">
                    {DISCIPLINE_LABELS[athlete.discipline]}
                  </span>
                </div>
                <div className="flex justify-between text-xs">
                  <span className="text-slate-500">功率区间</span>
                  <span className="font-mono text-race-green">
                    {athlete.powerRangeMin}-{athlete.powerRangeMax}W
                  </span>
                </div>
                <div className="h-1.5 bg-slate-700 rounded-full overflow-hidden mt-2">
                  <div
                    className="h-full bg-gradient-to-r from-race-green to-race-blue rounded-full"
                    style={{
                      width: `${((athlete.powerRangeMax - athlete.powerRangeMin) / 1200) * 100}%`,
                      marginLeft: `${(athlete.powerRangeMin / 1600) * 100}%`,
                    }}
                  />
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
