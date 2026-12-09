import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export const formatNumber = (value: number | null | undefined, digits = 1) =>
  value === null || value === undefined
    ? "—"
    : value.toLocaleString("en-IN", { maximumFractionDigits: digits, minimumFractionDigits: 0 });

export const todayISO = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};
