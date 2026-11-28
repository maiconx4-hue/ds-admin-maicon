import { Bar, BarChart, CartesianGrid, Cell, Legend, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { SITUATION_LABEL, kmRodados, situation, type Situation, type Vehicle } from "@/lib/fleet";

export const SIT_COLOR: Record<Situation, string> = { circulacao: "var(--ok)", oficina: "var(--warn)", parado: "var(--idle)" };
const tip = { contentStyle: { background: "var(--popover)", border: "1px solid var(--border)", borderRadius: 8, color: "var(--popover-foreground)", fontSize: 12 } };
const axis = { fontSize: 11, fill: "var(--muted-foreground)" };

function Panel({ title, children, className }: { title: string; children: React.ReactNode; className?: string }) {
  return (
    <Card className={className}>
      <CardHeader className="pb-2"><CardTitle className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">{title}</CardTitle></CardHeader>
      <CardContent>{children}</CardContent>
    </Card>
  );
}

export function DriversChart({ rows, onPick }: { rows: Vehicle[]; onPick: (v: Vehicle) => void }) {
  const data = rows.map((v) => ({ v, label: `${v.condutor || "—"} - ${v.placa}`, km: kmRodados(v), sit: situation(v) }));
  const h = Math.max(240, data.length * 26 + 40);
  return (
    <Panel title="Condutores & Placa · KM rodados" className="lg:col-span-2">
      <div className="max-h-[520px] overflow-y-auto pr-1">
        <div style={{ height: h }}>
          <ResponsiveContainer>
            <BarChart data={data} layout="vertical" margin={{ left: 8, right: 24 }}>
              <CartesianGrid horizontal={false} stroke="var(--border)" />
              <XAxis type="number" tick={axis} />
              <YAxis type="category" dataKey="label" width={260} tick={{ ...axis, cursor: "pointer" }} interval={0}
                onClick={(e: { index?: number }) => { const d = e.index != null ? data[e.index] : undefined; if (d) onPick(d.v); }} />
              <Tooltip {...tip} formatter={(val: number, _n, p) => [`${val.toLocaleString("pt-BR")} km`, SITUATION_LABEL[(p.payload as { sit: Situation }).sit]]} />
              <Bar dataKey="km" radius={[0, 4, 4, 0]} minPointSize={3} cursor="pointer" onClick={(d: { v?: Vehicle }) => d.v && onPick(d.v)}>
                {data.map((d) => <Cell key={d.v.id} fill={SIT_COLOR[d.sit]} />)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
      <p className="mt-2 text-xs text-muted-foreground">Clique no nome ou na barra para editar.</p>
    </Panel>
  );
}

export function SupervisorChart({ rows }: { rows: Vehicle[] }) {
  const map = new Map<string, Record<Situation, number>>();
  rows.forEach((v) => {
    const k = v.supervisor || "SEM SUPERVISOR";
    const m = map.get(k) ?? { circulacao: 0, oficina: 0, parado: 0 };
    m[situation(v)]++;
    map.set(k, m);
  });
  const data = [...map.entries()].map(([name, m]) => ({ name, ...m }));
  return (
    <Panel title="Supervisor x Status">
      <div className="h-72">
        <ResponsiveContainer>
          <BarChart data={data}>
            <CartesianGrid vertical={false} stroke="var(--border)" />
            <XAxis dataKey="name" tick={axis} interval={0} />
            <YAxis allowDecimals={false} tick={axis} />
            <Tooltip {...tip} cursor={{ fill: "var(--muted)" }} />
            <Legend wrapperStyle={{ fontSize: 12 }} />
            {(Object.keys(SIT_COLOR) as Situation[]).map((s) => (
              <Bar key={s} dataKey={s} name={SITUATION_LABEL[s]} stackId="a" fill={SIT_COLOR[s]} />
            ))}
          </BarChart>
        </ResponsiveContainer>
      </div>
    </Panel>
  );
}

export function StatusDonut({ rows }: { rows: Vehicle[] }) {
  const counts: Record<Situation, number> = { circulacao: 0, oficina: 0, parado: 0 };
  rows.forEach((v) => counts[situation(v)]++);
  const data = (Object.keys(counts) as Situation[]).map((s) => ({ s, name: SITUATION_LABEL[s], value: counts[s] })).filter((d) => d.value > 0);
  return (
    <Panel title="Status da Frota & Oficina">
      <div className="h-72">
        <ResponsiveContainer>
          <PieChart>
            <Pie data={data} dataKey="value" nameKey="name" innerRadius="55%" outerRadius="85%" paddingAngle={2} stroke="var(--card)">
              {data.map((d) => <Cell key={d.s} fill={SIT_COLOR[d.s]} />)}
            </Pie>
            <Tooltip {...tip} />
            <Legend wrapperStyle={{ fontSize: 12 }} />
          </PieChart>
        </ResponsiveContainer>
      </div>
    </Panel>
  );
}

export function CityChart({ rows }: { rows: Vehicle[] }) {
  const map = new Map<string, number>();
  rows.forEach((v) => map.set(v.cidade || "—", (map.get(v.cidade || "—") ?? 0) + 1));
  const data = [...map.entries()].map(([name, total]) => ({ name, total })).sort((a, b) => b.total - a.total);
  return (
    <Panel title="Veículos por Cidade / Base">
      <div className="h-72">
        <ResponsiveContainer>
          <BarChart data={data}>
            <CartesianGrid vertical={false} stroke="var(--border)" />
            <XAxis dataKey="name" tick={axis} interval={0} angle={-30} textAnchor="end" height={70} />
            <YAxis allowDecimals={false} tick={axis} />
            <Tooltip {...tip} cursor={{ fill: "var(--muted)" }} />
            <Bar dataKey="total" name="Veículos" fill="var(--chart-2)" radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </Panel>
  );
}
