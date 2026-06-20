import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Zap, User, Lock, Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import { authApi } from '@/lib/api';
import { useAuthStore } from '@/store/auth';
import type { UserRole } from '../../shared/types';

type RoleTab = 'coach' | 'technician';

export function Login() {
  const [role, setRole] = useState<RoleTab>('coach');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const { login } = useAuthStore();
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      const response = await authApi.login({ username, password });
      
      if (response.user.role !== role) {
        setError(`该账号不是${role === 'coach' ? '教练' : '技师'}账号`);
        setLoading(false);
        return;
      }

      login(response.user, response.token);
      navigate(role === 'coach' ? '/coach/dashboard' : '/tech/dashboard');
    } catch (err: any) {
      setError(err.response?.data?.error || '登录失败，请检查账号密码');
    } finally {
      setLoading(false);
    }
  };

  const roleTabs: { key: RoleTab; label: string; hint: string }[] = [
    { key: 'coach', label: '教练', hint: 'coach01 / coach123' },
    { key: 'technician', label: '技师', hint: 'tech01 / tech123' },
  ];

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_20%,rgba(16,185,129,0.15),transparent_50%),radial-gradient(circle_at_70%_80%,rgba(59,130,246,0.1),transparent_50%)]" />
      
      <div className="absolute inset-0 overflow-hidden">
        <div className="absolute inset-0 bg-grid-pattern bg-grid opacity-30" />
        <div className="absolute left-1/2 top-1/2 h-[600px] w-[600px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-race-green/5 blur-3xl" />
      </div>

      <div className="relative w-full max-w-md px-4 animate-fade-in-up">
        <div className="text-center mb-8">
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-race-green to-race-blue shadow-lg shadow-race-green/20">
            <Zap className="h-8 w-8 text-white" />
          </div>
          <h1 className="font-display text-3xl font-bold text-slate-100 mb-2">RACEFIT</h1>
          <p className="text-slate-400">竞技赛场，差一克都不行</p>
        </div>

        <div className="metal-card precision-border-glow">
          <div className="flex mb-6 bg-slate-800/50 rounded-lg p-1">
            {roleTabs.map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => {
                  setRole(tab.key);
                  setError('');
                  setUsername(tab.key === 'coach' ? 'coach01' : 'tech01');
                  setPassword(tab.key === 'coach' ? 'coach123' : 'tech123');
                }}
                className={cn(
                  'flex-1 py-2.5 rounded-md text-sm font-medium transition-all duration-200',
                  role === tab.key
                    ? 'bg-slate-700 text-slate-100 shadow-sm'
                    : 'text-slate-400 hover:text-slate-200'
                )}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="text-center text-xs text-slate-500 mb-5">
            测试账号：{roleTabs.find((t) => t.key === role)?.hint}
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="label-text block mb-1.5">账号</label>
              <div className="relative">
                <User className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500" />
                <input
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="input-field pl-9"
                  placeholder="输入账号"
                  required
                />
              </div>
            </div>

            <div>
              <label className="label-text block mb-1.5">密码</label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500" />
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="input-field pl-9"
                  placeholder="输入密码"
                  required
                />
              </div>
            </div>

            {error && (
              <div className="rounded-md bg-race-red/10 border border-race-red/30 px-3 py-2 text-sm text-race-redLight">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="btn-primary w-full flex items-center justify-center gap-2 h-11"
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  登录中...
                </>
              ) : (
                `登录${role === 'coach' ? '教练' : '技师'}系统`
              )}
            </button>
          </form>
        </div>

        <div className="mt-6 text-center text-xs text-slate-600">
          &copy; 2024 RACEFIT 竞技器材适配系统 | 精度决定成绩
        </div>
      </div>
    </div>
  );
}
