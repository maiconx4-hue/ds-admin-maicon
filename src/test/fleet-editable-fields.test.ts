import { describe, expect, it } from "vitest";

import {
  AUTOMATIC_FIELDS,
  COLUMN_INDEX,
  EDITABLE_FIELDS,
  HEADERS,
  applyToRow,
  parseRows,
  toSheetPayload,
  type Vehicle,
} from "@/lib/fleet";

const vehicle: Vehicle = {
  id: "3",
  condutor: "IVAN ALVES LUSTOSA",
  atividade: "ENTREGA",
  supervisor: "YURI UCHOA",
  lider: "CARLOS",
  placa: "SYH7F34",
  modelo: "FIORINO",
  cota: "100",
  reboque: "N",
  cidade: "BELEM",
  horario: "08h às 17:20h",
  kmAntes: 12000,
  kmAtual: 12150,
  ultimaLavagem: "11/09/2025",
  equipe: "EQUIPE A",
  obs: "trocar pneu",
  statusOficina: "DISPONÍVEL",
  status: "EM CIRCULAÇÃO",
  ultimaModificacao: "01/12/2026",
  horaModificacao: "11:26:47",
};

describe("edição rápida: só data e hora da modificação são travadas", () => {
  it("manda à planilha todos os campos editáveis e nenhum automático", () => {
    const p = toSheetPayload(vehicle);
    expect(Object.keys(p).sort()).toEqual([...EDITABLE_FIELDS].sort());
    for (const f of AUTOMATIC_FIELDS) expect(p).not.toHaveProperty(f);
    expect(p.horario).toBe("08h às 17:20h");
    expect(p.ultimaLavagem).toBe("11/09/2025");
    expect(p.kmAtual).toBe(12150);
  });

  it("grava cada campo editável na sua coluna e preserva as duas automáticas", () => {
    const row = [...Array(17).fill(""), "01/12/2026", "11:26:47"];
    const next = applyToRow(row, vehicle);
    expect(next[COLUMN_INDEX.condutor]).toBe("IVAN ALVES LUSTOSA");
    expect(next[COLUMN_INDEX.horario]).toBe("08h às 17:20h");
    expect(next[COLUMN_INDEX.ultimaLavagem]).toBe("11/09/2025");
    expect(next[COLUMN_INDEX.kmAtual]).toBe("12150");
    expect(next[17]).toBe("01/12/2026");
    expect(next[18]).toBe("11:26:47");
  });

  it("deixa vazias as colunas de km quando não há valor", () => {
    const next = applyToRow(Array(19).fill(""), { ...vehicle, kmAntes: null, kmAtual: null });
    expect(next[COLUMN_INDEX.kmAntes]).toBe("");
    expect(next[COLUMN_INDEX.kmAtual]).toBe("");
  });

  it("lê a data e a hora da modificação que a planilha devolve", () => {
    const row = [
      "A", "B", "C", "D", "E", "F", "G", "H", "I", "J", "100", "150",
      "2025-09-11T03:00:00.000Z", "K", "L", "M", "N",
      "2026-12-01T14:26:47.271Z", "1899-12-30T21:00:04.000Z",
    ];
    const rows = parseRows([HEADERS.slice(), row]);
    expect(rows).toHaveLength(1);
    expect(rows[0]?.ultimaModificacao).toBe("01/12/2026");
    expect(rows[0]?.horaModificacao).toBe("18:00:04");
  });
});
