import { useEffect, useState } from "react";
import {
  Plus,
  Edit2,
  Trash2,
  Bike as BikeIcon,
  User,
  Scale,
  Ruler,
  Shield,
  AlertTriangle,
  CheckCircle,
  RefreshCw,
} from "lucide-react";
import { bikeApi, athleteApi, inspectionApi } from "@/lib/api";
import { Modal } from "@/components/Modal";
import { useAuthStore } from "@/store/auth";
import type {
  Bike,
  Athlete,
  Discipline,
  BikeGeometry,
  Inspection,
} from "../../shared/types";

interface BikeFormData {
  frameNumber: string;
  type: Discipline;
  weight: string;
  geometry: {
    stack: string;
    reach: string;
    headTubeAngle: string;
    seatTubeAngle: string;
    wheelBase: string;
  };
  wheelset: string;
  handlebarPosition: string;
  seatHeight: string;
  athleteId: number | "";
}

const initialForm: BikeFormData = {
  frameNumber: "",
  type: "track",
  weight: "",
  geometry: {
    stack: "",
    reach: "",
    headTubeAngle: "",
    seatTubeAngle: "",
    wheelBase: "",
  },
  wheelset: "",
  handlebarPosition: "",
  seatHeight: "",
  athleteId: "",
};

const fieldLabels: Record<string, string> = {
  weight: "重量",
  handlebarPosition: "把位高度",
  seatHeight: "座高",
  wheelset: "轮组",
  geometry_stack: "Stack值",
  geometry_reach: "Reach值",
  athlete: "使用运动员",
};

