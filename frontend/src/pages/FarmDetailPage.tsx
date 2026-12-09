import { ArrowLeft, Plus } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";

import { EmptyState, ErrorBanner, Loading } from "@/components/StateMessages";
import UsageChart from "@/components/UsageChart";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { cn, formatNumber } from "@/lib/utils";
import { api, errorMessage } from "@/services/api";
import type { Farm, MeterReading, Summary } from "@/types";

function StatCard({ label, value, unit, hint }: { label: string; value: string; unit?: string; hint?: string }) {
  return (
    <Card>
      <CardHeader className="pb-1">
        <CardDescription>{label}</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="text-2xl font-semibold tabular-nums">
          {value} {unit && <span className="text-sm font-normal text-muted-foreground">{unit}</span>}
        </div>
        {hint && <p className="mt-1 text-xs text-muted-foreground">{hint}</p>}
      </CardContent>
    </Card>
  );
}

export default function FarmDetailPage() {
  const farmId = Number(useParams().id);
  const [farm, setFarm] = useState<Farm | null>(null);
  const [summary, setSummary] = useState<Summary | null>(null);
  const [readings, setReadings] = useState<MeterReading[]>([]);
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [loading, setLoading] = useState(true);
  const [readingsLoading, setReadingsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [readingsError, setReadingsError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    Promise.all([api.getFarm(farmId), api.getSummary(farmId)])
      .then(([f, s]) => !cancelled && (setFarm(f), setSummary(s)))
      .catch((e) => !cancelled && setError(errorMessage(e)))
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, [farmId]);

  const loadReadings = useCallback(async () => {
    setReadingsLoading(true);
    setReadingsError(null);
    try {
      setReadings(await api.listReadings(farmId, from, to));
    } catch (e) {
      setReadingsError(errorMessage(e));
    } finally {
      setReadingsLoading(false);
    }
  }, [farmId, from, to]);

  useEffect(() => {
    void loadReadings();
  }, [loadReadings]);

  if (loading) return <Loading label="Loading farm…" />;
  if (error || !farm || !summary) return <ErrorBanner message={error ?? "Farm not found"} />;

  const ok = summary.status === "ok";
  const flaggedCount = readings.filter((r) => r.is_flagged).length;

  return (
    <div className="space-y-6">
      <Link to="/" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="h-4 w-4" /> All farms
      </Link>

      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">{farm.name}</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {farm.owner_name} · <span className="capitalize">{farm.crop}</span> · {farm.area_hectares} ha ·{" "}
            <span className="capitalize">{farm.irrigation_type}</span> irrigation · automation installed {farm.automation_installed_on}
          </p>
        </div>
        <Button asChild>
          <Link to={`/farms/${farm.id}/add-readings`}>
            <Plus className="h-4 w-4" /> Add readings
          </Link>
        </Button>
      </div>

      {!ok && (
        <div className="rounded-md border bg-accent/60 px-4 py-3 text-sm" role="status">
          <strong>Insufficient data.</strong> A summary needs at least one unflagged reading before and one on or after{" "}
          {farm.automation_installed_on} (currently {summary.baseline_count} before, {summary.post_count} after).
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <StatCard label="Baseline daily use" value={formatNumber(summary.baseline_daily)} unit="m³/day" hint={`${summary.baseline_count} readings`} />
        <StatCard label="Post-automation daily use" value={formatNumber(summary.post_daily)} unit="m³/day" hint={`${summary.post_count} readings`} />
        <StatCard label="Reduction" value={summary.reduction_percent === null ? "—" : `${formatNumber(summary.reduction_percent)}%`} />
        <StatCard label="Water saved" value={formatNumber(summary.water_saved_m3)} unit="m³" />
        <StatCard label="Credits" value={formatNumber(summary.credits, 0)} hint="1 credit = 1,000 m³ saved" />
      </div>

      <Card>
        <CardHeader className="flex-row flex-wrap items-end justify-between gap-3 space-y-0">
          <div>
            <CardTitle>Daily water use</CardTitle>
            <CardDescription>Summary cards use all unflagged readings; the date filter applies to the chart and table.</CardDescription>
          </div>
          <div className="flex items-end gap-2">
            <div>
              <Label htmlFor="from" className="text-xs">From</Label>
              <Input id="from" type="date" value={from} max={to || undefined} onChange={(e) => setFrom(e.target.value)} className="mt-1 h-9 w-40" />
            </div>
            <div>
              <Label htmlFor="to" className="text-xs">To</Label>
              <Input id="to" type="date" value={to} min={from || undefined} onChange={(e) => setTo(e.target.value)} className="mt-1 h-9 w-40" />
            </div>
            {(from || to) && (
              <Button variant="ghost" size="sm" onClick={() => (setFrom(""), setTo(""))}>
                Clear
              </Button>
            )}
          </div>
        </CardHeader>
        <CardContent className="pt-4">
          {readingsError && <ErrorBanner message={readingsError} />}
          {readingsLoading && readings.length === 0 ? (
            <Loading label="Loading readings…" />
          ) : readings.length === 0 && !readingsError ? (
            <EmptyState>No readings{from || to ? " in this date range" : " yet"}. Add some on the Add readings page.</EmptyState>
          ) : (
            <UsageChart readings={readings} automationDate={farm.automation_installed_on} />
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Readings</CardTitle>
          <CardDescription>
            {readings.length} shown · {flaggedCount} flagged (flagged readings are excluded from the summary)
          </CardDescription>
        </CardHeader>
        <CardContent className="px-0 pb-0">
          {readings.length === 0 ? (
            <EmptyState>Nothing to show.</EmptyState>
          ) : (
            <div className="max-h-[28rem] overflow-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Date</TableHead>
                    <TableHead className="text-right">Volume (m³)</TableHead>
                    <TableHead>Source</TableHead>
                    <TableHead>Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {readings.map((r) => (
                    <TableRow key={r.id} className={cn(r.is_flagged && "bg-destructive/5 hover:bg-destructive/10")}>
                      <TableCell className="tabular-nums">{r.reading_date}</TableCell>
                      <TableCell className="text-right tabular-nums">{formatNumber(r.volume_m3, 2)}</TableCell>
                      <TableCell className="capitalize">{r.source}</TableCell>
                      <TableCell>
                        {r.is_flagged ? (
                          <div className="space-y-1">
                            <Badge variant="destructive">Flagged</Badge>
                            <div className="text-xs text-destructive">{r.flag_reason}</div>
                          </div>
                        ) : (
                          <span className="text-muted-foreground">OK</span>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
