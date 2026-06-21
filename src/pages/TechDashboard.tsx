import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ClipboardCheck,
  CheckCircle,
  AlertTriangle,
  Clock,
  Plus,
  RefreshCw,
  Shield,
} from "lucide-react";
import { StatusBadge } from "@/components/StatusBadge";
import { inspectionApi, athleteApi, bikeApi } from "@/lib/api";
import type { Inspection } from "../../shared/types";

export function TechDashboard() {
  const navigate = useNavigate();
  const [inspections, setInspections] = useState<Inspection[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [selectedBike, setSelectedBike] = useState<number | "">("");
  const [selectedAthlete, setSelectedAthlete] = useState<number | "">("");
  const [athletes, setAthletes] = useState<any[]>([]);
  const [bikes, setBikes] = useState<any[]>([]);

  const loadData = async () => {
    setLoading(true);
    try {
      const [inspectionsData, athletesData, bikesData] = await Promise.all([
        inspectionApi.getAll(),
        athleteApi.getAll(),
        bikeApi.getAll(),
      ]);
      setInspections(inspectionsData);
      setAthletes(athletesData);
      setBikes(bikesData.filter((b: any) => b.athleteId));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const pending = inspections.filter((i) => i.status === "pending");
  const passed = inspections.filter((i) => i.status === "passed");
  const rectify = inspections.filter((i) => i.status === "rectify");

  const handleCreateInspection = async () => {
    if (!selectedBike || !selectedAthlete) return;
    try {
      await inspectionApi.create({
        bikeId: selectedBike,
        athleteId: selectedAthlete,
      });
      setShowCreateModal(false);
      setSelectedBike("");
      setSelectedAthlete("");
      loadData();
    } catch (err) {
      alert("创建失败");
    }
  };

  const InspectionColumn = ({
    title,
    items,
    icon: Icon,
    colorClass,
    emptyText,
  }: {
    title: string;
    items: Inspection[];
    icon: any;
    colorClass: string;
    emptyText: string;
  }) => (
    <div className="metal-card flex flex-col h-full">
      <div
        className={`flex items-center gap-2 mb-4 pb-3 border-b border-slate-700/50`}
      >
        <div
          className={`flex h-8 w-8 items-center justify-center rounded-lg ${colorClass}`}
        >
          <Icon className="h-4 w-4" />
        </div>
        <h3 className="font-display font-semibold text-slate-100">{title}</h3>
        <span className="ml-auto text-sm text-slate-500">{items.length}</span>
      </div>

      <div className="flex-1 space-y-3 overflow-y-auto max-h-[400px]">
        {items.length > 0 ? (
          items.map((inspection, idx) => (
            <div
              key={inspection.id}
              className="p-3 rounded-lg bg-slate-800/30 hover:bg-slate-800/50 cursor-pointer transition-colors"
              onClick={() => navigate(`/tech/inspection/${inspection.id}`)}
              style={{ animationDelay: `${0.05 * idx}s` }}
            >
              <div className="flex items-center justify-between mb-2">
                <div>
                  <p className="text-sm font-medium text-slate-200">
                    {inspection.athlete?.name}
                  </p>
                  <p className="text-xs font-mono text-slate-500">
                    {inspection.bike?.frameNumber}
                  </p>
                </div>
                <StatusBadge status={inspection.status} size="sm" />
              </div>
              <div className="flex items-center gap-3">
                {inspection.rectifyCount > 0 && (
                  <div className="flex items-center gap-1 text-xs text-race-orange">
                    <RefreshCw className="h-3 w-3" />
                    整改 {inspection.rectifyCount} 次
                  </div>
                )}
                {inspection.status === "passed" && (
                  <div className="flex items-center gap-1 text-xs text-race-green">
                    <Shield className="h-3 w-3" />
                    系统校验通过
                  </div>
                )}
              </div>
              {inspection.status === "rectify" && (
                <div className="mt-2 flex flex-wrap gap-1">
                  {!inspection.items.weight.pass && (
                    <span className="text-xs px-1.5 py-0.5 rounded bg-race-red/10 text-race-red">
                      重量
                    </span>
                  )}
                  {!inspection.items.dimensions.pass && (
                    <span className="text-xs px-1.5 py-0.5 rounded bg-race-red/10 text-race-red">
                      尺寸
                    </span>
                  )}
                  {!inspection.items.brakes.pass && (
                    <span className="text-xs px-1.5 py-0.5 rounded bg-race-red/10 text-race-red">
                      刹车
                    </span>
                  )}
                  {!inspection.items.tirePressure.pass && (
                    <span className="text-xs px-1.5 py-0.5 rounded bg-race-red/10 text-race-red">
                      胎压
                    </span>
                  )}
                  {!inspection.items.serialNumber.pass && (
                    <span className="text-xs px-1.5 py-0.5 rounded bg-race-red/10 text-race-red">
                      编号
                    </span>
                  )}
                </div>
              )}
            </div>
          ))
        ) : (
          <div className="text-center py-8 text-slate-500 text-sm">
            {emptyText}
          </div>
        )}
      </div>
    </div>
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
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-100 mb-2">
            检录工作台
          </h1>
          <p className="text-slate-400 text-sm">
            赛前器材检录与整改管理 · 系统强制校验
          </p>
        </div>
        <button
          onClick={() => setShowCreateModal(true)}
          className="btn-primary flex items-center gap-2"
        >
          <Plus className="h-4 w-4" />
          新建检录
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <InspectionColumn
          title="待检"
          items={pending}
          icon={Clock}
          colorClass="bg-race-orange/10 text-race-orange"
          emptyText="暂无待检车辆"
        />
        <InspectionColumn
          title="已通过"
          items={passed}
          icon={CheckCircle}
          colorClass="bg-race-green/10 text-race-green"
          emptyText="暂无通过记录"
        />
        <InspectionColumn
          title="需整改"
          items={rectify}
          icon={AlertTriangle}
          colorClass="bg-race-red/10 text-race-red"
          emptyText="暂无待整改项"
        />
      </div>

      {showCreateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-black/60 backdrop-blur-sm"
            onClick={() => setShowCreateModal(false)}
          />
          <div className="relative z-10 w-full max-w-md rounded-lg metal-card">
            <div className="flex items-center justify-between border-b border-slate-700/50 px-5 py-4">
              <h3 className="font-display text-lg font-semibold text-slate-100">
                新建检录
              </h3>
              <button
                onClick={() => setShowCreateModal(false)}
                className="text-slate-400 hover:text-slate-200"
              >
                ✕
              </button>
            </div>
            <div className="p-5 space-y-4">
              <div>
                <label className="label-text block mb-1.5">选择车辆</label>
                <select
                  value={selectedBike}
                  onChange={(e) => setSelectedBike(Number(e.target.value))}
                  className="input-field"
                >
                  <option value="">请选择车辆</option>
                  {bikes.map((bike) => (
                    <option key={bike.id} value={bike.id}>
                      {bike.frameNumber} (
                      {bike.type === "track" ? "场地车" : "公路车"})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="label-text block mb-1.5">选择运动员</label>
                <select
                  value={selectedAthlete}
                  onChange={(e) => setSelectedAthlete(Number(e.target.value))}
                  className="input-field"
                >
                  <option value="">请选择运动员</option>
                  {athletes.map((athlete) => (
                    <option key={athlete.id} value={athlete.id}>
                      {athlete.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex gap-3 pt-2">
                <button
                  onClick={() => setShowCreateModal(false)}
                  className="btn-secondary flex-1"
                >
                  取消
                </button>
                <button
                  onClick={handleCreateInspection}
                  className="btn-primary flex-1"
                  disabled={!selectedBike || !selectedAthlete}
                >
                  创建
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
