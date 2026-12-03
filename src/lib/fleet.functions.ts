import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

async function assertAuthorized(supabase: { from: (t: "user_roles") => any }, userId: string) {
  const { data } = await supabase.from("user_roles").select("role").eq("user_id", userId);
  if (!data || data.length === 0) throw new Error("Acesso não autorizado");
}

const WEBHOOK = "https://script.google.com/macros/s/AKfycby8lh9fla2XLa3n8_SKcSzM7FwNxomv9oVdw_TlFfRrttHWggonBtxgFlI0s4fzITZW/exec";

export const getFleet = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth]).handler(async ({ context }) => {
  await assertAuthorized(context.supabase, context.userId);
  try {
    const res = await fetch(`${WEBHOOK}?t=${Date.now()}`, { redirect: "follow", cache: "no-store", signal: AbortSignal.timeout(25_000) });
    if (!res.ok) {
      console.error(`Webhook GET failed [${res.status}]: ${await res.text()}`);
      return { rows: [] as string[][], error: "Não foi possível ler a planilha.", at: Date.now() };
    }
    const json = (await res.json()) as { success?: boolean; data?: unknown[][] };
    const rows = (json.data ?? []).map((r) => r.map((c) => (c == null ? "" : String(c))));
    return { rows, error: null as string | null, at: Date.now() };
  } catch (e) {
    console.error(e);
    return { rows: [] as string[][], error: "Falha de conexão com a planilha.", at: Date.now() };
  }
});

const saveSchema = z.object({
  condutor: z.string().max(200),
  atividade: z.string().max(200),
  supervisor: z.string().max(200),
  lider: z.string().max(200),
  placa: z.string().min(1).max(20),
  modelo: z.string().max(200),
  cota: z.string().max(100),
  reboque: z.string().max(100),
  cidade: z.string().max(100),
  horario: z.string().max(100),
  equipe: z.string().max(200),
  kmAntes: z.number().nullable(),
  kmAtual: z.number().nullable(),
  ultimaLavagem: z.string().max(100),
  obs: z.string().max(2000),
  statusOficina: z.string().max(100),
  status: z.string().max(100),
});

export const saveVehicle = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => saveSchema.parse(d))
  .handler(async ({ data, context }) => {
    await assertAuthorized(context.supabase, context.userId);
    const res = await fetch(WEBHOOK, {
      method: "POST",
      redirect: "follow",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify({ ...data, kmAntes: data.kmAntes ?? "", kmAtual: data.kmAtual ?? "" }),
    });
    const text = await res.text();
    if (!res.ok) {
      console.error(`Webhook POST failed [${res.status}]: ${text}`);
      return { ok: false, message: "A planilha recusou a gravação." };
    }
    try {
      const j = JSON.parse(text) as { success?: boolean; error?: string; message?: string };
      if (j.success === false) return { ok: false, message: j.error ?? j.message ?? "A planilha recusou a gravação." };
    } catch { /* non-JSON reply treated as success */ }
    return { ok: true, message: "Salvo na planilha." };
  });
