export const HEADERS = [
  "CONDUTORES","ATIVIDADE","SUPERVISOR","LÍDER","PLACA","MODELO","COTA GASOLINA","REBOQUE","CIDADE","HORÁRIO","KM ANTES","KM ATUAL","ÚLTIMA LAVAGEM","EQUIPE","OBSERVAÇÃO","STATUS OFICINA","STATUS","ULT. MODIFICAÇÃO","HORA MODIFICAÇÃO",
] as const;

export type Vehicle = {
  id: string;
  condutor: string; atividade: string; supervisor: string; lider: string; placa: string; modelo: string;
  cota: string; reboque: string; cidade: string; horario: string;
  kmAntes: number | null; kmAtual: number | null; ultimaLavagem: string; equipe: string;
  obs: string; statusOficina: string; status: string;
  ultimaModificacao: string; horaModificacao: string;
};

export const STATUS_OFICINA_OPTIONS = ["DISPONÍVEL", "EM MANUTENÇÃO", "REVISÃO", "PENDENTE PEÇA", "AGUARDANDO ORÇAMENTO"];
export const STATUS_OPTIONS = ["EM CIRCULAÇÃO", "PARADO", "EM OFICINA", "RESERVA", "INATIVO"];

const str = (v: unknown) => (v == null ? "" : String(v).trim());
export const toKm = (v: unknown): number | null => {
  if (typeof v === "number") return Number.isFinite(v) ? v : null;
  const s = str(v).replace(/\./g, "").replace(",", ".");
  if (!s || s === "-") return null;
  const n = Number(s);
  return Number.isFinite(n) ? n : null;
};
const fmtDate = (v: unknown) => {
  const s = str(v);
  if (/^\d{4}-\d{2}-\d{2}T/.test(s)) {
    const d = new Date(s);
    return d.toLocaleDateString("pt-BR", { timeZone: "America/Belem" });
  }
  return s;
};
/** Célula de hora pura da planilha (serial 1899-12-30, fuso UTC-3) vira HH:MM:SS. */
const fmtStamp = (v: unknown) => {
  const s = str(v);
  const m = /^1899-12-30T(\d{2}):(\d{2}):(\d{2})/.exec(s);
  if (m) {
    const [h = "0", mi = "0", se = "0"] = m.slice(1);
    const t = new Date(Date.UTC(1899, 11, 30, +h, +mi, +se) - 3 * 3600_000);
    return t.toISOString().slice(11, 19);
  }
  return fmtDate(v);
};

export function parseRows(data: unknown[][]): Vehicle[] {
  return data.map((r, i) => ({ r, i })).slice(1).filter(({ r }) => r.some((c) => str(c) !== "")).map(({ r, i }) => ({
    id: String(i),
    condutor: str(r[0]), atividade: str(r[1]), supervisor: str(r[2]), lider: str(r[3]), placa: str(r[4]),
    modelo: str(r[5]), cota: str(r[6]), reboque: str(r[7]), cidade: str(r[8]), horario: str(r[9]),
    kmAntes: toKm(r[10]), kmAtual: toKm(r[11]), ultimaLavagem: fmtDate(r[12]), equipe: str(r[13]),
    obs: str(r[14]), statusOficina: str(r[15]), status: str(r[16]),
    ultimaModificacao: fmtDate(r[17]), horaModificacao: fmtStamp(r[18]),
  }));
}

export const kmRodados = (v: Pick<Vehicle, "kmAntes" | "kmAtual">) =>
  v.kmAntes != null && v.kmAtual != null && v.kmAtual >= v.kmAntes ? v.kmAtual - v.kmAntes : 0;

export type Situation = "circulacao" | "oficina" | "parado";
export function situation(v: Pick<Vehicle, "status" | "statusOficina">): Situation {
  const so = v.statusOficina.toUpperCase();
  const st = v.status.toUpperCase();
  if (/MANUTEN|REVIS|PE[ÇC]A|OFICINA|OR[ÇC]AMENTO/.test(so) || /OFICINA|MANUTEN|REVIS/.test(st)) return "oficina";
  if (st.includes("CIRCULA")) return "circulacao";
  return "parado";
}
export const SITUATION_LABEL: Record<Situation, string> = { circulacao: "Em circulação", oficina: "Oficina / Revisão", parado: "Parado" };

export function toCsv(rows: Vehicle[]) {
  const head = [...HEADERS, "KM RODADOS"];
  const esc = (v: unknown) => `"${String(v ?? "").replace(/"/g, '""')}"`;
  const lines = rows.map((v) => [v.condutor, v.atividade, v.supervisor, v.lider, v.placa, v.modelo, v.cota, v.reboque, v.cidade, v.horario, v.kmAntes ?? "", v.kmAtual ?? "", v.ultimaLavagem, v.equipe, v.obs, v.statusOficina, v.status, v.ultimaModificacao, v.horaModificacao, kmRodados(v)].map(esc).join(";"));
  return "\uFEFF" + [head.map(esc).join(";"), ...lines].join("\n");
}

/** Campos que o usuário pode editar no pop-up. Só a data e a hora da modificação são automáticas. */
export const EDITABLE_FIELDS = [
  "condutor", "atividade", "supervisor", "lider", "placa", "modelo", "cota", "reboque", "cidade", "horario",
  "kmAntes", "kmAtual", "ultimaLavagem", "equipe", "obs", "statusOficina", "status",
] as const;
export type EditableField = (typeof EDITABLE_FIELDS)[number];
export type TextKey = Exclude<keyof Vehicle, "id" | "kmAntes" | "kmAtual" | "ultimaModificacao" | "horaModificacao">;
export const AUTOMATIC_FIELDS = ["ultimaModificacao", "horaModificacao"] as const;

/** Coluna da planilha (0 a 18) de cada campo editável; 17 = ult. modificação, 18 = hora modificação. */
export const COLUMN_INDEX: Record<EditableField, number> = {
  condutor: 0, atividade: 1, supervisor: 2, lider: 3, placa: 4, modelo: 5, cota: 6, reboque: 7, cidade: 8, horario: 9,
  kmAntes: 10, kmAtual: 11, ultimaLavagem: 12, equipe: 13, obs: 14, statusOficina: 15, status: 16,
};

/** Corpo enviado ao Webhook: todos os campos editáveis, nunca os automáticos. */
export function toSheetPayload(v: Vehicle): Record<EditableField, string | number | null> {
  const p = {} as Record<EditableField, string | number | null>;
  for (const f of EDITABLE_FIELDS) p[f] = v[f];
  return p;
}

/** Aplica as edições na linha da planilha preservando as colunas automáticas. */
export function applyToRow(row: string[], v: Vehicle): string[] {
  const out = [...row];
  for (const f of EDITABLE_FIELDS) {
    const i = COLUMN_INDEX[f];
    while (out.length <= i) out.push("");
    const val = v[f];
    out[i] = val == null ? "" : typeof val === "number" ? String(val) : val;
  }
  return out;
}
