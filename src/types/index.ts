export type { ScanResult } from "@/lib/overpass";

export type DashboardStats = {
  totalProspects: number;
  pipelineValue: number;
  revenueThisMonth: number;
  followUpsToday: number;
  closingRate: number;
  prospectsByStatus: Record<string, number>;
};
