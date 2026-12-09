import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";

import { FieldError, ErrorBanner } from "@/components/StateMessages";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input, Select } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { api, errorMessage } from "@/services/api";
import type { Farm } from "@/types";

const schema = z.object({
  name: z.string().trim().min(1, "Name is required").max(120),
  owner_name: z.string().trim().min(1, "Owner name is required").max(120),
  area_hectares: z.number({ message: "Enter a number" }).gt(0, "Area must be greater than 0"),
  crop: z.string().trim().min(1, "Crop is required").max(60),
  irrigation_type: z.enum(["flood", "drip", "sprinkler"]),
  automation_installed_on: z.string().min(1, "Pick a date"),
});
type FormValues = z.infer<typeof schema>;

export default function AddFarmForm({ onCreated, onCancel }: { onCreated: (farm: Farm) => void; onCancel: () => void }) {
  const [serverError, setServerError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({ resolver: zodResolver(schema), defaultValues: { irrigation_type: "drip" } });

  const onSubmit = async (values: FormValues) => {
    setServerError(null);
    try {
      onCreated(await api.createFarm(values));
    } catch (error) {
      setServerError(errorMessage(error));
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Add farm</CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit(onSubmit)} noValidate className="grid gap-4 sm:grid-cols-2">
          <div>
            <Label htmlFor="name">Farm name</Label>
            <Input id="name" className="mt-1.5" {...register("name")} />
            <FieldError message={errors.name?.message} />
          </div>
          <div>
            <Label htmlFor="owner_name">Owner</Label>
            <Input id="owner_name" className="mt-1.5" {...register("owner_name")} />
            <FieldError message={errors.owner_name?.message} />
          </div>
          <div>
            <Label htmlFor="area_hectares">Area (hectares)</Label>
            <Input id="area_hectares" type="number" step="any" className="mt-1.5" {...register("area_hectares", { valueAsNumber: true })} />
            <FieldError message={errors.area_hectares?.message} />
          </div>
          <div>
            <Label htmlFor="crop">Crop</Label>
            <Input id="crop" placeholder="e.g. wheat, sugarcane" className="mt-1.5" {...register("crop")} />
            <FieldError message={errors.crop?.message} />
          </div>
          <div>
            <Label htmlFor="irrigation_type">Irrigation type</Label>
            <Select id="irrigation_type" className="mt-1.5" {...register("irrigation_type")}>
              <option value="flood">Flood</option>
              <option value="drip">Drip</option>
              <option value="sprinkler">Sprinkler</option>
            </Select>
          </div>
          <div>
            <Label htmlFor="automation_installed_on">Automation installed on</Label>
            <Input id="automation_installed_on" type="date" className="mt-1.5" {...register("automation_installed_on")} />
            <FieldError message={errors.automation_installed_on?.message} />
          </div>
          {serverError && (
            <div className="sm:col-span-2">
              <ErrorBanner message={serverError} />
            </div>
          )}
          <div className="flex gap-2 sm:col-span-2">
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? "Saving…" : "Save farm"}
            </Button>
            <Button type="button" variant="outline" onClick={onCancel} disabled={isSubmitting}>
              Cancel
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
