import { CartesianGrid, Line, LineChart, ReferenceLine, XAxis, YAxis } from "recharts";

import { ChartContainer, ChartTooltip, ChartTooltipFrame, type ChartConfig } from "@/components/ui/chart";
import type { MeterReading } from "@/types";

const config: ChartConfig = {
  normal: { label: "Daily volume", color: "hsl(142 64% 28%)" },
  flagged: { label: "Flagged reading", color: "hsl(0 72% 48%)" },
};

const ts = (iso: string) => new Date(`${iso}T00:00:00Z`).getTime();
const fmtDate = (t: number) => new Date(t).toLocaleDateString("en-GB", { day: "2-digit", month: "short", timeZone: "UTC" });

interface Point {
  t: number;
  date: string;
  normal: number | null;
  flagged: number | null;
  reason: string | null;
}

export default function UsageChart({ readings, automationDate }: { readings: MeterReading[]; automationDate: string }) {
  const data: Point[] = readings.map((r) => ({
    t: ts(r.reading_date),
    date: r.reading_date,
    normal: r.is_flagged ? null : r.volume_m3,
    flagged: r.is_flagged ? r.volume_m3 : null,
    reason: r.flag_reason,
  }));
  const autoTs = ts(automationDate);
  const inRange = data.length > 0 && autoTs >= data[0].t && autoTs <= data[data.length - 1].t;

  return (
    <div>
      <ChartContainer config={config} className="aspect-auto h-72 w-full">
        <LineChart data={data} margin={{ top: 16, right: 16, bottom: 0, left: 0 }}>
          <CartesianGrid vertical={false} />
          <XAxis dataKey="t" type="number" scale="time" domain={["dataMin", "dataMax"]} tickFormatter={fmtDate} tickMargin={8} minTickGap={40} />
          <YAxis width={44} unit="" />
          <ChartTooltip
            content={({ active, payload }) => {
              const p = payload?.[0]?.payload as Point | undefined;
              if (!active || !p) return null;
              const value = p.flagged ?? p.normal;
              return (
                <ChartTooltipFrame title={p.date}>
                  <div>{value} m³</div>
                  {p.reason && <div className="mt-1 text-destructive">{p.reason}</div>}
                </ChartTooltipFrame>
              );
            }}
          />
          {inRange && (
            <ReferenceLine x={autoTs} stroke="hsl(var(--foreground))" strokeDasharray="4 4" label={{ value: "Automation installed", position: "insideTopRight", fontSize: 11 }} />
          )}
          <Line dataKey="normal" stroke="var(--color-normal)" strokeWidth={2} dot={false} connectNulls isAnimationActive={false} />
          <Line dataKey="flagged" stroke="none" dot={{ r: 5, fill: "var(--color-flagged)", stroke: "white", strokeWidth: 1 }} activeDot={{ r: 6 }} isAnimationActive={false} />
        </LineChart>
      </ChartContainer>
      <div className="mt-2 flex flex-wrap gap-4 text-xs text-muted-foreground">
        <span className="flex items-center gap-1.5"><span className="h-0.5 w-4 bg-[var(--color-normal)]" style={{ background: config.normal.color }} /> Daily volume (m³)</span>
        <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full" style={{ background: config.flagged.color }} /> Flagged reading</span>
        <span className="flex items-center gap-1.5"><span className="h-3 w-0 border-l border-dashed border-foreground" /> Automation date ({automationDate})</span>
      </div>
    </div>
  );
}
