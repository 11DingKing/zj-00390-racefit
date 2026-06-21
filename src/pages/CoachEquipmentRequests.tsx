import { useEffect, useState } from 'react';
import {
  Plus,
  Bike,
  User,
  Clock,
  CheckCircle,
  XCircle,
  AlertTriangle,
  ArrowRight,
  FileText,
  RefreshCw,
  Wrench,
} from 'lucide-react';
import { equipmentRequestApi, athleteApi, bikeApi } from '@/lib/api';
import { Modal } from '@/components/Modal';
import { useAuthStore } from '@/store/auth';
import type {
  EquipmentRequest,
  EquipmentRequestStatus,
  EquipmentRequestType,
  EquipmentRequestReason,
  Athlete,
  Bike as BikeType,
} from '../../shared/types';

const REASON_TYPE_LABELS: Record<EquipmentRequestReason, string> = {
  project_change: '临时更换项目',
  injury: '伤病调整骑姿',
  inspection_fail: '车辆检录失败',
  other: '其他原因',
};

const REQUEST_TYPE_LABELS: Record<EquipmentRequestType, string> = {
  borrow: '借调',
  replace: '替换',
};

const STATUS_CONFIG: Record<
  EquipmentRequestStatus,
  { label: string; dotClass: string; textClass: string; bgClass: string }
> = {
  pending: {
    label: '待审批',
    dotClass: 'status-dot-pending',
    textClass: 'text-race-orange',
    bgClass: 'bg-race-orange/10 border-race-orange/30',
  },
  approved: {
    label: '已通过',
    dotClass: 'status-dot-passed',
    textClass: 'text-race-green',
    bgClass: 'bg-race-green/10 border-race-green/30',
  },
  rejected: {
    label: '已驳回',
    dotClass: 'status-dot-rectify',
    textClass: 'text-race-red',
    bgClass: 'bg-race-red/10 border-race-red/30',
  },
};

