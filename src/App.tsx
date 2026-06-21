import {
  BrowserRouter as Router,
  Routes,
  Route,
  Navigate,
  useNavigate,
  useLocation,
} from "react-router-dom";
import { useEffect } from "react";
import { Layout } from "@/components/Layout";
import { Login } from "@/pages/Login";
import { CoachDashboard } from "@/pages/CoachDashboard";
import { CoachAthletes } from "@/pages/CoachAthletes";
import { CoachMatching } from "@/pages/CoachMatching";
import { CoachEquipmentRequests } from "@/pages/CoachEquipmentRequests";
import { TechDashboard } from "@/pages/TechDashboard";
import { TechBikes } from "@/pages/TechBikes";
import { TechInspection } from "@/pages/TechInspection";
import { TechEquipmentRequests } from "@/pages/TechEquipmentRequests";
import { Stats } from "@/pages/Stats";
import { useAuthStore } from "@/store/auth";
import type { UserRole } from "../shared/types";

interface ProtectedRouteProps {
  children: React.ReactNode;
  roles?: UserRole[];
}

function ProtectedRoute({ children, roles }: ProtectedRouteProps) {
  const { user, hasRole } = useAuthStore();
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    if (!user) {
      navigate("/login", { state: { from: location } });
    } else if (roles && !hasRole(roles)) {
      const defaultPath =
        user.role === "coach" ? "/coach/dashboard" : "/tech/dashboard";
      navigate(defaultPath);
    }
  }, [user, roles, hasRole, navigate, location]);

  if (!user) return null;
  if (roles && !hasRole(roles)) return null;

  return <Layout>{children}</Layout>;
}

function AppRoutes() {
  const { user } = useAuthStore();

  return (
    <Routes>
      <Route
        path="/login"
        element={user ? <Navigate to="/" replace /> : <Login />}
      />

      <Route
        path="/coach/dashboard"
        element={
          <ProtectedRoute roles={["coach"]}>
            <CoachDashboard />
          </ProtectedRoute>
        }
      />
      <Route
        path="/coach/athletes"
        element={
          <ProtectedRoute roles={["coach"]}>
            <CoachAthletes />
          </ProtectedRoute>
        }
      />
      <Route
        path="/coach/matching"
        element={
          <ProtectedRoute roles={["coach"]}>
            <CoachMatching />
          </ProtectedRoute>
        }
      />
      <Route
        path="/coach/equipment-requests"
        element={
          <ProtectedRoute roles={["coach"]}>
            <CoachEquipmentRequests />
          </ProtectedRoute>
        }
      />

      <Route
        path="/tech/dashboard"
        element={
          <ProtectedRoute roles={["technician"]}>
            <TechDashboard />
          </ProtectedRoute>
        }
      />
      <Route
        path="/tech/bikes"
        element={
          <ProtectedRoute roles={["technician"]}>
            <TechBikes />
          </ProtectedRoute>
        }
      />
      <Route
        path="/tech/inspection/:id"
        element={
          <ProtectedRoute roles={["technician"]}>
            <TechInspection />
          </ProtectedRoute>
        }
      />
      <Route
        path="/tech/equipment-requests"
        element={
          <ProtectedRoute roles={["technician"]}>
            <TechEquipmentRequests />
          </ProtectedRoute>
        }
      />

      <Route
        path="/stats"
        element={
          <ProtectedRoute roles={["coach", "technician"]}>
            <Stats />
          </ProtectedRoute>
        }
      />

      <Route
        path="/"
        element={
          <ProtectedRoute>
            <Navigate
              to={
                user?.role === "coach" ? "/coach/dashboard" : "/tech/dashboard"
              }
              replace
            />
          </ProtectedRoute>
        }
      />

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default function App() {
  return (
    <Router>
      <AppRoutes />
    </Router>
  );
}
