import { useEffect, useMemo, useState } from "react";
import { queryOptions, useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Car, Gauge, Moon, RefreshCw, Route as RouteIcon, Sun, Wrench, Copy, AlertTriangle, Sheet, FlaskConical } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Link, useNavigate, useRouteContext } from "@tanstack/react-router";
import { LogOut, ShieldCheck } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { getFleet, saveVehicle } from "@/lib/fleet.functions";
import { kmRodados, parseRows, situation, type Vehicle } from "@/lib/fleet";
import { CityChart, DriversChart, StatusDonut, SupervisorChart } from "./Charts";
import { FleetTable } from "./FleetTable";
import { EditDialog } from "./EditDialog";
import { cn } from "@/lib/utils";

export const fleetQuery = queryOptions({ queryKey: ["fleet"], queryFn: () => getFleet() });
const MANUAL_KEY = "frota-controle-manual-v1";

export function Dashboard() {
  const qc = useQueryClient();
  const { data, isFetching, refetch } = useSuspenseQuery({ ...fleetQuery, refetchInterval: 60_000, refetchIntervalInBackground: true, refetchOnWindowFocus: "always", staleTime: 0 });
  const sheetRows = useMemo(() => parseRows(data.rows), [data.rows]);
  const [tab, setTab] = useState<"sheets" | "manual">("sheets");
  const [manual, setManual] = useState<Vehicle[] | null>(null);
  const [hideIdle, setHideIdle] = useState(false);
  const [editing, setEditing] = useState<Vehicle | null>(null);
  const [dark, setDark] = useState(false);
  const { access } = useRouteContext({ from: "/_authenticated" });
  const navigate = useNavigate();
  async function signOut() {
    await qc.cancelQueries();
    qc.clear();
    await supabase.auth.signOut();
    navigate({ to: "/auth", replace: true });
  }
  const [now, setNow] = useState(() => data.at);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    setNow(Date.now());
    const saved = localStorage.getItem(MANUAL_KEY);
    setManual(saved ? (JSON.parse(saved) as Vehicle[]) : null);
    const d = localStorage.getItem("frota-theme") === "dark" || (!localStorage.getItem("frota-theme") && matchMedia("(prefers-color-scheme: dark)").matches);
    setDark(d);
    const t = setInterval(() => setNow(Date.now()), 15_000);
    return () => clearInterval(t);
  }, []);
  useEffect(() => { document.documentElement.classList.toggle("dark", dark); }, [dark]);
  useEffect(() => { if (manual) localStorage.setItem(MANUAL_KEY, JSON.stringify(manual)); }, [manual]);
  useEffect(() => { if (tab === "manual" && !manual && sheetRows.length) setManual(sheetRows); }, [tab, manual, sheetRows]);

  const save = useServerFn(saveVehicle);
  const mutation = useMutation({
    mutationFn: (v: Vehicle) => save({ data: { condutor: v.condutor, placa: v.placa, kmAntes: v.kmAntes, kmAtual: v.kmAtual, obs: v.obs, statusOficina: v.statusOficina, status: v.status } }),
  });

  const rows = tab === "sheets" ? sheetRows : manual ?? [];
  const visible = hideIdle ? rows.filter((r) => situation(r) === "circulacao") : rows;
  const kpi = {
    total: rows.length,
    ativos: rows.filter((r) => situation(r) === "circulacao").length,
    oficina: rows.filter((r) => situation(r) === "oficina").length,
    km: visible.reduce((s, r) => s + kmRodados(r), 0),
  };

  const handleSave = (v: Vehicle) => {
    if (tab === "manual") {
      setManual((m) => (m ?? []).map((r) => (r.id === v.id ? v : r)));
      setEditing(null);
      toast.success("Salvo no Controle Manual.");
      return;
    }
    mutation.mutate(v, {
      onSuccess: (res) => {
        if (!res.ok) { toast.error(res.message); return; }
        qc.setQueryData(fleetQuery.queryKey, (old) => {
          if (!old) return old;
          const copy = old.rows.map((r) => [...r]);
          const row = copy[Number(v.id)];
          if (row) { row[0] = v.condutor; row[10] = v.kmAntes != null ? String(v.kmAntes) : ""; row[11] = v.kmAtual != null ? String(v.kmAtual) : ""; row[14] = v.obs; row[15] = v.statusOficina; row[16] = v.status; }
          return { ...old, rows: copy };
        });
        setEditing(null);
        toast.success("Alterações salvas na planilha Google.");
      },
      onError: () => toast.error("Não foi possível salvar. Tente de novo."),
    });
  };

  const ago = Math.max(0, Math.round((now - data.at) / 1000));
  const lastLabel = new Date(data.at).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit", second: "2-digit" });

  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-20 border-b bg-background/85 backdrop-blur">
        <div className="mx-auto grid max-w-[1500px] grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-4 py-3 md:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <div className="grid size-9 shrink-0 place-items-center rounded-lg bg-primary text-primary-foreground"><Car className="size-5" /></div>
            <div className="min-w-0">
              <h1 className="truncate text-lg font-bold tracking-tight">Frota Painel</h1>
              <p className="truncate text-xs text-muted-foreground">Veículos, condutores e oficina</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <div className="hidden text-right text-xs sm:block">
              <div className="flex items-center justify-end gap-1.5">
                <span className={cn("size-2 rounded-full", data.error ? "bg-destructive" : "bg-ok", isFetching && "animate-pulse")} />
                <span className="font-medium">{data.error ? "Sem conexão" : "Sincronizado"}</span>
              </div>
              <div className="text-muted-foreground">{mounted ? `Última leitura ${lastLabel} · há ${ago}s` : "Carregando…"}</div>
            </div>
            <Button size="sm" onClick={() => refetch({ cancelRefetch: true })}>
              <RefreshCw className={cn(isFetching && "animate-spin")} /> <span className="hidden sm:inline">Atualizar agora</span>
            </Button>
            {access.isAdmin && (
              <Button asChild size="icon" variant="outline" aria-label="Acessos autorizados"><Link to="/acessos"><ShieldCheck /></Link></Button>
            )}
            <Button size="icon" variant="outline" aria-label="Sair" onClick={signOut}><LogOut /></Button>
            <Button size="icon" variant="outline" aria-label="Alternar tema" onClick={() => { setDark(!dark); localStorage.setItem("frota-theme", dark ? "light" : "dark"); }}>
              {dark ? <Sun /> : <Moon />}
            </Button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-[1500px] space-y-6 px-4 py-6 md:px-6">
        {data.error && (
          <div className="flex items-center gap-2 rounded-lg border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm text-destructive">
            <AlertTriangle className="size-4" /> {data.error} Nova tentativa automática em até 60s.
          </div>
        )}

        <div className="grid gap-3 sm:flex sm:items-center sm:justify-between">
          <Tabs value={tab} onValueChange={(v) => setTab(v as "sheets" | "manual")}>
            <TabsList>
              <TabsTrigger value="sheets"><Sheet /> Google Sheets</TabsTrigger>
              <TabsTrigger value="manual"><FlaskConical /> Controle Manual</TabsTrigger>
            </TabsList>
          </Tabs>
          <div className="flex flex-wrap items-center gap-4">
            {tab === "manual" && (
              <Button variant="outline" size="sm" onClick={() => { setManual(sheetRows); toast.success("Cópia atualizada com os dados da planilha."); }}>
                <Copy /> Recopiar da planilha
              </Button>
            )}
            <div className="flex items-center gap-2">
              <Switch id="hide-idle" checked={hideIdle} onCheckedChange={setHideIdle} />
              <Label htmlFor="hide-idle" className="text-sm">Ocultar veículos parados / oficina</Label>
            </div>
          </div>
        </div>
        {tab === "manual" && (
          <p className="-mt-3 text-xs text-muted-foreground">Edições aqui ficam só neste navegador e não alteram a planilha.</p>
        )}

        <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <Kpi icon={Car} label="Veículos / condutores" value={kpi.total} tone="primary" />
          <Kpi icon={RouteIcon} label="Em circulação" value={kpi.ativos} tone="ok" />
          <Kpi icon={Wrench} label="Em oficina / manutenção" value={kpi.oficina} tone="warn" />
          <Kpi icon={Gauge} label="KM rodados no período" value={kpi.km} suffix="km" tone="primary" />
        </section>

        <section className="grid gap-4 lg:grid-cols-3">
          <DriversChart rows={visible} onPick={setEditing} />
          <StatusDonut rows={visible} />
        </section>
        <section className="grid gap-4 lg:grid-cols-2">
          <SupervisorChart rows={visible} />
          <CityChart rows={visible} />
        </section>

        <FleetTable rows={visible} onEdit={setEditing} />
      </main>

      <EditDialog vehicle={editing} saving={mutation.isPending} target={tab} onClose={() => setEditing(null)} onSave={handleSave} />
    </div>
  );
}

const toneCls = { primary: "bg-accent text-accent-foreground", ok: "bg-ok/15 text-ok", warn: "bg-warn/15 text-warn" };
function Kpi({ icon: Icon, label, value, suffix, tone }: { icon: typeof Car; label: string; value: number; suffix?: string; tone: keyof typeof toneCls }) {
  return (
    <div className="rounded-xl border bg-card p-4 shadow-xs">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-medium uppercase tracking-wide text-muted-foreground">{label}</span>
        <span className={cn("grid size-8 shrink-0 place-items-center rounded-lg", toneCls[tone])}><Icon className="size-4" /></span>
      </div>
      <div className="mt-2 font-mono text-2xl font-semibold md:text-3xl">
        {value.toLocaleString("pt-BR")}{suffix && <span className="ml-1 text-sm text-muted-foreground">{suffix}</span>}
      </div>
    </div>
  );
}
