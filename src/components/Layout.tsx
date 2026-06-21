import { NavLink, useNavigate, Link } from "react-router-dom";
import {
  Gauge,
  Users,
  GitBranch,
  Wrench,
  Bike,
  ClipboardCheck,
  BarChart3,
  LogOut,
  User,
  Zap,
  RefreshCw,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useAuthStore } from "@/store/auth";
import type { UserRole } from "../../shared/types";

interface LayoutProps {
  children: React.ReactNode;
}

interface NavItem {
  to: string;
  label: string;
  icon: React.ElementType;
  roles: UserRole[];
}

const coachNavItems: NavItem[] = [
  { to: "/coach/dashboard", label: "仪表盘", icon: Gauge, roles: ["coach"] },
  { to: "/coach/athletes", label: "运动员管理", icon: Users, roles: ["coach"] },
  {
    to: "/coach/matching",
    label: "人车匹配",
    icon: GitBranch,
    roles: ["coach"],
  },
  {
    to: "/coach/equipment-requests",
    label: "器材替换申请",
    icon: RefreshCw,
    roles: ["coach"],
  },
];

const techNavItems: NavItem[] = [
  {
    to: "/tech/dashboard",
    label: "检录工作台",
    icon: ClipboardCheck,
    roles: ["technician"],
  },
  { to: "/tech/bikes", label: "车辆管理", icon: Bike, roles: ["technician"] },
  {
    to: "/tech/equipment-requests",
    label: "替换申请审批",
    icon: RefreshCw,
    roles: ["technician"],
  },
];

const commonNavItems: NavItem[] = [
  {
    to: "/stats",
    label: "统计分析",
    icon: BarChart3,
    roles: ["coach", "technician"],
  },
];

export function Layout({ children }: LayoutProps) {
  const { user, logout } = useAuthStore();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  if (!user) return null;

  const navItems = [
    ...(user.role === "coach" ? coachNavItems : techNavItems),
    ...commonNavItems,
  ];

  const visibleItems = navItems.filter((item) =>
    item.roles.includes(user!.role),
  );

  return (
    <div className="flex h-screen overflow-hidden">
      <aside className="flex w-64 flex-col border-r border-slate-800 bg-slate-950/80 backdrop-blur-xl">
        <Link
          to={user.role === "coach" ? "/coach/dashboard" : "/tech/dashboard"}
          className="flex items-center gap-3 border-b border-slate-800 px-5 py-4"
        >
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-gradient-to-br from-race-green to-race-blue">
            <Zap className="h-5 w-5 text-white" />
          </div>
          <div>
            <h1 className="font-display text-lg font-bold text-slate-100">
              RACEFIT
            </h1>
            <p className="text-xs text-slate-500">竞技器材适配系统</p>
          </div>
        </Link>

        <nav className="flex-1 space-y-1 px-3 py-4">
          {visibleItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  cn(
                    "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-all duration-200",
                    isActive
                      ? "bg-race-green/10 text-race-green"
                      : "text-slate-400 hover:bg-slate-800/50 hover:text-slate-200",
                  )
                }
              >
                <Icon className="h-4 w-4" />
                {item.label}
              </NavLink>
            );
          })}
        </nav>

        <div className="border-t border-slate-800 p-4">
          <div className="flex items-center gap-3 rounded-lg p-3 bg-slate-800/30">
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-slate-700">
              <User className="h-4 w-4 text-slate-300" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="truncate text-sm font-medium text-slate-200">
                {user.name}
              </p>
              <p className="truncate text-xs text-slate-500">
                {user.role === "coach" ? "教练" : "技师"}
              </p>
            </div>
            <button
              onClick={handleLogout}
              className="rounded-md p-1.5 text-slate-400 hover:bg-slate-700 hover:text-slate-200 transition-colors"
              title="退出登录"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </aside>

      <main className="flex-1 overflow-y-auto">
        <div className="min-h-full">{children}</div>
      </main>
    </div>
  );
}
