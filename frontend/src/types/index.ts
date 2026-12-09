export type IrrigationType = "flood" | "drip" | "sprinkler";

export interface Farm {
  id: number;
  name: string;
  owner_name: string;
  area_hectares: number;
  crop: string;
  irrigation_type: IrrigationType;
  automation_installed_on: string;
}

export type FarmInput = Omit<Farm, "id">;

export interface MeterReading {
  id: number;
  farm_id: number;
  reading_date: string;
  volume_m3: number;
  source: "manual" | "csv";
  is_flagged: boolean;
  flag_reason: string | null;
}

export interface RejectedRow {
  row: number;
  reason: string;
}

export interface UploadResult {
  saved: number;
  flagged: number;
  rejected: RejectedRow[];
}

export interface Summary {
  status: "ok" | "insufficient_data";
  baseline_count: number;
  post_count: number;
  baseline_daily: number | null;
  post_daily: number | null;
  reduction_percent: number | null;
  water_saved_m3: number | null;
  credits: number | null;
}
