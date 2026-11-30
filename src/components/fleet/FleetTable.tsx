import { useEffect, useMemo, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { CheckCircle2, Circle, Download, Pencil, Search, X } from "lucide-react";
import { SITUATION_LABEL, kmRodados, situation, toCsv, type Situation, type Vehicle } from "@/lib/fleet";
import { cn } from "@/lib/utils";

const FILTERS = [
  ["supervisor", "Supervisor"], ["lider", "Líder"], ["cidade", "Cidade"], ["modelo", "Modelo"], ["status", "Status"], ["statusOficina", "Status oficina"],
] as const;
type FKey = (typeof FILTERS)[number][0];

const sitBadge: Record<Situation, string> = {
  circulacao: "bg-ok/15 text-ok border-ok/30",
  oficina: "bg-warn/15 text-warn border-warn/30",
  parado: "bg-idle/15 text-idle border-idle/30",
};

export function StatusBadge({ text, sit }: { text: string; sit: Situation }) {
  if (!text) return <span className="text-muted-foreground">—</span>;
  return <span className={cn("inline-flex whitespace-nowrap rounded-full border px-2 py-0.5 text-[11px] font-semibold", sitBadge[sit])}>{text}</span>;
}

const KM_KEY = "frota-km-check-v1";
const today = () => new Date().toLocaleDateString("sv-SE");

export function FleetTable({ rows, onEdit }: { rows: Vehicle[]; onEdit: (v: Vehicle) => void }) {
  const [q, setQ] = useState("");
  const [selected, setSelected] = useState<string | null>(null);
  const [done, setDone] = useState<Record<string, string>>({});
  const [day, setDay] = useState("");
  useEffect(() => {
    try { setDone(JSON.parse(localStorage.getItem(KM_KEY) ?? "{}") as Record<string, string>); } catch { /* ignore */ }
    setDay(today());
    const t = setInterval(() => setDay(today()), 60_000);
    return () => clearInterval(t);
  }, []);
  const toggleDone = (placa: string) => setDone((d) => {
    const n = { ...d };
    if (n[placa] === today()) delete n[placa]; else n[placa] = today();
    localStorage.setItem(KM_KEY, JSON.stringify(n));
    return n;
  });
  const [f, setF] = useState<Partial<Record<FKey, string>>>({});
  const options = useMemo(() => {
    const o = {} as Record<FKey, string[]>;
    FILTERS.forEach(([k]) => { o[k] = [...new Set(rows.map((r) => r[k]).filter(Boolean))].sort(); });
    return o;
  }, [rows]);
  const filtered = useMemo(() => {
    const s = q.trim().toLowerCase();
    return rows.filter((r) =>
      FILTERS.every(([k]) => !f[k] || r[k] === f[k]) &&
      (!s || [r.condutor, r.placa, r.supervisor, r.cidade, r.obs, r.lider].some((x) => x.toLowerCase().includes(s))));
  }, [rows, q, f]);

  const exportCsv = () => {
    const blob = new Blob([toCsv(filtered)], { type: "text/csv;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `frota-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(a.href);
  };
  const active = q || Object.values(f).some(Boolean);

  return (
    <Card>
      <CardHeader className="gap-3">
        <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
          <CardTitle className="truncate">Tabela operacional <span className="ml-1 text-sm font-normal text-muted-foreground">{filtered.length} de {rows.length}</span></CardTitle>
          <Button variant="outline" size="sm" onClick={exportCsv}><Download /> Exportar CSV/Excel</Button>
        </div>
        <div className="relative">
          <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input className="pl-9" placeholder="Buscar condutor, placa, supervisor, cidade ou observação…" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        <div className="grid grid-cols-2 gap-2 md:grid-cols-3 xl:grid-cols-6">
          {FILTERS.map(([k, label]) => (
            <Select key={k} value={f[k] ?? "__all"} onValueChange={(v) => setF((p) => { const n = { ...p }; if (v === "__all") delete n[k]; else n[k] = v; return n; })}>
              <SelectTrigger aria-label={label} className="w-full"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="__all">{label}: todos</SelectItem>
                {options[k].map((o) => <SelectItem key={o} value={o}>{o}</SelectItem>)}
              </SelectContent>
            </Select>
          ))}
        </div>
        {active && <Button variant="ghost" size="sm" className="justify-self-start" onClick={() => { setQ(""); setF({}); }}><X /> Limpar filtros</Button>}
      </CardHeader>
      <CardContent>
        <div className="overflow-x-auto rounded-lg border">
          <Table>
            <TableHeader className="bg-muted/60">
              <TableRow>
                {["Condutor", "Placa", "KM antes", "KM atual", "KM rodados", "Modelo", "Supervisor", "Líder", "Cidade", "Atividade", "Horário", "Últ. lavagem", "Observação", "Status oficina", "Status", ""].map((h) => (
                  <TableHead key={h} className="whitespace-nowrap text-xs uppercase">{h}</TableHead>
                ))}
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.map((r) => {
                const sit = situation(r);
                const isDone = !!day && done[r.placa] === day;
                const isSel = selected === r.id;
                return (
                  <TableRow key={r.id} data-state={isSel ? "selected" : undefined} onClick={() => setSelected(isSel ? null : r.id)} className={cn("cursor-pointer", isSel && "bg-primary/10 hover:bg-primary/15")}>
                    <TableCell className="whitespace-nowrap font-medium">
                      <button className="text-left hover:text-primary hover:underline" onClick={(e) => { e.stopPropagation(); onEdit(r); }}>{r.condutor || "—"}</button>
                    </TableCell>
                    <TableCell className="whitespace-nowrap font-mono text-xs">
                      <span className="inline-flex items-center gap-1.5">
                        {r.placa}
                        <button
                          type="button"
                          aria-label={isDone ? `KM de ${r.placa} concluído` : `KM de ${r.placa} pendente`}
                          title={isDone ? "Concluído hoje — clique para voltar a pendente" : "Pendente — clique para marcar como concluído"}
                          onClick={(e) => { e.stopPropagation(); toggleDone(r.placa); }}
                          className={cn("shrink-0 rounded-full transition-colors", isDone ? "text-ok" : "text-orange-500")}
                        >
                          {isDone ? <CheckCircle2 className="size-4" /> : <Circle className="size-4" />}
                        </button>
                      </span>
                    </TableCell>
                    <TableCell className="text-right font-mono text-xs">{r.kmAntes?.toLocaleString("pt-BR") ?? "—"}</TableCell>
                    <TableCell className="text-right font-mono text-xs">{r.kmAtual?.toLocaleString("pt-BR") ?? "—"}</TableCell>
                    <TableCell className="text-right font-mono text-xs font-semibold">{kmRodados(r).toLocaleString("pt-BR")}</TableCell>
                    <TableCell>{r.modelo}</TableCell>
                    <TableCell className="whitespace-nowrap">{r.supervisor}</TableCell>
                    <TableCell className="whitespace-nowrap">{r.lider}</TableCell>
                    <TableCell className="whitespace-nowrap">{r.cidade}</TableCell>
                    <TableCell className="whitespace-nowrap text-xs">{r.atividade}</TableCell>
                    <TableCell className="whitespace-nowrap text-xs">{r.horario}</TableCell>
                    <TableCell className="text-xs">{r.ultimaLavagem}</TableCell>
                    <TableCell className="max-w-48 truncate text-xs" title={r.obs}>{r.obs}</TableCell>
                    <TableCell><StatusBadge text={r.statusOficina} sit={sit === "oficina" ? "oficina" : "circulacao"} /></TableCell>
                    <TableCell><StatusBadge text={r.status || SITUATION_LABEL[sit]} sit={sit} /></TableCell>
                    <TableCell><Button variant="ghost" size="icon" aria-label={`Editar ${r.condutor}`} onClick={(e) => { e.stopPropagation(); onEdit(r); }}><Pencil /></Button></TableCell>
                  </TableRow>
                );
              })}
              {filtered.length === 0 && (
                <TableRow><TableCell colSpan={16} className="py-10 text-center text-muted-foreground">Nenhum registro encontrado.</TableCell></TableRow>
              )}
            </TableBody>
          </Table>
        </div>
      </CardContent>
    </Card>
  );
}
