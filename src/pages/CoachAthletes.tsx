import { useEffect, useState } from "react";
import {
  Plus,
  Edit2,
  Trash2,
  Ruler,
  Zap,
  User as UserIcon,
  Shield,
  AlertTriangle,
  RefreshCw,
} from "lucide-react";
import { athleteApi, bikeApi, inspectionApi } from "@/lib/api";
import { Modal } from "@/components/Modal";
import { useAuthStore } from "@/store/auth";
import type { Athlete, Discipline, Bike, Inspection } from "../../shared/types";
import {
  DISCIPLINE_LABELS,
  STATUS_LABELS,
  getAthleteBike,
} from "../../shared/rules";

interface AthleteFormData {
  name: string;
  height: string;
  armSpan: string;
  discipline: Discipline;
  powerRangeMin: string;
  powerRangeMax: string;
  ridingPosition: string;
}

const initialForm: AthleteFormData = {
  name: "",
  height: "",
  armSpan: "",
  discipline: "track",
  powerRangeMin: "",
  powerRangeMax: "",
  ridingPosition: "",
};

export function CoachAthletes() {
  const [athletes, setAthletes] = useState<Athlete[]>([]);
  const [bikes, setBikes] = useState<Bike[]>([]);
  const [inspections, setInspections] = useState<Inspection[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [formData, setFormData] = useState<AthleteFormData>(initialForm);
  const [filter, setFilter] = useState<Discipline | "all">("all");
  const { user } = useAuthStore();

  const loadAthletes = async () => {
    setLoading(true);
    try {
      const [athletesData, bikesData, inspectionsData] = await Promise.all([
        athleteApi.getAll(),
        bikeApi.getAll(),
        inspectionApi.getAll(),
      ]);
      setAthletes(athletesData);
      setBikes(bikesData);
      setInspections(inspectionsData);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAthletes();
  }, []);

  const handleOpenCreate = () => {
    setEditingId(null);
    setFormData(initialForm);
    setModalOpen(true);
  };

  const handleOpenEdit = (athlete: Athlete) => {
    setEditingId(athlete.id);
    setFormData({
      name: athlete.name,
      height: String(athlete.height),
      armSpan: String(athlete.armSpan),
      discipline: athlete.discipline,
      powerRangeMin: String(athlete.powerRangeMin),
      powerRangeMax: String(athlete.powerRangeMax),
      ridingPosition: athlete.ridingPosition,
    });
    setModalOpen(true);
  };

  const handleDelete = async (id: number) => {
    if (!confirm("确定要删除该运动员档案吗？")) return;
    try {
      await athleteApi.remove(id);
      loadAthletes();
    } catch (err) {
      alert("删除失败");
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const data = {
        ...formData,
        height: parseFloat(formData.height),
        armSpan: parseFloat(formData.armSpan),
        powerRangeMin: parseInt(formData.powerRangeMin),
        powerRangeMax: parseInt(formData.powerRangeMax),
        createdBy: user?.id || 1,
      };

      if (editingId) {
        await athleteApi.update(editingId, data);
      } else {
        await athleteApi.create(data);
      }
      setModalOpen(false);
      loadAthletes();
    } catch (err) {
      alert("保存失败");
    }
  };

  const filteredAthletes =
    filter === "all"
      ? athletes
      : athletes.filter((a) => a.discipline === filter);

  const getAthleteBikeLocal = (athleteId: number): Bike | undefined => {
    return getAthleteBike({ id: athleteId } as Athlete, bikes);
  };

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
            运动员管理
          </h1>
          <p className="text-slate-400 text-sm">管理运动员档案与身体参数</p>
        </div>
        <button
          onClick={handleOpenCreate}
          className="btn-primary flex items-center gap-2"
        >
          <Plus className="h-4 w-4" />
          新建运动员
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
            {f === "all" ? "全部" : DISCIPLINE_LABELS[f]}
          </button>
        ))}
        <span className="ml-auto text-sm text-slate-500 self-center">
          共 {filteredAthletes.length} 名运动员
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 animate-stagger">
        {filteredAthletes.map((athlete, idx) => (
          <div
            key={athlete.id}
            className="metal-card metal-card-hover"
            style={{ animationDelay: `${0.05 * idx}s` }}
          >
            <div className="flex items-start justify-between mb-4">
              <div className="flex items-center gap-3">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br from-slate-700 to-slate-800">
                  <UserIcon className="h-6 w-6 text-slate-300" />
                </div>
                <div>
                  <h3 className="font-semibold text-slate-100">
                    {athlete.name}
                  </h3>
                  <span
                    className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${
                      athlete.discipline === "track"
                        ? "bg-race-orange/10 text-race-orange"
                        : "bg-race-blue/10 text-race-blue"
                    }`}
                  >
                    {DISCIPLINE_LABELS[athlete.discipline]}
                  </span>
                </div>
              </div>
              <div className="flex gap-1">
                <button
                  onClick={() => handleOpenEdit(athlete)}
                  className="p-1.5 rounded-md text-slate-400 hover:bg-slate-700 hover:text-slate-200 transition-colors"
                >
                  <Edit2 className="h-4 w-4" />
                </button>
                <button
                  onClick={() => handleDelete(athlete.id)}
                  className="p-1.5 rounded-md text-slate-400 hover:bg-slate-700 hover:text-race-red transition-colors"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="space-y-3">
              <div className="flex gap-4">
                <div className="flex items-center gap-2">
                  <Ruler className="h-4 w-4 text-slate-500" />
                  <div>
                    <p className="label-text">身高</p>
                    <p className="value-text text-sm">{athlete.height} cm</p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Ruler className="h-4 w-4 text-slate-500" />
                  <div>
                    <p className="label-text">臂展</p>
                    <p className="value-text text-sm">{athlete.armSpan} cm</p>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <Zap className="h-4 w-4 text-race-orange" />
                <div className="flex-1">
                  <p className="label-text">功率区间</p>
                  <p className="value-text text-sm">
                    {athlete.powerRangeMin} - {athlete.powerRangeMax} W
                  </p>
                </div>
              </div>

              <div className="h-1.5 bg-slate-700 rounded-full overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-race-orange to-race-red rounded-full"
                  style={{
                    width: `${((athlete.powerRangeMax - athlete.powerRangeMin) / 1200) * 100}%`,
                    marginLeft: `${(athlete.powerRangeMin / 1600) * 100}%`,
                  }}
                />
              </div>

              <div>
                <p className="label-text mb-1">常用骑姿</p>
                <p className="text-sm text-slate-300">
                  {athlete.ridingPosition}
                </p>
              </div>
            </div>

            <div className="mt-4 pt-4 border-t border-slate-700/50">
              {(() => {
                const bike = getAthleteBikeLocal(athlete.id);
                if (!bike) {
                  return <p className="text-xs text-slate-600">未分配车辆</p>;
                }
                const insp = getLatestInspection(bike.id);
                if (!insp) {
                  return (
                    <p className="text-xs text-slate-600">
                      车辆{" "}
                      <span className="font-mono text-slate-500">
                        {bike.frameNumber}
                      </span>{" "}
                      · 未检录
                    </p>
                  );
                }
                return (
                  <div className="flex items-center justify-between">
                    <p className="text-xs text-slate-500">
                      车辆{" "}
                      <span className="font-mono text-slate-400">
                        {bike.frameNumber}
                      </span>
                    </p>
                    {insp.status === "passed" ? (
                      <div className="flex items-center gap-1 text-xs text-race-green">
                        <Shield className="h-3 w-3" />
                        <span>校验通过</span>
                      </div>
                    ) : insp.status === "rectify" ? (
                      <div className="flex items-center gap-1 text-xs text-race-red">
                        <AlertTriangle className="h-3 w-3" />
                        <span>{STATUS_LABELS.rectify}</span>
                        {insp.rectifyCount > 0 && (
                          <span className="text-race-orange">
                            ({insp.rectifyCount}次)
                          </span>
                        )}
                      </div>
                    ) : (
                      <div className="flex items-center gap-1 text-xs text-race-orange">
                        <RefreshCw className="h-3 w-3" />
                        <span>{STATUS_LABELS.pending}</span>
                      </div>
                    )}
                  </div>
                );
              })()}
            </div>
          </div>
        ))}
      </div>

      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingId ? "编辑运动员" : "新建运动员"}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="label-text block mb-1.5">姓名</label>
            <input
              type="text"
              value={formData.name}
              onChange={(e) =>
                setFormData({ ...formData, name: e.target.value })
              }
              className="input-field"
              placeholder="输入运动员姓名"
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label-text block mb-1.5">身高 (cm)</label>
              <input
                type="number"
                step="0.1"
                value={formData.height}
                onChange={(e) =>
                  setFormData({ ...formData, height: e.target.value })
                }
                className="input-field"
                placeholder="182.5"
                required
              />
            </div>
            <div>
              <label className="label-text block mb-1.5">臂展 (cm)</label>
              <input
                type="number"
                step="0.1"
                value={formData.armSpan}
                onChange={(e) =>
                  setFormData({ ...formData, armSpan: e.target.value })
                }
                className="input-field"
                placeholder="184.0"
                required
              />
            </div>
          </div>

          <div>
            <label className="label-text block mb-1.5">项目类型</label>
            <select
              value={formData.discipline}
              onChange={(e) =>
                setFormData({
                  ...formData,
                  discipline: e.target.value as Discipline,
                })
              }
              className="input-field"
            >
              <option value="track">{DISCIPLINE_LABELS.track}</option>
              <option value="road">{DISCIPLINE_LABELS.road}</option>
            </select>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label-text block mb-1.5">功率下限 (W)</label>
              <input
                type="number"
                value={formData.powerRangeMin}
                onChange={(e) =>
                  setFormData({ ...formData, powerRangeMin: e.target.value })
                }
                className="input-field"
                placeholder="350"
                required
              />
            </div>
            <div>
              <label className="label-text block mb-1.5">功率上限 (W)</label>
              <input
                type="number"
                value={formData.powerRangeMax}
                onChange={(e) =>
                  setFormData({ ...formData, powerRangeMax: e.target.value })
                }
                className="input-field"
                placeholder="1450"
                required
              />
            </div>
          </div>

          <div>
            <label className="label-text block mb-1.5">常用骑姿</label>
            <input
              type="text"
              value={formData.ridingPosition}
              onChange={(e) =>
                setFormData({ ...formData, ridingPosition: e.target.value })
              }
              className="input-field"
              placeholder="低趴竞速姿势"
              required
            />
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
              {editingId ? "保存修改" : "创建档案"}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
