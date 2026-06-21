import axios from "axios";
import type {
  User,
  Athlete,
  Bike,
  Inspection,
  InspectionItems,
  AdjustmentHistory,
  StatsPassRate,
  RectifyCountItem,
  LoginRequest,
  LoginResponse,
  EquipmentRequest,
  AthleteBikeChangeCount,
} from "../../shared/types";

const API_BASE = "/api";

const api = axios.create({
  baseURL: API_BASE,
  timeout: 10000,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem("token");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export const authApi = {
  login: (data: LoginRequest) =>
    api.post<LoginResponse>("/auth/login", data).then((r) => r.data),
};

export const athleteApi = {
  getAll: () => api.get<Athlete[]>("/athletes").then((r) => r.data),
  getOne: (id: number) =>
    api.get<Athlete>(`/athletes/${id}`).then((r) => r.data),
  create: (data: Omit<Athlete, "id" | "createdAt">) =>
    api.post<Athlete>("/athletes", data).then((r) => r.data),
  update: (id: number, data: Partial<Athlete>) =>
    api.put<Athlete>(`/athletes/${id}`, data).then((r) => r.data),
  remove: (id: number) => api.delete(`/athletes/${id}`).then((r) => r.data),
};

export const bikeApi = {
  getAll: () => api.get<Bike[]>("/bikes").then((r) => r.data),
  getOne: (id: number) => api.get<Bike>(`/bikes/${id}`).then((r) => r.data),
  create: (data: Omit<Bike, "id" | "createdAt">) =>
    api.post<Bike>("/bikes", data).then((r) => r.data),
  update: (id: number, data: Partial<Bike>) =>
    api.put<Bike>(`/bikes/${id}`, data).then((r) => r.data),
  assign: (id: number, athleteId: number | null, adjustedBy: string) =>
    api
      .post<Bike>(`/bikes/${id}/assign`, { athleteId, adjustedBy })
      .then((r) => r.data),
  remove: (id: number) => api.delete(`/bikes/${id}`).then((r) => r.data),
};

export const inspectionApi = {
  getAll: (status?: string) =>
    api
      .get<
        Inspection[]
      >("/inspections", { params: status ? { status } : undefined })
      .then((r) => r.data),
  getOne: (id: number) =>
    api.get<Inspection>(`/inspections/${id}`).then((r) => r.data),
  getRules: () => api.get("/inspections/rules").then((r) => r.data),
  create: (data: { bikeId: number; athleteId: number }) =>
    api.post<Inspection>("/inspections", data).then((r) => r.data),
  update: (id: number, items: InspectionItems) =>
    api.put<Inspection>(`/inspections/${id}`, { items }).then((r) => r.data),
  rectify: (id: number, notes: string, adjustedBy: string) =>
    api
      .post<Inspection>(`/inspections/${id}/rectify`, { notes, adjustedBy })
      .then((r) => r.data),
};

export const statsApi = {
  getPassRate: () =>
    api.get<StatsPassRate>("/stats/pass-rate").then((r) => r.data),
  getRectifyCount: () =>
    api.get<RectifyCountItem[]>("/stats/rectify-count").then((r) => r.data),
  getAdjustHistory: (athleteId?: number) =>
    api
      .get<
        AdjustmentHistory[]
      >(athleteId ? `/stats/adjust-history/${athleteId}` : "/stats/adjust-history")
      .then((r) => r.data),
  getBikeChangeCount: () =>
    api
      .get<AthleteBikeChangeCount[]>("/stats/bike-change-count")
      .then((r) => r.data),
};

export const equipmentRequestApi = {
  getAll: (params?: { status?: string; athleteId?: number }) =>
    api
      .get<EquipmentRequest[]>("/equipment-requests", { params })
      .then((r) => r.data),
  getOne: (id: number) =>
    api.get<EquipmentRequest>(`/equipment-requests/${id}`).then((r) => r.data),
  create: (data: {
    athleteId: number;
    oldBikeId?: number | null;
    newBikeId: number;
    requestType: "borrow" | "replace";
    reasonType: "project_change" | "injury" | "inspection_fail" | "other";
    reason: string;
    createdBy: number;
  }) =>
    api.post<EquipmentRequest>("/equipment-requests", data).then((r) => r.data),
  approve: (id: number, reviewedBy?: number) =>
    api
      .put<EquipmentRequest>(`/equipment-requests/${id}/approve`, {
        reviewedBy,
      })
      .then((r) => r.data),
  reject: (id: number, rejectReason: string, reviewedBy?: number) =>
    api
      .put<EquipmentRequest>(`/equipment-requests/${id}/reject`, {
        rejectReason,
        reviewedBy,
      })
      .then((r) => r.data),
};

export {
  User,
  Athlete,
  Bike,
  Inspection,
  InspectionItems,
  AdjustmentHistory,
  StatsPassRate,
  RectifyCountItem,
  EquipmentRequest,
  AthleteBikeChangeCount,
};
