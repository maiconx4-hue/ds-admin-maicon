import { createFileRoute, Link, redirect } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { ArrowLeft, Trash2, UserPlus } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export const Route = createFileRoute("/_authenticated/acessos")({
  beforeLoad: ({ context }) => { if (!context.access.isAdmin) throw redirect({ to: "/" }); },
  head: () => ({
    meta: [
      { title: "Acessos autorizados — Frota Painel" },
      { name: "description", content: "Gerencie quem pode entrar no painel de frota." },
      { property: "og:title", content: "Acessos autorizados — Frota Painel" },
      { property: "og:description", content: "Gerencie quem pode entrar no painel de frota." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AccessPage,
});

function AccessPage() {
  const qc = useQueryClient();
  const { access } = Route.useRouteContext();
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<"user" | "admin">("user");
  const list = useQuery({
    queryKey: ["authorized_emails"],
    queryFn: async () => {
      const { data, error } = await supabase.from("authorized_emails").select("*").order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });
  const add = useMutation({
    mutationFn: async () => {
      const e = email.trim().toLowerCase();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e)) throw new Error("E-mail inválido");
      const { error } = await supabase.from("authorized_emails").upsert({ email: e, role });
      if (error) throw error;
    },
    onSuccess: () => { setEmail(""); toast.success("Acesso liberado."); void qc.invalidateQueries({ queryKey: ["authorized_emails"] }); },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Não foi possível salvar."),
  });
  const del = useMutation({
    mutationFn: async (e: string) => {
      const { error } = await supabase.from("authorized_emails").delete().eq("email", e);
      if (error) throw error;
    },
    onSuccess: () => { toast.success("Acesso removido."); void qc.invalidateQueries({ queryKey: ["authorized_emails"] }); },
    onError: () => toast.error("Não foi possível remover."),
  });

  return (
    <div className="min-h-screen bg-background">
      <div className="mx-auto max-w-3xl px-4 py-8">
        <Link to="/" className="mb-6 inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"><ArrowLeft className="size-4" /> Voltar ao painel</Link>
        <h1 className="text-2xl font-bold tracking-tight">Acessos autorizados</h1>
        <p className="mt-1 text-sm text-muted-foreground">Contas Google liberadas aqui entram direto no painel no primeiro acesso.</p>

        <form className="mt-6 flex flex-col gap-2 rounded-xl border bg-card p-4 sm:flex-row" onSubmit={(ev) => { ev.preventDefault(); add.mutate(); }}>
          <Input type="email" placeholder="nome@gmail.com" value={email} onChange={(e) => setEmail(e.target.value)} className="sm:flex-1" aria-label="E-mail" />
          <select value={role} onChange={(e) => setRole(e.target.value as "user" | "admin")} className="h-9 rounded-md border bg-background px-3 text-sm" aria-label="Perfil">
            <option value="user">Usuário</option>
            <option value="admin">Administrador</option>
          </select>
          <Button type="submit" disabled={add.isPending}><UserPlus /> Liberar acesso</Button>
        </form>

        <div className="mt-6 divide-y rounded-xl border bg-card">
          {list.isLoading && <div className="p-4 text-sm text-muted-foreground">Carregando…</div>}
          {list.data?.length === 0 && <div className="p-4 text-sm text-muted-foreground">Nenhum e-mail liberado ainda.</div>}
          {list.data?.map((r) => (
            <div key={r.email} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 p-3">
              <div className="min-w-0">
                <div className="truncate text-sm font-medium">{r.email}</div>
                <div className="text-xs text-muted-foreground">{r.role === "admin" ? "Administrador" : "Usuário"}</div>
              </div>
              <Button size="icon" variant="ghost" aria-label={`Remover ${r.email}`} disabled={r.email === access.email.toLowerCase() || del.isPending} onClick={() => { if (confirm(`Remover acesso de ${r.email}?`)) del.mutate(r.email); }}>
                <Trash2 />
              </Button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
