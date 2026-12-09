import { Plus } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

import AddFarmForm from "@/components/AddFarmForm";
import { EmptyState, ErrorBanner, Loading } from "@/components/StateMessages";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Select } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { api, errorMessage } from "@/services/api";
import type { Farm } from "@/types";

export default function FarmsPage() {
  const navigate = useNavigate();
  const [farms, setFarms] = useState<Farm[]>([]);
  const [crops, setCrops] = useState<string[]>([]);
  const [crop, setCrop] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await api.listFarms(crop || undefined);
      setFarms(data);
      // Remember every crop we have seen so the filter keeps its options while filtered.
      setCrops((prev) => Array.from(new Set([...prev, ...data.map((f) => f.crop)])).sort());
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setLoading(false);
    }
  }, [crop]);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Farms</h1>
          <p className="text-sm text-muted-foreground">Registered farms and their automation dates.</p>
        </div>
        <div className="flex items-center gap-2">
          <Select aria-label="Filter by crop" className="w-44" value={crop} onChange={(e) => setCrop(e.target.value)}>
            <option value="">All crops</option>
            {crops.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </Select>
          <Button onClick={() => setShowForm((v) => !v)}>
            <Plus className="h-4 w-4" /> Add farm
          </Button>
        </div>
      </div>

      {showForm && (
        <AddFarmForm
          onCancel={() => setShowForm(false)}
          onCreated={(farm) => {
            setShowForm(false);
            navigate(`/farms/${farm.id}`);
          }}
        />
      )}

      {error && <ErrorBanner message={error} />}
      <Card>
        {loading ? (
          <Loading label="Loading farms…" />
        ) : farms.length === 0 && !error ? (
          <EmptyState>{crop ? `No ${crop} farms yet.` : "No farms yet. Add your first farm to get started."}</EmptyState>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Owner</TableHead>
                <TableHead>Crop</TableHead>
                <TableHead className="text-right">Area (ha)</TableHead>
                <TableHead>Automation installed</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {farms.map((farm) => (
                <TableRow key={farm.id} className="cursor-pointer" onClick={() => navigate(`/farms/${farm.id}`)}>
                  <TableCell className="font-medium text-primary">{farm.name}</TableCell>
                  <TableCell>{farm.owner_name}</TableCell>
                  <TableCell>
                    <Badge className="capitalize">{farm.crop}</Badge>
                  </TableCell>
                  <TableCell className="text-right tabular-nums">{farm.area_hectares}</TableCell>
                  <TableCell className="tabular-nums">{farm.automation_installed_on}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </Card>
    </div>
  );
}
