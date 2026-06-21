import { useEffect, useState } from 'react';
import {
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
  ThumbsUp,
  ThumbsDown,
  Eye,
} from 'lucide-react';
import { equipmentRequestApi } from '@/lib/api';
import { Modal } from '@/components/Modal';
import { useAuthStore } from '@/store/auth';
import type {
  EquipmentRequest,
  EquipmentRequestStatus,
  EquipmentRequestType,
  EquipmentRequestReason,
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

export function TechEquipmentRequests() {
  const [requests, setRequests] = useState<EquipmentRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<EquipmentRequestStatus | 'all'>('pending');
  const [detailModalOpen, setDetailModalOpen] = useState(false);
  const [selectedRequest, setSelectedRequest] = useState<EquipmentRequest | null>(null);
  const [rejectModalOpen, setRejectModalOpen] = useState(false);
  const [rejectReason, setRejectReason] = useState('');
  const { user } = useAuthStore();

  const loadData = async () => {
    setLoading(true);
    try {
      const data = await equipmentRequestApi.getAll();
      setRequests(data);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const filteredRequests =
    filter === 'all'
      ? requests
      : requests.filter((r) => r.status === filter);

  const pendingCount = requests.filter((r) => r.status === 'pending').length;

  const handleViewDetail = (req: EquipmentRequest) => {
    setSelectedRequest(req);
    setDetailModalOpen(true);
  };

  const handleApprove = async (id: number) => {
    if (!confirm('确定要通过此申请吗？通过后将自动更新车辆匹配关系。')) return;
    try {
      await equipmentRequestApi.approve(id, user?.id);
      loadData();
      setDetailModalOpen(false);
    } catch (err: any) {
      alert(err.response?.data?.error || '操作失败');
    }
  };

  const handleOpenReject = (req: EquipmentRequest) => {
    setSelectedRequest(req);
    setRejectReason('');
    setRejectModalOpen(true);
  };

  const handleReject = async () => {
    if (!selectedRequest || !rejectReason.trim()) {
      alert('请填写驳回原因');
      return;
    }
    try {
      await equipmentRequestApi.reject(selectedRequest.id, rejectReason, user?.id);
      setRejectModalOpen(false);
      setRejectReason('');
      loadData();
      setDetailModalOpen(false);
    } catch (err: any) {
      alert(err.response?.data?.error || '操作失败');
    }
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
      <div className="mb-8">
        <h1 className="font-display text-2xl font-bold text-slate-100 mb-2">
          器材替换申请审批
        </h1>
        <p className="text-slate-400 text-sm">
          审核教练提交的车辆借调或替换申请
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8 animate-stagger">
        <div className="metal-card" style={{ animationDelay: '0.05s' }}>
          <p className="label-text mb-2">全部申请</p>
          <p className="value-text text-3xl font-bold">{requests.length}</p>
          <div className="h-0.5 scale-line mt-3" />
        </div>
        <div className="metal-card relative" style={{ animationDelay: '0.1s' }}>
          {pendingCount > 0 && (
            <span className="absolute top-3 right-3 flex h-5 w-5 items-center justify-center rounded-full bg-race-red text-xs text-white font-bold">
              {pendingCount}
            </span>
          )}
          <p className="label-text mb-2">待审批</p>
          <p className="value-text text-3xl font-bold text-race-orange">
            {pendingCount}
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
        {(['pending', 'all', 'approved', 'rejected'] as const).map((f) => (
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
                        <span className="text-xs px-2 py-0.5 rounded bg-race-orange/10 text-race-orange">
                          {REASON_TYPE_LABELS[req.reasonType]}
                        </span>
                      </div>
                      <p className="text-xs text-slate-500">
                        申请编号：#{req.id.toString().padStart(4, '0')}
                        {req.creator && ` · 发起人：${req.creator.name}`}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => handleViewDetail(req)}
                      className="flex items-center gap-1.5 px-3 py-1.5 rounded-md text-sm text-slate-400 hover:bg-slate-700 hover:text-slate-200 transition-colors"
                    >
                      <Eye className="h-4 w-4" />
                      查看详情
                    </button>
                    {req.status === 'pending' && (
                      <>
                        <button
                          onClick={() => handleApprove(req.id)}
                          className="flex items-center gap-1.5 px-3 py-1.5 rounded-md text-sm bg-race-green/10 text-race-green hover:bg-race-green/20 transition-colors"
                        >
                          <ThumbsUp className="h-4 w-4" />
                          通过
                        </button>
                        <button
                          onClick={() => handleOpenReject(req)}
                          className="flex items-center gap-1.5 px-3 py-1.5 rounded-md text-sm bg-race-red/10 text-race-red hover:bg-race-red/20 transition-colors"
                        >
                          <ThumbsDown className="h-4 w-4" />
                          驳回
                        </button>
                      </>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                  <div className="flex items-center gap-3 p-3 rounded-lg bg-slate-800/30">
                    <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-slate-700/50">
                      <User className="h-4 w-4 text-slate-400" />
                    </div>
                    <div>
                      <p className="text-xs text-slate-500 mb-0.5">运动员</p>
                      <p className="font-medium text-slate-200">
                        {req.athlete?.name || '-'}
                      </p>
                      <p className="text-xs text-slate-500">
                        {req.athlete?.discipline === 'track' ? '场地赛' : '公路赛'}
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
                        <p className="text-xs text-slate-500">
                          {req.oldBike.weight.toFixed(3)}kg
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
                      <p className="text-xs text-race-green/70">
                        {req.newBike?.weight.toFixed(3)}kg
                      </p>
                    </div>
                  </div>
                </div>

                {req.status === 'rejected' && req.rejectReason && (
                  <div className="mt-4 p-3 rounded-lg bg-race-red/10 border border-race-red/30">
                    <div className="flex items-start gap-2">
                      <AlertTriangle className="h-4 w-4 text-race-red mt-0.5 shrink-0" />
                      <div>
                        <p className="text-xs text-race-red font-medium mb-1">
                          驳回原因
                        </p>
                        <p className="text-sm text-race-red/80">
                          {req.rejectReason}
                        </p>
                      </div>
                    </div>
                  </div>
                )}

                <div className="mt-4 pt-4 border-t border-slate-700/30 flex items-center justify-between">
                  <p className="text-xs text-slate-500">
                    申请时间：{new Date(req.createdAt).toLocaleString('zh-CN')}
                  </p>
                  {req.reviewer && (
                    <p className="text-xs text-slate-500">
                      审批人：{req.reviewer.name} ·{' '}
                      {req.reviewedAt &&
                        new Date(req.reviewedAt).toLocaleString('zh-CN')}
                    </p>
                  )}
                </div>
              </div>
            );
          })
        ) : (
          <div className="metal-card py-12 text-center">
            <FileText className="h-12 w-12 mx-auto mb-3 opacity-30 text-slate-500" />
            <p className="text-slate-500">
              {filter === 'pending' ? '暂无待审批申请' : '暂无申请记录'}
            </p>
          </div>
        )}
      </div>

      <Modal
        isOpen={detailModalOpen}
        onClose={() => setDetailModalOpen(false)}
        title="申请详情"
        className="max-w-2xl"
      >
        {selectedRequest && (
          <div className="space-y-5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div
                  className={`flex h-12 w-12 items-center justify-center rounded-xl ${
                    selectedRequest.status === 'approved'
                      ? 'bg-race-green/10'
                      : selectedRequest.status === 'rejected'
                      ? 'bg-race-red/10'
                      : 'bg-race-orange/10'
                  }`}
                >
                  {selectedRequest.status === 'approved' ? (
                    <CheckCircle className="h-6 w-6 text-race-green" />
                  ) : selectedRequest.status === 'rejected' ? (
                    <XCircle className="h-6 w-6 text-race-red" />
                  ) : (
                    <Clock className="h-6 w-6 text-race-orange" />
                  )}
                </div>
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-sm font-medium ${
                        STATUS_CONFIG[selectedRequest.status].bgClass
                      } ${STATUS_CONFIG[selectedRequest.status].textClass}`}
                    >
                      <span
                        className={`status-dot ${
                          STATUS_CONFIG[selectedRequest.status].dotClass
                        }`}
                      />
                      {STATUS_CONFIG[selectedRequest.status].label}
                    </span>
                    <span className="text-xs px-2 py-0.5 rounded bg-slate-700/50 text-slate-300">
                      {REQUEST_TYPE_LABELS[selectedRequest.requestType]}
                    </span>
                  </div>
                  <p className="text-sm text-slate-500">
                    申请编号：#{selectedRequest.id.toString().padStart(4, '0')}
                  </p>
                </div>
              </div>
              {selectedRequest.status === 'pending' && (
                <div className="flex gap-2">
                  <button
                    onClick={() => handleApprove(selectedRequest.id)}
                    className="flex items-center gap-1.5 px-4 py-2 rounded-md text-sm bg-race-green/10 text-race-green hover:bg-race-green/20 transition-colors"
                  >
                    <ThumbsUp className="h-4 w-4" />
                    通过
                  </button>
                  <button
                    onClick={() => {
                      setDetailModalOpen(false);
                      handleOpenReject(selectedRequest);
                    }}
                    className="flex items-center gap-1.5 px-4 py-2 rounded-md text-sm bg-race-red/10 text-race-red hover:bg-race-red/20 transition-colors"
                  >
                    <ThumbsDown className="h-4 w-4" />
                    驳回
                  </button>
                </div>
              )}
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="p-4 rounded-lg bg-slate-800/30">
                <p className="text-xs text-slate-500 mb-2">运动员信息</p>
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-slate-700/50">
                    <User className="h-5 w-5 text-slate-400" />
                  </div>
                  <div>
                    <p className="font-medium text-slate-200">
                      {selectedRequest.athlete?.name || '-'}
                    </p>
                    <p className="text-xs text-slate-500">
                      {selectedRequest.athlete?.discipline === 'track'
                        ? '场地赛'
                        : '公路赛'}{' '}
                      · {selectedRequest.athlete?.height}cm
                    </p>
                  </div>
                </div>
              </div>
              <div className="p-4 rounded-lg bg-slate-800/30">
                <p className="text-xs text-slate-500 mb-2">申请原因类型</p>
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-race-orange/10">
                    <AlertTriangle className="h-5 w-5 text-race-orange" />
                  </div>
                  <div>
                    <p className="font-medium text-slate-200">
                      {REASON_TYPE_LABELS[selectedRequest.reasonType]}
                    </p>
                    <p className="text-xs text-slate-500">
                      发起人：{selectedRequest.creator?.name || '-'}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              {selectedRequest.oldBike && (
                <div className="p-4 rounded-lg bg-slate-800/30">
                  <p className="text-xs text-slate-500 mb-2">当前车辆</p>
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-slate-700/50">
                      <Bike className="h-5 w-5 text-slate-400" />
                    </div>
                    <div>
                      <p className="font-mono text-sm text-slate-200">
                        {selectedRequest.oldBike.frameNumber}
                      </p>
                      <p className="text-xs text-slate-500">
                        {selectedRequest.oldBike.weight.toFixed(3)}kg ·{' '}
                        {selectedRequest.oldBike.type === 'track'
                          ? '场地车'
                          : '公路车'}
                      </p>
                    </div>
                  </div>
                </div>
              )}
              <div
                className={`p-4 rounded-lg ${
                  selectedRequest.oldBike
                    ? 'bg-race-green/5 border border-race-green/20'
                    : 'bg-race-green/5 border border-race-green/20 col-span-2'
                }`}
              >
                <p className="text-xs text-race-green/70 mb-2">
                  申请{selectedRequest.requestType === 'borrow' ? '借调' : '替换'}车辆
                </p>
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-race-green/10">
                    <Bike className="h-5 w-5 text-race-green" />
                  </div>
                  <div>
                    <p className="font-mono text-sm text-race-green">
                      {selectedRequest.newBike?.frameNumber || '-'}
                    </p>
                    <p className="text-xs text-race-green/70">
                      {selectedRequest.newBike?.weight.toFixed(3)}kg ·{' '}
                      {selectedRequest.newBike?.type === 'track'
                        ? '场地车'
                        : '公路车'}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <div className="p-4 rounded-lg bg-slate-800/30">
              <p className="text-xs text-slate-500 mb-2 flex items-center gap-2">
                <FileText className="h-4 w-4" />
                申请说明
              </p>
              <p className="text-sm text-slate-300 leading-relaxed">
                {selectedRequest.reason}
              </p>
            </div>

            {selectedRequest.inspection && (
              <div className="p-4 rounded-lg bg-slate-800/30">
                <p className="text-sm text-slate-400 mb-3 flex items-center gap-2">
                  <RefreshCw className="h-4 w-4" />
                  关联检录记录
                  <span className="text-xs px-2 py-0.5 rounded bg-slate-700/50 text-slate-400 ml-auto">
                    {selectedRequest.inspection.status === 'passed'
                      ? '已通过'
                      : selectedRequest.inspection.status === 'rectify'
                      ? '需整改'
                      : '待检'}
                  </span>
                </p>
                <div className="grid grid-cols-5 gap-2 text-xs">
                  <div className="p-2 rounded bg-slate-700/30 text-center">
                    <p className="text-slate-500 mb-1">重量</p>
                    <p
                      className={
                        selectedRequest.inspection.items.weight.pass
                          ? 'text-race-green'
                          : 'text-race-red'
                      }
                    >
                      {selectedRequest.inspection.items.weight.pass
                        ? '通过'
                        : '不通过'}
                    </p>
                  </div>
                  <div className="p-2 rounded bg-slate-700/30 text-center">
                    <p className="text-slate-500 mb-1">尺寸</p>
                    <p
                      className={
                        selectedRequest.inspection.items.dimensions.pass
                          ? 'text-race-green'
                          : 'text-race-red'
                      }
                    >
                      {selectedRequest.inspection.items.dimensions.pass
                        ? '通过'
                        : '不通过'}
                    </p>
                  </div>
                  <div className="p-2 rounded bg-slate-700/30 text-center">
                    <p className="text-slate-500 mb-1">刹车</p>
                    <p
                      className={
                        selectedRequest.inspection.items.brakes.pass
                          ? 'text-race-green'
                          : 'text-race-red'
                      }
                    >
                      {selectedRequest.inspection.items.brakes.pass
                        ? '通过'
                        : '不通过'}
                    </p>
                  </div>
                  <div className="p-2 rounded bg-slate-700/30 text-center">
                    <p className="text-slate-500 mb-1">胎压</p>
                    <p
                      className={
                        selectedRequest.inspection.items.tirePressure.pass
                          ? 'text-race-green'
                          : 'text-race-red'
                      }
                    >
                      {selectedRequest.inspection.items.tirePressure.pass
                        ? '通过'
                        : '不通过'}
                    </p>
                  </div>
                  <div className="p-2 rounded bg-slate-700/30 text-center">
                    <p className="text-slate-500 mb-1">序列号</p>
                    <p
                      className={
                        selectedRequest.inspection.items.serialNumber.pass
                          ? 'text-race-green'
                          : 'text-race-red'
                      }
                    >
                      {selectedRequest.inspection.items.serialNumber.pass
                        ? '通过'
                        : '不通过'}
                    </p>
                  </div>
                </div>
              </div>
            )}

            {selectedRequest.adjustments &&
              selectedRequest.adjustments.length > 0 && (
                <div className="p-4 rounded-lg bg-slate-800/30">
                  <p className="text-sm text-slate-400 mb-3 flex items-center gap-2">
                    <Wrench className="h-4 w-4" />
                    技师调整记录（最近 {selectedRequest.adjustments.length} 条）
                  </p>
                  <div className="space-y-2">
                    {selectedRequest.adjustments.map((adj) => (
                      <div
                        key={adj.id}
                        className="flex items-center justify-between p-2 rounded bg-slate-700/30 text-xs"
                      >
                        <div className="flex items-center gap-2">
                          <span className="px-2 py-0.5 rounded bg-slate-600/50 text-slate-300">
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
                          {adj.adjustedBy} ·{' '}
                          {new Date(adj.adjustedAt).toLocaleDateString('zh-CN')}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

            {selectedRequest.status === 'rejected' &&
              selectedRequest.rejectReason && (
                <div className="p-4 rounded-lg bg-race-red/10 border border-race-red/30">
                  <div className="flex items-start gap-2">
                    <AlertTriangle className="h-5 w-5 text-race-red mt-0.5 shrink-0" />
                    <div>
                      <p className="text-sm text-race-red font-medium mb-1">
                        驳回原因
                      </p>
                      <p className="text-sm text-race-red/80">
                        {selectedRequest.rejectReason}
                      </p>
                      {selectedRequest.reviewer && (
                        <p className="text-xs text-race-red/60 mt-2">
                          审批人：{selectedRequest.reviewer.name} ·{' '}
                          {selectedRequest.reviewedAt &&
                            new Date(
                              selectedRequest.reviewedAt
                            ).toLocaleString('zh-CN')}
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              )}

            <div className="pt-2 text-xs text-slate-500 flex items-center justify-between">
              <span>申请时间：{new Date(selectedRequest.createdAt).toLocaleString('zh-CN')}</span>
              {selectedRequest.reviewer && selectedRequest.status !== 'pending' && (
                <span>
                  审批时间：
                  {selectedRequest.reviewedAt &&
                    new Date(selectedRequest.reviewedAt).toLocaleString('zh-CN')}
                </span>
              )}
            </div>
          </div>
        )}
      </Modal>

      <Modal
        isOpen={rejectModalOpen}
        onClose={() => setRejectModalOpen(false)}
        title="驳回申请"
      >
        <div className="space-y-4">
          <div className="p-3 rounded-lg bg-race-red/10 border border-race-red/30">
            <p className="text-sm text-race-red">
              确定要驳回此申请吗？驳回后需要填写原因，教练会收到通知。
            </p>
          </div>

          <div>
            <label className="label-text block mb-1.5">驳回原因</label>
            <textarea
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              className="input-field min-h-[120px] resize-none"
              placeholder="请详细说明驳回原因..."
              required
            />
          </div>

          <div className="flex gap-3 pt-2">
            <button
              onClick={() => setRejectModalOpen(false)}
              className="btn-secondary flex-1"
            >
              取消
            </button>
            <button
              onClick={handleReject}
              className="btn-primary flex-1 bg-race-red/90 hover:bg-race-red"
              style={{
                background: 'linear-gradient(135deg, #dc2626, #b91c1c)',
              }}
            >
              确认驳回
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