export function CoachEquipmentRequests() {
  const [requests, setRequests] = useState<EquipmentRequest[]>([]);
  const [athletes, setAthletes] = useState<Athlete[]>([]);
  const [bikes, setBikes] = useState<BikeType[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [filter, setFilter] = useState<EquipmentRequestStatus | 'all'>('all');
  const { user } = useAuthStore();

  const [formData, setFormData] = useState({
    athleteId: '',
    newBikeId: '',
    requestType: 'replace' as EquipmentRequestType,
    reasonType: 'inspection_fail' as EquipmentRequestReason,
    reason: '',
  });

  const loadData = async () => {
    setLoading(true);
    try {
      const [requestsData, athletesData, bikesData] = await Promise.all([
        equipmentRequestApi.getAll(),
        athleteApi.getAll(),
        bikeApi.getAll(),
      ]);
      setRequests(requestsData);
      setAthletes(athletesData);
      setBikes(bikesData);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const athletesWithBikes = athletes.map((a) => ({
    ...a,
    bike: bikes.find((b) => b.athleteId === a.id),
  }));

  const availableBikes = bikes.filter((b) => !b.athleteId);

  const filteredRequests =
    filter === 'all'
      ? requests
      : requests.filter((r) => r.status === filter);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const selectedAthlete = athletesWithBikes.find(
        (a) => a.id === parseInt(formData.athleteId)
      );
      await equipmentRequestApi.create({
        athleteId: parseInt(formData.athleteId),
        oldBikeId: selectedAthlete?.bike?.id || null,
        newBikeId: parseInt(formData.newBikeId),
        requestType: formData.requestType,
        reasonType: formData.reasonType,
        reason: formData.reason,
        createdBy: user?.id || 1,
      });
      setModalOpen(false);
      setFormData({
        athleteId: '',
        newBikeId: '',
        requestType: 'replace',
        reasonType: 'inspection_fail',
        reason: '',
      });
      loadData();
    } catch (err: any) {
      alert(err.response?.data?.error || '提交失败');
    }
  };

  const selectedAthlete = athletesWithBikes.find(
    (a) => a.id === parseInt(formData.athleteId)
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
            赛前器材替换申请
          </h1>
          <p className="text-slate-400 text-sm">
            发起车辆借调或替换申请，追踪审批进度
          </p>
        </div>
        <button
          onClick={() => setModalOpen(true)}
          className="btn-primary flex items-center gap-2"
        >
          <Plus className="h-4 w-4" />
          发起申请
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8 animate-stagger">
        <div className="metal-card" style={{ animationDelay: '0.05s' }}>
          <p className="label-text mb-2">全部申请</p>
          <p className="value-text text-3xl font-bold">{requests.length}</p>
          <div className="h-0.5 scale-line mt-3" />
        </div>
        <div className="metal-card" style={{ animationDelay: '0.1s' }}>
          <p className="label-text mb-2">待审批</p>
          <p className="value-text text-3xl font-bold text-race-orange">
            {requests.filter((r) => r.status === 'pending').length}
          </p>
          <div className="h-0.5 scale-line mt-3" />
        </div>
        <div className="metal-card" style={{ animationDelay: '0.15s' }}>
          <p className="label-text mb-2">已通过</p>
          <p className="value-text text-3xl font-bold text-race-green">
            {requests.filter((r) => r.status === 'approved').length}
          </p>
          <div className="h-0.5 scale-line mt-3" />
        </div>
        <div className="metal-card" style={{ animationDelay: '0.2s' }}>
          <p className="label-text mb-2">已驳回</p>
          <p className="value-text text-3xl font-bold text-race-red">
            {requests.filter((r) => r.status === 'rejected').length}
          </p>
          <div className="h-0.5 scale-line mt-3" />
        </div>
      </div>

      <div className="flex gap-2 mb-6">
        {(['all', 'pending', 'approved', 'rejected'] as const).map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`px-4 py-2 rounded-md text-sm font-medium transition-all ${
              filter === f
                ? 'bg-race-green/10 text-race-green border border-race-green/30'
                : 'bg-slate-800/50 text-slate-400 border border-transparent hover:text-slate-200'
            }`}
          >
            {f === 'all'
              ? '全部'
              : f === 'pending'
              ? '待审批'
              : f === 'approved'
              ? '已通过'
              : '已驳回'}
          </button>
        ))}
        <span className="ml-auto text-sm text-slate-500 self-center">
          共 {filteredRequests.length} 条申请
        </span>
      </div>

      <div className="space-y-4 animate-stagger">
        {filteredRequests.length > 0 ? (
          filteredRequests.map((req, idx) => {
            const statusConfig = STATUS_CONFIG[req.status];
            return (
              <div
                key={req.id}
                className="metal-card"
                style={{ animationDelay: `${0.05 * idx}s` }}
              >
                <div className="flex items-start justify-between mb-4">
                  <div className="flex items-center gap-3">
                    <div
                      className={`flex h-10 w-10 items-center justify-center rounded-lg ${
                        req.status === 'approved'
                          ? 'bg-race-green/10'
                          : req.status === 'rejected'
                          ? 'bg-race-red/10'
                          : 'bg-race-orange/10'
                      }`}
                    >
                      {req.status === 'approved' ? (
                        <CheckCircle className="h-5 w-5 text-race-green" />
                      ) : req.status === 'rejected' ? (
                        <XCircle className="h-5 w-5 text-race-red" />
                      ) : (
                        <Clock className="h-5 w-5 text-race-orange" />
                      )}
                    </div>
                    <div>
                      <div className="flex items-center gap-2 mb-1">
                        <span
                          className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-sm font-medium ${statusConfig.bgClass} ${statusConfig.textClass}`}
                        >
                          <span
                            className={`status-dot ${statusConfig.dotClass}`}
                          />
                          {statusConfig.label}
                        </span>
                        <span className="text-xs px-2 py-0.5 rounded bg-slate-700/50 text-slate-300">
                          {REQUEST_TYPE_LABELS[req.requestType]}
                        </span>
                      </div>
                      <p className="text-xs text-slate-500">
                        申请编号：#{req.id.toString().padStart(4, '0')}
                      </p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-xs text-slate-500">
                      {new Date(req.createdAt).toLocaleString('zh-CN')}
                    </p>
                    {req.creator && (
                      <p className="text-xs text-slate-600 mt-1">
                        发起人：{req.creator.name}
                      </p>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 mb-4">
                  <div className="flex items-center gap-3 p-3 rounded-lg bg-slate-800/30">
                    <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-slate-700/50">
                      <User className="h-4 w-4 text-slate-400" />
                    </div>
                    <div>
                      <p className="text-xs text-slate-500 mb-0.5">运动员</p>
                      <p className="font-medium text-slate-200">
                        {req.athlete?.name || '-'}
                      </p>
                    </div>
                  </div>

                  {req.oldBike && (
                    <div className="flex items-center gap-3 p-3 rounded-lg bg-slate-800/30">
                      <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-slate-700/50">
                        <Bike className="h-4 w-4 text-slate-400" />
                      </div>
                      <div>
                        <p className="text-xs text-slate-500 mb-0.5">
                          当前车辆
                        </p>
                        <p className="font-mono text-sm text-slate-200">
                          {req.oldBike.frameNumber}
                        </p>
                      </div>
                    </div>
                  )}

                  <div className="flex items-center gap-3 p-3 rounded-lg bg-race-green/5 border border-race-green/20">
                    <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-race-green/10">
                      <ArrowRight className="h-4 w-4 text-race-green" />
                    </div>
                    <div>
                      <p className="text-xs text-slate-500 mb-0.5">
                        申请{req.requestType === 'borrow' ? '借调' : '替换'}
                      </p>
                      <p className="font-mono text-sm text-race-green">
                        {req.newBike?.frameNumber || '-'}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="border-t border-slate-700/30 pt-4">
                  <div className="flex items-start gap-3">
                    <FileText className="h-4 w-4 text-slate-500 mt-0.5 shrink-0" />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm text-slate-400 mb-1">
                        申请原因：
                        <span className="text-slate-200 ml-1">
                          {REASON_TYPE_LABELS[req.reasonType]}
                        </span>
                      </p>
                      <p className="text-sm text-slate-300">{req.reason}</p>
                    </div>
                  </div>

                  {req.status === 'rejected' && req.rejectReason && (
                    <div className="mt-3 p-3 rounded-lg bg-race-red/10 border border-race-red/30">
                      <div className="flex items-start gap-2">
                        <AlertTriangle className="h-4 w-4 text-race-red mt-0.5 shrink-0" />
                        <div>
                          <p className="text-xs text-race-red font-medium mb-1">
                            驳回原因
                          </p>
                          <p className="text-sm text-race-red/80">
                            {req.rejectReason}
                          </p>
                          {req.reviewer && (
                            <p className="text-xs text-race-red/60 mt-2">
                              审批人：{req.reviewer.name} ·{' '}
                              {req.reviewedAt &&
                                new Date(req.reviewedAt).toLocaleString(
                                  'zh-CN'
                                )}
                            </p>
                          )}
                        </div>
                      </div>
                    </div>
                  )}

                  {req.status === 'approved' && req.reviewer && (
                    <p className="text-xs text-slate-500 mt-3">
                      审批人：{req.reviewer.name} ·{' '}
                      {req.reviewedAt &&
                        new Date(req.reviewedAt).toLocaleString('zh-CN')}
                    </p>
                  )}
                </div>

                {req.inspection && (
                  <div className="mt-4 pt-4 border-t border-slate-700/30">
                    <p className="text-sm text-slate-400 mb-2 flex items-center gap-2">
                      <RefreshCw className="h-4 w-4" />
                      关联检录记录
                      <span className="text-xs px-2 py-0.5 rounded bg-slate-700/50 text-slate-400">
                        {req.inspection.status === 'passed'
                          ? '已通过'
                          : req.inspection.status === 'rectify'
                          ? '需整改'
                          : '待检'}
                      </span>
                    </p>
                    <div className="grid grid-cols-5 gap-2 text-xs">
                      <div className="p-2 rounded bg-slate-800/30">
                        <p className="text-slate-500 mb-1">重量</p>
                        <p
                          className={
                            req.inspection.items.weight.pass
                              ? 'text-race-green'
                              : 'text-race-red'
                          }
                        >
                          {req.inspection.items.weight.pass
                            ? '通过'
                            : '不通过'}
                        </p>
                      </div>
                      <div className="p-2 rounded bg-slate-800/30">
                        <p className="text-slate-500 mb-1">尺寸</p>
                        <p
                          className={
                            req.inspection.items.dimensions.pass
                              ? 'text-race-green'
                              : 'text-race-red'
                          }
                        >
                          {req.inspection.items.dimensions.pass
                            ? '通过'
                            : '不通过'}
                        </p>
                      </div>
                      <div className="p-2 rounded bg-slate-800/30">
                        <p className="text-slate-500 mb-1">刹车</p>
                        <p
                          className={
                            req.inspection.items.brakes.pass
                              ? 'text-race-green'
                              : 'text-race-red'
                          }
                        >
                          {req.inspection.items.brakes.pass
                            ? '通过'
                            : '不通过'}
                        </p>
                      </div>
                      <div className="p-2 rounded bg-slate-800/30">
                        <p className="text-slate-500 mb-1">胎压</p>
                        <p
                          className={
                            req.inspection.items.tirePressure.pass
                              ? 'text-race-green'
                              : 'text-race-red'
                          }
                        >
                          {req.inspection.items.tirePressure.pass
                            ? '通过'
                            : '不通过'}
                        </p>
                      </div>
                      <div className="p-2 rounded bg-slate-800/30">
                        <p className="text-slate-500 mb-1">序列号</p>
                        <p
                          className={
                            req.inspection.items.serialNumber.pass
                              ? 'text-race-green'
                              : 'text-race-red'
                          }
                        >
                          {req.inspection.items.serialNumber.pass
                            ? '通过'
                            : '不通过'}
                        </p>
                      </div>
                    </div>
                  </div>
                )}

                {req.adjustments && req.adjustments.length > 0 && (
                  <div className="mt-4 pt-4 border-t border-slate-700/30">
                    <p className="text-sm text-slate-400 mb-2 flex items-center gap-2">
                      <Wrench className="h-4 w-4" />
                      近期调整记录（最近 {req.adjustments.length} 条）
                    </p>
                    <div className="space-y-2">
                      {req.adjustments.map((adj) => (
                        <div
                          key={adj.id}
                          className="flex items-center justify-between p-2 rounded bg-slate-800/20 text-xs"
                        >
                          <div className="flex items-center gap-2">
                            <span className="px-2 py-0.5 rounded bg-slate-700/50 text-slate-300">
                              {adj.field}
                            </span>
                            <span className="text-slate-400">
                              {adj.oldValue} →{' '}
                              <span className="text-race-green">
                                {adj.newValue}
                              </span>
                            </span>
                          </div>
                          <span className="text-slate-500">
                            {new Date(adj.adjustedAt).toLocaleDateString(
                              'zh-CN'
                            )}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            );
          })
        ) : (
          <div className="metal-card py-12 text-center">
            <FileText className="h-12 w-12 mx-auto mb-3 opacity-30 text-slate-500" />
            <p className="text-slate-500">暂无申请记录</p>
            <button
              onClick={() => setModalOpen(true)}
              className="mt-4 text-race-green text-sm hover:underline"
            >
              立即发起申请
            </button>
          </div>
        )}
      </div>

      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title="发起器材替换申请"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="label-text block mb-1.5">选择运动员</label>
            <select
              value={formData.athleteId}
              onChange={(e) =>
                setFormData({ ...formData, athleteId: e.target.value })
              }
              className="input-field"
              required
            >
              <option value="">请选择运动员</option>
              {athletesWithBikes.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name} ({a.discipline === 'track' ? '场地赛' : '公路赛'})
                  {a.bike ? ` - 当前车辆：${a.bike.frameNumber}` : ' - 暂无车辆'}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="label-text block mb-1.5">申请类型</label>
            <div className="grid grid-cols-2 gap-3">
              {(['replace', 'borrow'] as const).map((type) => (
                <button
                  key={type}
                  type="button"
                  onClick={() => setFormData({ ...formData, requestType: type })}
                  className={`p-3 rounded-lg border text-sm font-medium transition-all ${
                    formData.requestType === type
                      ? 'bg-race-green/10 border-race-green/30 text-race-green'
                      : 'bg-slate-800/30 border-slate-700/50 text-slate-400 hover:border-slate-600'
                  }`}
                >
                  {REQUEST_TYPE_LABELS[type]}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="label-text block mb-1.5">申请原因</label>
            <div className="grid grid-cols-2 gap-2">
              {(['project_change', 'injury', 'inspection_fail', 'other'] as const).map(
                (reason) => (
                  <button
                    key={reason}
                    type="button"
                    onClick={() =>
                      setFormData({ ...formData, reasonType: reason })
                    }
                    className={`p-2 rounded border text-xs font-medium transition-all ${
                      formData.reasonType === reason
                        ? 'bg-race-orange/10 border-race-orange/30 text-race-orange'
                        : 'bg-slate-800/30 border-slate-700/50 text-slate-400 hover:border-slate-600'
                    }`}
                  >
                    {REASON_TYPE_LABELS[reason]}
                  </button>
                )
              )}
            </div>
          </div>

          <div>
            <label className="label-text block mb-1.5">目标车辆</label>
            <select
              value={formData.newBikeId}
              onChange={(e) =>
                setFormData({ ...formData, newBikeId: e.target.value })
              }
              className="input-field"
              required
            >
              <option value="">请选择目标车辆</option>
              {availableBikes.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.frameNumber} ({b.type === 'track' ? '场地车' : '公路车'}) -{' '}
                  {b.weight.toFixed(3)}kg
                </option>
              ))}
            </select>
            {availableBikes.length === 0 && (
              <p className="text-xs text-race-orange mt-1.5">
                暂无可用车辆，所有车辆已被分配
              </p>
            )}
          </div>

          {selectedAthlete && selectedAthlete.bike && (
            <div className="p-3 rounded-lg bg-slate-800/30 border border-slate-700/50">
              <p className="text-xs text-slate-500 mb-2">当前车辆信息</p>
              <div className="flex items-center gap-3">
                <div className="flex h-8 w-8 items-center justify-center rounded bg-slate-700/50">
                  <Bike className="h-4 w-4 text-slate-400" />
                </div>
                <div>
                  <p className="font-mono text-sm text-slate-200">
                    {selectedAthlete.bike.frameNumber}
                  </p>
                  <p className="text-xs text-slate-500">
                    {selectedAthlete.bike.type === 'track' ? '场地车' : '公路车'} ·{' '}
                    {selectedAthlete.bike.weight.toFixed(3)}kg
                  </p>
                </div>
              </div>
            </div>
          )}

          <div>
            <label className="label-text block mb-1.5">详细说明</label>
            <textarea
              value={formData.reason}
              onChange={(e) =>
                setFormData({ ...formData, reason: e.target.value })
              }
              className="input-field min-h-[100px] resize-none"
              placeholder="请详细说明申请原因和具体情况..."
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
              提交申请
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
