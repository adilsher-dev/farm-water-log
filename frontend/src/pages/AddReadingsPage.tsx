import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowLeft, CheckCircle2, Upload } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { Link, useParams } from "react-router-dom";
import { z } from "zod";

import { ErrorBanner, FieldError, Loading } from "@/components/StateMessages";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { todayISO } from "@/lib/utils";
import { api, errorMessage } from "@/services/api";
import type { Farm, UploadResult } from "@/types";

const schema = z.object({
  reading_date: z
    .string()
    .min(1, "Pick a date")
    .refine((d) => d <= todayISO(), "Date cannot be in the future"),
  volume_m3: z.number({ message: "Enter a number" }).min(0, "Volume cannot be negative"),
});
type FormValues = z.infer<typeof schema>;

export default function AddReadingsPage() {
  const farmId = Number(useParams().id);
  const [farm, setFarm] = useState<Farm | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [manualError, setManualError] = useState<string | null>(null);
  const [manualOk, setManualOk] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({ resolver: zodResolver(schema) });

  const fileInput = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [result, setResult] = useState<UploadResult | null>(null);

  useEffect(() => {
    api.getFarm(farmId).then(setFarm).catch((e) => setLoadError(errorMessage(e)));
  }, [farmId]);

  const submitManual = async (values: FormValues) => {
    setManualError(null);
    setManualOk(null);
    try {
      const saved = await api.addReading(farmId, values);
      setManualOk(saved.is_flagged ? `Saved, but flagged: ${saved.flag_reason}` : `Saved reading for ${saved.reading_date}.`);
      reset({ reading_date: "", volume_m3: undefined });
    } catch (e) {
      setManualError(errorMessage(e));
    }
  };

  const chooseFile = (selected: File | null) => {
    setResult(null);
    setUploadError(null);
    setFileError(null);
    if (selected && !selected.name.toLowerCase().endsWith(".csv")) {
      setFile(null);
      setFileError("Please choose a .csv file");
      return;
    }
    setFile(selected);
  };

  const upload = async () => {
    if (!file) return setFileError("Choose a CSV file first");
    setUploading(true);
    setUploadError(null);
    setResult(null);
    try {
      setResult(await api.uploadReadings(farmId, file));
      setFile(null);
      if (fileInput.current) fileInput.current.value = "";
    } catch (e) {
      setUploadError(errorMessage(e));
    } finally {
      setUploading(false);
    }
  };

  if (loadError) return <ErrorBanner message={loadError} />;
  if (!farm) return <Loading label="Loading farm…" />;

  return (
    <div className="space-y-6">
      <Link to={`/farms/${farm.id}`} className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="h-4 w-4" /> Back to {farm.name}
      </Link>
      <h1 className="text-2xl font-semibold tracking-tight">Add readings · {farm.name}</h1>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Single reading</CardTitle>
            <CardDescription>Enter one day's meter reading.</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit(submitManual)} noValidate className="space-y-4">
              <div>
                <Label htmlFor="reading_date">Date</Label>
                <Input id="reading_date" type="date" max={todayISO()} className="mt-1.5" {...register("reading_date")} />
                <FieldError message={errors.reading_date?.message} />
              </div>
              <div>
                <Label htmlFor="volume_m3">Volume (m³)</Label>
                <Input id="volume_m3" type="number" step="any" className="mt-1.5" {...register("volume_m3", { valueAsNumber: true })} />
                <FieldError message={errors.volume_m3?.message} />
              </div>
              {manualError && <ErrorBanner message={manualError} />}
              {manualOk && (
                <p className="flex items-start gap-2 text-sm text-primary" role="status">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" /> {manualOk}
                </p>
              )}
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting ? "Saving…" : "Save reading"}
              </Button>
            </form>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>CSV upload</CardTitle>
            <CardDescription>
              Columns: <code>reading_date,volume_m3</code> (dates as YYYY-MM-DD). Valid rows are saved; bad rows are skipped and reported.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label htmlFor="csv">CSV file</Label>
              <Input id="csv" ref={fileInput} type="file" accept=".csv,text/csv" className="mt-1.5 h-auto py-2" onChange={(e) => chooseFile(e.target.files?.[0] ?? null)} />
              <FieldError message={fileError ?? undefined} />
            </div>
            {uploadError && <ErrorBanner message={uploadError} />}
            <Button onClick={upload} disabled={uploading || !file}>
              <Upload className="h-4 w-4" /> {uploading ? "Uploading…" : "Upload CSV"}
            </Button>
          </CardContent>
        </Card>
      </div>

      {result && (
        <Card>
          <CardHeader>
            <CardTitle>Upload result</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-3">
              <div className="rounded-md bg-secondary p-3"><div className="text-2xl font-semibold">{result.saved}</div><div className="text-sm text-muted-foreground">Saved</div></div>
              <div className="rounded-md bg-secondary p-3"><div className="text-2xl font-semibold">{result.flagged}</div><div className="text-sm text-muted-foreground">Flagged (saved, excluded from summary)</div></div>
              <div className="rounded-md bg-secondary p-3"><div className="text-2xl font-semibold">{result.rejected.length}</div><div className="text-sm text-muted-foreground">Rejected</div></div>
            </div>
            {result.rejected.length > 0 && (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-24">Row</TableHead>
                    <TableHead>Reason</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {result.rejected.map((r) => (
                    <TableRow key={`${r.row}-${r.reason}`}>
                      <TableCell className="tabular-nums">{r.row}</TableCell>
                      <TableCell>{r.reason}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
            <p className="text-xs text-muted-foreground">Row numbers are file line numbers; the header is line 1.</p>
            <Button asChild variant="outline"><Link to={`/farms/${farm.id}`}>View farm summary</Link></Button>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
