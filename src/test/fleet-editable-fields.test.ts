import { describe, expect, it } from "vitest";

import {
  AUTOMATIC_FIELDS,
  COLUMN_INDEX,
  EDITABLE_FIELDS,
  applyToRow,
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
  horario: "07:00-17:00",
  kmAntes: 12000,
  kmAtual: 12150,
  ultimaLavagem: "01/12/2026",
  equipe: "EQUIPE A",
  obs: "trocar pneu",
  statusOficina: "DISPONÍVEL",
  status: "EM CIRCULAÇÃO",
};

describe("edição rápida: campos editáveis x automáticos", () => {
  it("manda à planilha todos os campos editáveis e nenhum automático", () => {
    const p = toSheetPayload(vehicle);
    expect(Object.keys(p).sort()).toEqual([...EDITABLE_FIELDS].sort());
    for (const f of AUTOMATIC_FIELDS) expect(p).not.toHaveProperty(f);
    expect(p.placa).toBe("SYH7F34");
    expect(p.kmAtual).toBe(12150);
  });

  it("grava cada campo editável na sua coluna e preserva horário e última lavagem", () => {
    const row = ["", "", "", "", "", "", "", "", "", "07:00-17:00", "", "", "01/12/2026", "", "", "", ""];
    const next = applyToRow(row, vehicle);
    expect(next[COLUMN_INDEX.condutor]).toBe("IVAN ALVES LUSTOSA");
    expect(next[COLUMN_INDEX.equipe]).toBe("EQUIPE A");
    expect(next[COLUMN_INDEX.kmAtual]).toBe("12150");
    expect(next[9]).toBe("07:00-17:00");
    expect(next[12]).toBe("01/12/2026");
  });

  it("deixa vazias as colunas de km quando não há valor", () => {
    const next = applyToRow(Array(17).fill(""), { ...vehicle, kmAntes: null, kmAtual: null });
    expect(next[COLUMN_INDEX.kmAntes]).toBe("");
    expect(next[COLUMN_INDEX.kmAtual]).toBe("");
  });
});
