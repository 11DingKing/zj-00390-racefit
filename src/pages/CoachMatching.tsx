import { useEffect, useState } from 'react';
import { Bike, User, GitBranch, ArrowRight } from 'lucide-react';
import { athleteApi, bikeApi } from '@/lib/api';
import type { Athlete, Bike as BikeType } from '../../shared/types';
import {
  getMatchedBikes,
  getUnmatchedBikes,
  getAthleteBike,
  DISCIPLINE_LABELS,
} from '../../shared/rules';

export function CoachMatching() {
  const [athletes, setAthletes] = useState<(Athlete & { bike?: BikeType })[]>([]);
  const [bikes, setBikes] = useState<BikeType[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadData = async () => {
      try {
        const [athletesData, bikesData] = await Promise.all([
          athleteApi.getAll(),
          bikeApi.getAll(),
        ]);

        const athletesWithBikes = athletesData.map((a) => ({
          ...a,
          bike: getAthleteBike(a, bikesData),
        }));

        setAthletes(athletesWithBikes);
        setBikes(bikesData);
      } finally {
        setLoading(false);
      }
    };
    loadData();
  }, []);

  const matchedBikes = getMatchedBikes(bikes);
  const unmatchedBikes = getUnmatchedBikes(bikes);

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
        <h1 className="font-display text-2xl font-bold text-slate-100 mb-2">人车匹配关系</h1>
        <p className="text-slate-400 text-sm">查看运动员与车辆的适配匹配情况</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 mb-8">
        <div className="metal-card">
          <p className="label-text mb-2">运动员总数</p>
          <p className="value-text text-3xl font-bold">{athletes.length}</p>
          <div className="h-0.5 scale-line mt-3" />
        </div>
        <div className="metal-card">
          <p className="label-text mb-2">已匹配车辆</p>
          <p className="value-text text-3xl font-bold text-race-green">
            {matchedBikes.length}
          </p>
          <div className="h-0.5 scale-line mt-3" />
        </div>
        <div className="metal-card">
          <p className="label-text mb-2">待分配车辆</p>
          <p className="value-text text-3xl font-bold text-race-orange">
            {unmatchedBikes.length}
          </p>
          <div className="h-0.5 scale-line mt-3" />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="metal-card">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display text-lg font-semibold text-slate-100">
              匹配关系
            </h2>
            <span className="text-xs text-slate-500">
              {matchedBikes.length} / {athletes.length} 已匹配
            </span>
          </div>

          <div className="space-y-3 max-h-[500px] overflow-y-auto pr-2 animate-stagger">
            {athletes.map((athlete, idx) => (
              <div
                key={athlete.id}
                className="relative p-4 rounded-lg bg-slate-800/30 border border-slate-700/30"
                style={{ animationDelay: `${0.05 * idx}s` }}
              >
                <div className="flex items-center gap-4">
                  <div className="flex items-center gap-3 flex-1">
                    <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-slate-700/50">
                      <User className="h-5 w-5 text-slate-400" />
                    </div>
                    <div className="flex-1">
                      <p className="font-medium text-slate-200">{athlete.name}</p>
                      <p className="text-xs text-slate-500">
                        {DISCIPLINE_LABELS[athlete.discipline]} · {athlete.height}cm
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center justify-center px-3">
                    <div className="flex items-center gap-2">
                      <GitBranch className="h-4 w-4 text-slate-600" />
                      <ArrowRight className="h-4 w-4 text-slate-600" />
                    </div>
                  </div>

                  <div className="flex items-center gap-3 flex-1 justify-end">
                    {athlete.bike ? (
                      <>
                        <div className="flex-1 text-right">
                          <p className="font-mono text-sm text-slate-200">
                            {athlete.bike.frameNumber}
                          </p>
                          <p className="text-xs text-race-green">
                            {athlete.bike.weight.toFixed(3)} kg
                          </p>
                        </div>
                        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-race-green/10">
                          <Bike className="h-5 w-5 text-race-green" />
                        </div>
                      </>
                    ) : (
                      <>
                        <div className="flex-1 text-right">
                          <p className="text-sm text-slate-500">待分配</p>
                          <p className="text-xs text-slate-600">请技师分配</p>
                        </div>
                        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-slate-700/30">
                          <Bike className="h-5 w-5 text-slate-600" />
                        </div>
                      </>
                    )}
                  </div>
                </div>

                {athlete.bike && (
                  <div className="mt-4 pt-4 border-t border-slate-700/30 grid grid-cols-3 gap-3">
                    <div>
                      <p className="label-text mb-1">几何参数</p>
                      <p className="value-text text-xs">
                        Stack {athlete.bike.geometry.stack} / Reach{' '}
                        {athlete.bike.geometry.reach}mm
                      </p>
                    </div>
                    <div>
                      <p className="label-text mb-1">轮组</p>
                      <p className="value-text text-xs">
                        {athlete.bike.wheelset}
                      </p>
                    </div>
                    <div>
                      <p className="label-text mb-1">座高</p>
                      <p className="value-text text-xs">
                        {athlete.bike.seatHeight} mm
                      </p>
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>

        <div className="metal-card">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display text-lg font-semibold text-slate-100">
              待分配车辆
            </h2>
            <span className="text-xs text-slate-500">
              共 {unmatchedBikes.length} 辆
            </span>
          </div>

          <div className="space-y-3 max-h-[500px] overflow-y-auto pr-2 animate-stagger">
            {unmatchedBikes.length > 0 ? (
              unmatchedBikes.map((bike, idx) => (
                <div
                  key={bike.id}
                  className="p-4 rounded-lg bg-slate-800/30 border border-slate-700/30"
                  style={{ animationDelay: `${0.05 * idx}s` }}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-race-orange/10">
                        <Bike className="h-5 w-5 text-race-orange" />
                      </div>
                      <div>
                        <p className="font-mono text-sm text-slate-200">{bike.frameNumber}</p>
                        <p className="text-xs text-slate-500">
                          {bike.type === 'track' ? '场地车' : '公路车'} ·{' '}
                          {bike.weight.toFixed(3)}kg
                        </p>
                      </div>
                    </div>
                    <span className="text-xs text-race-orange bg-race-orange/10 px-2 py-1 rounded">
                      待分配
                    </span>
                  </div>
                </div>
              ))
            ) : (
              <div className="text-center py-8 text-slate-500">
                <Bike className="h-12 w-12 mx-auto mb-3 opacity-30" />
                <p>所有车辆已分配完成</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
