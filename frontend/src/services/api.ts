import axios from "axios";

import type { Farm, FarmInput, MeterReading, Summary, UploadResult } from "@/types";

const http = axios.create({ baseURL: import.meta.env.VITE_API_URL ?? "http://localhost:8000" });

/** Turn any failed request into a sentence that can be shown to the user. */
export function errorMessage(error: unknown): string {
  if (axios.isAxiosError(error)) {
    if (!error.response) return "Cannot reach the server. Check that the backend is running on port 8000.";
    const detail = error.response.data?.detail;
    if (typeof detail === "string") return detail;
    return `Request failed (HTTP ${error.response.status})`;
  }
  return "Something went wrong. Please try again.";
}

export const api = {
  listFarms: (crop?: string) =>
    http.get<Farm[]>("/farms", { params: crop ? { crop } : undefined }).then((r) => r.data),
  getFarm: (id: number) => http.get<Farm>(`/farms/${id}`).then((r) => r.data),
  createFarm: (payload: FarmInput) => http.post<Farm>("/farms", payload).then((r) => r.data),
  listReadings: (id: number, from?: string, to?: string) =>
    http
      .get<MeterReading[]>(`/farms/${id}/readings`, { params: { from: from || undefined, to: to || undefined } })
      .then((r) => r.data),
  addReading: (id: number, payload: { reading_date: string; volume_m3: number }) =>
    http.post<MeterReading>(`/farms/${id}/readings`, payload).then((r) => r.data),
  uploadReadings: (id: number, file: File) => {
    const form = new FormData();
    form.append("file", file);
    return http.post<UploadResult>(`/farms/${id}/readings/upload`, form).then((r) => r.data);
  },
  getSummary: (id: number) => http.get<Summary>(`/farms/${id}/summary`).then((r) => r.data),
};
