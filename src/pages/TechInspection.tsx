import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Scale,
  Ruler,
  CircleDot,
  Gauge,
  Hash,
  CheckCircle,
  XCircle,
  AlertTriangle,
  RefreshCw,
} from 'lucide-react';
import { inspectionApi } from '@/lib/api';
import { useAuthStore } from '@/store/auth';
import type { Inspection, InspectionItems } from '../../shared/types';

export function TechInspection() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user } = useAuthStore();
  const [inspection, setInspection] = useState<Inspection | null>(null);
  const [loading, setLoading] = useState(true);
  const [items, setItems] = useState<InspectionItems | null>(null);
  const [showRectifyModal, setShowRectifyModal] = useState(false);
  const [rectifyNotes, setRectifyNotes] = useState('');

  useEffect(() => {
    const loadData = async () => {
      if (!id) return;
      setLoading(true);
      try {
        const data = await inspectionApi.getOne(Number(id));
        setInspection(data);
        setItems(data.items);
      } finally {
        setLoading(false);
      }
    };
    loadData();
  }, [id]);

  const handleSave = async () => {
    if (!items || !id) return;
    try {
      const updated = await inspectionApi.update(Number(id), items);
      setInspection(updated);
      alert('检查结果已保存');
    } catch (err) {
      alert('保存失败');
    }
  };

  const handleRectify = async () => {
    if (!id || !user) return;
    try {
      await inspectionApi.rectify(Number(id), rectifyNotes, user.name);
      setShowRectifyModal(false);
      setRectifyNotes('');
      const updated = await inspectionApi.getOne(Number(id));
      setInspection(updated);
      setItems(updated.items);
      alert('整改单已提交，可重新检查');
    } catch (err) {
      alert('提交失败');
    }
  };

  const updateItem = (
    key: keyof InspectionItems,
    updates: Partial<InspectionItems[keyof InspectionItems]>
  ) => {
    if (!items) return;
    setItems({
      ...items,
      [key]: { ...items[key], ...updates },
    });
  };

  if (loading || !inspection || !items) {
    return (
      <div className="flex h-full items-center justify-center">
        <div className="text-slate-400">加载中...</div>
      </div>
    );
  }

  const checkItems = [
    {
      key: 'weight' as const,
      icon: Scale,
      title: '重量检查',
      description: '车辆重量是否符合赛事规定',
      valueField: 'value',
      valueLabel: '实测重量',
      valueUnit: 'kg',
      step: '0.001',
    },
    {
      key: 'dimensions' as const,
      icon: Ruler,
      title: '尺寸检查',
      description: '车架几何尺寸是否合规',
    },
    {
      key: 'brakes' as const,
      icon: CircleDot,
      title: '刹车检查',
      description: '刹车系统制动力是否达标',
    },
    {
      key: 'tirePressure' as const,
      icon: Gauge,
      title: '轮胎压力',
      description: '前后轮胎压是否符合标准',
      hasDualValues: true,
      frontLabel: '前轮压力',
      rearLabel: '后轮压力',
      valueUnit: 'bar',
      step: '0.1',
    },
    {
      key: 'serialNumber' as const,
      icon: Hash,
      title: '编号一致性',
      description: '车架编号与登记是否一致',
    },
  ];

  const allPassed =
    items.weight.pass &&
    items.dimensions.pass &&
    items.brakes.pass &&
    items.tirePressure.pass &&
    items.serialNumber.pass;

  return (
    <div className="p-8">
      <div className="flex items-center gap-4 mb-6">
        <button
          onClick={() => navigate('/tech/dashboard')}
          className="flex items-center gap-2 text-slate-400 hover:text-slate-200 transition-colors"
        >
          <ArrowLeft className="h-4 w-4" />
          返回工作台
        </button>
      </div>

      <div className="flex items-start justify-between mb-8">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-100 mb-2">
            赛前检录详情
          </h1>
          <p className="text-slate-400 text-sm">
            运动员: <span className="text-slate-200">{inspection.athlete?.name}</span>
            <span className="mx-2">·</span>
            车辆: <span className="font-mono text-slate-200">{inspection.bike?.frameNumber}</span>
            <span className="mx-2">·</span>
            重量: <span className="font-mono text-slate-200">{inspection.bike?.weight.toFixed(3)} kg</span>
          </p>
        </div>
        <div className="flex items-center gap-3">
          {inspection.rectifyCount > 0 && (
            <div className="flex items-center gap-2 text-sm text-race-orange">
              <RefreshCw className="h-4 w-4" />
              已整改 {inspection.rectifyCount} 次
            </div>
          )}
          {inspection.status === 'rectify' && (
            <button
              onClick={() => setShowRectifyModal(true)}
              className="btn-danger flex items-center gap-2"
            >
              <RefreshCw className="h-4 w-4" />
              提交整改
            </button>
          )}
          <button onClick={handleSave} className="btn-primary flex items-center gap-2">
            <CheckCircle className="h-4 w-4" />
            保存检查结果
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {checkItems.map((check, idx) => {
          const Icon = check.icon;
          const item = items[check.key];
          const isPass = item.pass;

          return (
            <div
              key={check.key}
              className={`metal-card ${
                isPass ? 'border-race-green/30' : ''
              }`}
              style={{ animationDelay: `${0.05 * idx}s` }}
            >
              <div className="flex items-start justify-between mb-4">
                <div className="flex items-start gap-3">
                  <div
                    className={`flex h-11 w-11 items-center justify-center rounded-xl ${
                      isPass ? 'bg-race-green/10 text-race-green' : 'bg-slate-700/50 text-slate-400'
                    }`}
                  >
                    <Icon className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-slate-100">{check.title}</h3>
                    <p className="text-sm text-slate-500">{check.description}</p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => updateItem(check.key, { pass: true })}
                    className={`p-2 rounded-md transition-colors ${
                      isPass
                        ? 'bg-race-green/20 text-race-green'
                        : 'bg-slate-700/50 text-slate-500 hover:bg-race-green/10 hover:text-race-green'
                    }`}
                  >
                    <CheckCircle className="h-5 w-5" />
                  </button>
                  <button
                    onClick={() => updateItem(check.key, { pass: false })}
                    className={`p-2 rounded-md transition-colors ${
                      !isPass
                        ? 'bg-race-red/20 text-race-red'
                        : 'bg-slate-700/50 text-slate-500 hover:bg-race-red/10 hover:text-race-red'
                    }`}
                  >
                    <XCircle className="h-5 w-5" />
                  </button>
                </div>
              </div>

              {check.key === 'weight' && (
                <div className="mb-3">
                  <label className="label-text block mb-1.5">{check.valueLabel} (kg)</label>
                  <input
                    type="number"
                    step={check.step}
                    value={(item as any).value ?? ''}
                    onChange={(e) =>
                      updateItem(check.key, { value: e.target.value ? parseFloat(e.target.value) : null })
                    }
                    className="input-field font-mono"
                    placeholder="6.798"
                  />
                </div>
              )}

              {check.key === 'tirePressure' && (
                <div className="grid grid-cols-2 gap-3 mb-3">
                  <div>
                    <label className="label-text block mb-1.5">{check.frontLabel} (bar)</label>
                    <input
                      type="number"
                      step={check.step}
                      value={(item as any).front ?? ''}
                      onChange={(e) =>
                        updateItem(check.key, {
                          front: e.target.value ? parseFloat(e.target.value) : null,
                        })
                      }
                      className="input-field font-mono"
                      placeholder="9.5"
                    />
                  </div>
                  <div>
                    <label className="label-text block mb-1.5">{check.rearLabel} (bar)</label>
                    <input
                      type="number"
                      step={check.step}
                      value={(item as any).rear ?? ''}
                      onChange={(e) =>
                        updateItem(check.key, {
                          rear: e.target.value ? parseFloat(e.target.value) : null,
                        })
                      }
                      className="input-field font-mono"
                      placeholder="9.5"
                    />
                  </div>
                </div>
              )}

              <div>
                <label className="label-text block mb-1.5">检查备注</label>
                <input
                  type="text"
                  value={item.note ?? ''}
                  onChange={(e) => updateItem(check.key, { note: e.target.value })}
                  className="input-field"
                  placeholder={isPass ? '合格' : '请输入不合格原因'}
                />
              </div>

              {!isPass && item.note && (
                <div className="mt-3 flex items-center gap-2 p-3 rounded-lg bg-race-red/10 border border-race-red/20">
                  <AlertTriangle className="h-4 w-4 text-race-red flex-shrink-0" />
                  <span className="text-sm text-race-redLight">{item.note}</span>
                </div>
              )}
            </div>
          );
        })}
      </div>

      <div className="mt-6 metal-card">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="font-display text-lg font-semibold text-slate-100 mb-1">
              检查结果
            </h3>
            <p className="text-sm text-slate-500">
              {allPassed
                ? '所有检查项已通过，器材符合赛事标准'
                : '存在未通过检查项，请整改后复检'}
            </p>
          </div>
          <div
            className={`flex items-center gap-2 px-4 py-2 rounded-lg font-medium ${
              allPassed
                ? 'bg-race-green/10 text-race-green border border-race-green/30'
                : 'bg-race-red/10 text-race-red border border-race-red/30'
            }`}
          >
            {allPassed ? (
              <CheckCircle className="h-5 w-5" />
            ) : (
              <AlertTriangle className="h-5 w-5" />
            )}
            {allPassed ? '全部通过' : '待整改'}
          </div>
        </div>
      </div>

      {showRectifyModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-black/60 backdrop-blur-sm"
            onClick={() => setShowRectifyModal(false)}
          />
          <div className="relative z-10 w-full max-w-md rounded-lg metal-card">
            <div className="flex items-center justify-between border-b border-slate-700/50 px-5 py-4">
              <h3 className="font-display text-lg font-semibold text-slate-100">
                提交整改
              </h3>
              <button
                onClick={() => setShowRectifyModal(false)}
                className="text-slate-400 hover:text-slate-200"
              >
                ✕
              </button>
            </div>
            <div className="p-5 space-y-4">
              <div>
                <label className="label-text block mb-1.5">整改说明</label>
                <textarea
                  value={rectifyNotes}
                  onChange={(e) => setRectifyNotes(e.target.value)}
                  className="input-field min-h-[100px] resize-none"
                  placeholder="请说明整改内容..."
                  required
                />
              </div>
              <div className="flex gap-3">
                <button
                  onClick={() => setShowRectifyModal(false)}
                  className="btn-secondary flex-1"
                >
                  取消
                </button>
                <button
                  onClick={handleRectify}
                  className="btn-primary flex-1"
                  disabled={!rectifyNotes.trim()}
                >
                  提交整改
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
