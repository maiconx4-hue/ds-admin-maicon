import { useEffect, useState } from "react";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { STATUS_OFICINA_OPTIONS, STATUS_OPTIONS, kmRodados, toKm, type Vehicle } from "@/lib/fleet";
import { Loader2 } from "lucide-react";

type Props = {
  vehicle: Vehicle | null;
  saving: boolean;
  target: "sheets" | "manual";
  onClose: () => void;
  onSave: (v: Vehicle) => void;
};

const withCurrent = (opts: string[], cur: string) => (cur && !opts.includes(cur) ? [cur, ...opts] : opts);

export function EditDialog({ vehicle, saving, target, onClose, onSave }: Props) {
  const [form, setForm] = useState<Vehicle | null>(vehicle);
  const [kmA, setKmA] = useState("");
  const [kmB, setKmB] = useState("");
  useEffect(() => {
    setForm(vehicle);
    setKmA(vehicle?.kmAntes != null ? String(vehicle.kmAntes) : "");
    setKmB(vehicle?.kmAtual != null ? String(vehicle.kmAtual) : "");
  }, [vehicle]);
  if (!form) return null;
  const antes = toKm(kmA);
  const atual = toKm(kmB);
  const rodados = kmRodados({ kmAntes: antes, kmAtual: atual });
  const invalid = antes != null && atual != null && atual < antes;
  const set = (k: keyof Vehicle, v: string) => setForm({ ...form, [k]: v });

  return (
    <Dialog open={!!vehicle} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Edição rápida</DialogTitle>
          <DialogDescription>
            Placa <span className="font-mono text-foreground">{form.placa || "—"}</span> ·{" "}
            {target === "sheets" ? "salva direto na planilha Google" : "salva só no Controle Manual"}
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-4">
          <div className="grid gap-1.5">
            <Label htmlFor="ed-condutor">Condutores</Label>
            <Input id="ed-condutor" value={form.condutor} onChange={(e) => set("condutor", e.target.value)} />
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div className="grid gap-1.5">
              <Label htmlFor="ed-kma">KM antes</Label>
              <Input id="ed-kma" inputMode="numeric" value={kmA} onChange={(e) => setKmA(e.target.value)} />
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="ed-kmb">KM atual</Label>
              <Input id="ed-kmb" inputMode="numeric" value={kmB} onChange={(e) => setKmB(e.target.value)} aria-invalid={invalid} />
            </div>
            <div className="grid gap-1.5">
              <Label>KM rodados</Label>
              <div className="flex h-9 items-center rounded-md bg-accent px-3 font-mono text-sm font-semibold text-accent-foreground">
                {rodados.toLocaleString("pt-BR")}
              </div>
            </div>
          </div>
          {invalid && <p className="text-xs text-destructive">KM atual menor que KM antes.</p>}
          <div className="grid gap-1.5">
            <Label htmlFor="ed-obs">Observação</Label>
            <Textarea id="ed-obs" rows={3} className="field-sizing-content min-h-20" value={form.obs} onChange={(e) => set("obs", e.target.value)} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="grid gap-1.5">
              <Label>Status oficina</Label>
              <Select value={form.statusOficina || "__none"} onValueChange={(v) => set("statusOficina", v === "__none" ? "" : v)}>
                <SelectTrigger aria-label="Status oficina"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="__none">(vazio)</SelectItem>
                  {withCurrent(STATUS_OFICINA_OPTIONS, form.statusOficina).map((o) => <SelectItem key={o} value={o}>{o}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="grid gap-1.5">
              <Label>Status</Label>
              <Select value={form.status || "__none"} onValueChange={(v) => set("status", v === "__none" ? "" : v)}>
                <SelectTrigger aria-label="Status"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="__none">(vazio)</SelectItem>
                  {withCurrent(STATUS_OPTIONS, form.status).map((o) => <SelectItem key={o} value={o}>{o}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Cancelar</Button>
          <Button disabled={saving || invalid} onClick={() => onSave({ ...form, kmAntes: antes, kmAtual: atual })}>
            {saving && <Loader2 className="animate-spin" />} Salvar alterações
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