export function TechBikes() {
  const [bikes, setBikes] = useState<Bike[]>([]);
  const [athletes, setAthletes] = useState<Athlete[]>([]);
  const [inspections, setInspections] = useState<Inspection[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [formData, setFormData] = useState<BikeFormData>(initialForm);
  const [filter, setFilter] = useState<Discipline | "all">("all");
  const { user } = useAuthStore();

  const loadData = async () => {
    setLoading(true);
    try {
      const [bikesData, athletesData, inspectionsData] = await Promise.all([
        bikeApi.getAll(),
        athleteApi.getAll(),
        inspectionApi.getAll(),
      ]);
      setBikes(bikesData);
      setAthletes(athletesData);
      setInspections(inspectionsData);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleOpenCreate = () => {
    setEditingId(null);
    setFormData(initialForm);
    setModalOpen(true);
  };

  const handleOpenEdit = (bike: Bike) => {
    setEditingId(bike.id);
    setFormData({
      frameNumber: bike.frameNumber,
      type: bike.type,
      weight: String(bike.weight),
      geometry: {
        stack: String(bike.geometry.stack),
        reach: String(bike.geometry.reach),
        headTubeAngle: String(bike.geometry.headTubeAngle),
        seatTubeAngle: String(bike.geometry.seatTubeAngle),
        wheelBase: String(bike.geometry.wheelBase),
      },
      wheelset: bike.wheelset,
      handlebarPosition: String(bike.handlebarPosition),
      seatHeight: String(bike.seatHeight),
      athleteId: bike.athleteId ?? "",
    });
    setModalOpen(true);
  };

  const handleDelete = async (id: number) => {
    if (!confirm("确定要删除该车辆档案吗？")) return;
    try {
      await bikeApi.remove(id);
      loadData();
    } catch (err) {
      alert("删除失败");
    }
  };

  const handleAssign = async (bikeId: number, athleteId: number | null) => {
    try {
      await bikeApi.assign(bikeId, athleteId, user?.name || "系统");
      loadData();
    } catch (err) {
      alert("分配失败");
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const data = {
        frameNumber: formData.frameNumber,
        type: formData.type,
        weight: parseFloat(formData.weight),
        geometry: {
          stack: parseFloat(formData.geometry.stack),
          reach: parseFloat(formData.geometry.reach),
          headTubeAngle: parseFloat(formData.geometry.headTubeAngle),
          seatTubeAngle: parseFloat(formData.geometry.seatTubeAngle),
          wheelBase: parseFloat(formData.geometry.wheelBase),
        } as BikeGeometry,
        wheelset: formData.wheelset,
        handlebarPosition: parseFloat(formData.handlebarPosition),
        seatHeight: parseFloat(formData.seatHeight),
        athleteId: formData.athleteId || null,
        createdBy: user?.id || 2,
      };

      if (editingId) {
        await bikeApi.update(editingId, data);
      } else {
        await bikeApi.create(data);
      }
      setModalOpen(false);
      loadData();
    } catch (err) {
      alert("保存失败");
    }
  };

  const filteredBikes =
    filter === "all" ? bikes : bikes.filter((b) => b.type === filter);

  const getLatestInspection = (bikeId: number): Inspection | undefined => {
    const bikeInspections = inspections.filter((i) => i.bikeId === bikeId);
    return bikeInspections.length > 0 ? bikeInspections[0] : undefined;
  };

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
            车辆管理
          </h1>
          <p className="text-slate-400 text-sm">管理车辆档案、参数配置与分配</p>
        </div>
        <button
          onClick={handleOpenCreate}
          className="btn-primary flex items-center gap-2"
        >
          <Plus className="h-4 w-4" />
          新建车辆
        </button>
      </div>

      <div className="flex gap-2 mb-6">
        {(["all", "track", "road"] as const).map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`px-4 py-2 rounded-md text-sm font-medium transition-all ${
              filter === f
                ? "bg-race-green/10 text-race-green border border-race-green/30"
                : "bg-slate-800/50 text-slate-400 border border-transparent hover:text-slate-200"
            }`}
          >
            {f === "all" ? "全部" : f === "track" ? "场地车" : "公路车"}
          </button>
        ))}
        <span className="ml-auto text-sm text-slate-500 self-center">
          共 {filteredBikes.length} 辆车
        </span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 animate-stagger">
        {filteredBikes.map((bike, idx) => (
          <div
            key={bike.id}
            className="metal-card metal-card-hover"
            style={{ animationDelay: `${0.05 * idx}s` }}
          >
            <div className="flex items-start justify-between mb-4">
              <div className="flex items-center gap-3">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br from-slate-700 to-slate-800">
                  <BikeIcon className="h-6 w-6 text-slate-300" />
                </div>
                <div>
                  <h3 className="font-mono font-semibold text-slate-100">
                    {bike.frameNumber}
                  </h3>
                  <span
                    className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${
                      bike.type === "track"
                        ? "bg-race-orange/10 text-race-orange"
                        : "bg-race-blue/10 text-race-blue"
                    }`}
                  >
                    {bike.type === "track" ? "场地车" : "公路车"}
                  </span>
                </div>
              </div>
              <div className="flex gap-1">
                <button
                  onClick={() => handleOpenEdit(bike)}
                  className="p-1.5 rounded-md text-slate-400 hover:bg-slate-700 hover:text-slate-200 transition-colors"
                >
                  <Edit2 className="h-4 w-4" />
                </button>
                <button
                  onClick={() => handleDelete(bike.id)}
                  className="p-1.5 rounded-md text-slate-400 hover:bg-slate-700 hover:text-race-red transition-colors"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3 mb-4">
              <div className="p-3 rounded-lg bg-slate-800/30">
                <div className="flex items-center gap-1.5 mb-1">
                  <Scale className="h-3.5 w-3.5 text-slate-500" />
                  <p className="label-text">重量</p>
                </div>
                <p className="value-text text-lg font-semibold">
                  {bike.weight.toFixed(3)}
                  <span className="text-xs text-slate-500 ml-1">kg</span>
                </p>
              </div>
              <div className="p-3 rounded-lg bg-slate-800/30">
                <div className="flex items-center gap-1.5 mb-1">
                  <Ruler className="h-3.5 w-3.5 text-slate-500" />
                  <p className="label-text">几何</p>
                </div>
                <p className="value-text text-sm">
                  S{bike.geometry.stack} / R{bike.geometry.reach}
                </p>
              </div>
              <div className="p-3 rounded-lg bg-slate-800/30">
                <div className="flex items-center gap-1.5 mb-1">
                  <User className="h-3.5 w-3.5 text-slate-500" />
                  <p className="label-text">使用人</p>
                </div>
                <p className="value-text text-sm">
                  {bike.athlete?.name || (
                    <select
                      onChange={(e) =>
                        handleAssign(
                          bike.id,
                          e.target.value ? Number(e.target.value) : null,
                        )
                      }
                      className="bg-transparent border-b border-slate-600 text-xs w-full cursor-pointer"
                      defaultValue=""
                    >
                      <option value="">点击分配</option>
                      {athletes.map((a) => (
                        <option key={a.id} value={a.id}>
                          {a.name}
                        </option>
                      ))}
                    </select>
                  )}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 text-sm">
              <div>
                <p className="label-text mb-1">轮组</p>
                <p className="text-slate-300">{bike.wheelset}</p>
              </div>
              <div>
                <p className="label-text mb-1">把位 / 座高</p>
                <p className="text-slate-300 font-mono">
                  {bike.handlebarPosition}mm / {bike.seatHeight}mm
                </p>
              </div>
            </div>

            <div className="mt-4 pt-4 border-t border-slate-700/50">
              {(() => {
                const latestInspection = getLatestInspection(bike.id);
                if (latestInspection) {
                  return (
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        {latestInspection.status === "passed" ? (
                          <div className="flex items-center gap-1.5 text-xs text-race-green">
                            <Shield className="h-3.5 w-3.5" />
                            <span>系统校验通过</span>
                          </div>
                        ) : latestInspection.status === "rectify" ? (
                          <div className="flex items-center gap-1.5 text-xs text-race-red">
                            <AlertTriangle className="h-3.5 w-3.5" />
                            <span>待整改</span>
                            {latestInspection.rectifyCount > 0 && (
                              <span className="text-race-orange">
                                ({latestInspection.rectifyCount}次)
                              </span>
                            )}
                          </div>
                        ) : (
                          <div className="flex items-center gap-1.5 text-xs text-race-orange">
                            <RefreshCw className="h-3.5 w-3.5" />
                            <span>待检录</span>
                          </div>
                        )}
                      </div>
                      {latestInspection.rectifyCount > 0 &&
                        latestInspection.status !== "rectify" && (
                          <span className="text-xs text-slate-500">
                            历史整改{latestInspection.rectifyCount}次
                          </span>
                        )}
                    </div>
                  );
                }
                return <div className="h-1 scale-line" />;
              })()}
            </div>
          </div>
        ))}
      </div>

      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingId ? "编辑车辆" : "新建车辆"}
        className="max-w-2xl"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label-text block mb-1.5">车架编号</label>
              <input
                type="text"
                value={formData.frameNumber}
                onChange={(e) =>
                  setFormData({ ...formData, frameNumber: e.target.value })
                }
                className="input-field font-mono"
                placeholder="TRK-2024-001"
                required
              />
            </div>
            <div>
              <label className="label-text block mb-1.5">车辆类型</label>
              <select
                value={formData.type}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    type: e.target.value as Discipline,
                  })
                }
                className="input-field"
              >
                <option value="track">场地车</option>
                <option value="road">公路车</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-4">
            <div>
              <label className="label-text block mb-1.5">重量 (kg)</label>
              <input
                type="number"
                step="0.001"
                value={formData.weight}
                onChange={(e) =>
                  setFormData({ ...formData, weight: e.target.value })
                }
                className="input-field font-mono"
                placeholder="6.798"
                required
              />
            </div>
            <div>
              <label className="label-text block mb-1.5">把位 (mm)</label>
              <input
                type="number"
                step="0.1"
                value={formData.handlebarPosition}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    handlebarPosition: e.target.value,
                  })
                }
                className="input-field font-mono"
                placeholder="75"
                required
              />
            </div>
            <div>
              <label className="label-text block mb-1.5">座高 (mm)</label>
              <input
                type="number"
                step="0.1"
                value={formData.seatHeight}
                onChange={(e) =>
                  setFormData({ ...formData, seatHeight: e.target.value })
                }
                className="input-field font-mono"
                placeholder="735"
                required
              />
            </div>
          </div>

          <div>
            <p className="label-text mb-2">几何参数</p>
            <div className="grid grid-cols-5 gap-3">
              <div>
                <label className="text-xs text-slate-500 block mb-1">
                  Stack
                </label>
                <input
                  type="number"
                  step="0.1"
                  value={formData.geometry.stack}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      geometry: { ...formData.geometry, stack: e.target.value },
                    })
                  }
                  className="input-field font-mono text-xs"
                  placeholder="535"
                  required
                />
              </div>
              <div>
                <label className="text-xs text-slate-500 block mb-1">
                  Reach
                </label>
                <input
                  type="number"
                  step="0.1"
                  value={formData.geometry.reach}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      geometry: { ...formData.geometry, reach: e.target.value },
                    })
                  }
                  className="input-field font-mono text-xs"
                  placeholder="395"
                  required
                />
              </div>
              <div>
                <label className="text-xs text-slate-500 block mb-1">
                  头管角
                </label>
                <input
                  type="number"
                  step="0.1"
                  value={formData.geometry.headTubeAngle}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      geometry: {
                        ...formData.geometry,
                        headTubeAngle: e.target.value,
                      },
                    })
                  }
                  className="input-field font-mono text-xs"
                  placeholder="72.5"
                  required
                />
              </div>
              <div>
                <label className="text-xs text-slate-500 block mb-1">
                  座管角
                </label>
                <input
                  type="number"
                  step="0.1"
                  value={formData.geometry.seatTubeAngle}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      geometry: {
                        ...formData.geometry,
                        seatTubeAngle: e.target.value,
                      },
                    })
                  }
                  className="input-field font-mono text-xs"
                  placeholder="74.0"
                  required
                />
              </div>
              <div>
                <label className="text-xs text-slate-500 block mb-1">
                  轴距
                </label>
                <input
                  type="number"
                  step="0.1"
                  value={formData.geometry.wheelBase}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      geometry: {
                        ...formData.geometry,
                        wheelBase: e.target.value,
                      },
                    })
                  }
                  className="input-field font-mono text-xs"
                  placeholder="985"
                  required
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label-text block mb-1.5">轮组</label>
              <input
                type="text"
                value={formData.wheelset}
                onChange={(e) =>
                  setFormData({ ...formData, wheelset: e.target.value })
                }
                className="input-field"
                placeholder="ZIPP 808 NSW"
                required
              />
            </div>
            <div>
              <label className="label-text block mb-1.5">分配运动员</label>
              <select
                value={formData.athleteId}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    athleteId: e.target.value ? Number(e.target.value) : "",
                  })
                }
                className="input-field"
              >
                <option value="">暂不分配</option>
                {athletes.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex gap-3 pt-4">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="btn-secondary flex-1"
            >
              取消
            </button>
            <button type="submit" className="btn-primary flex-1">
              {editingId ? "保存修改" : "创建车辆"}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
