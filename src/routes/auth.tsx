import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { ShieldAlert } from "lucide-react";
import { lovable } from "@/integrations/lovable/index";
import { supabase } from "@/integrations/supabase/client";
import { getAccess } from "@/lib/access";
import { BrandLogo } from "@/components/BrandLogo";

export const Route = createFileRoute("/auth")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Entrar — Frota Painel · Você Telecom" },
      { name: "description", content: "Acesso restrito ao painel de frota da Você Telecom." },
      { property: "og:title", content: "Entrar — Frota Painel" },
      { property: "og:description", content: "Acesso restrito ao painel de frota da Você Telecom." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AuthPage,
});

const GoogleG = () => (
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.480-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"/><path fill="#34A853" d="M12 24c3.24 0 5.950-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"/><path fill="#FBBC05" d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"/><path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"/></svg>
);

function AuthPage() {
  const navigate = useNavigate();
  const [state, setState] = useState<"checking" | "idle" | "busy" | "denied">("checking");
  const [email, setEmail] = useState("");
  const [err, setErr] = useState("");

  async function check() {
    const a = await getAccess();
    if (!a) return setState("idle");
    if (a.authorized) return navigate({ to: "/", replace: true });
    setEmail(a.email);
    setState("denied");
  }

  useEffect(() => {
    void check();
    const { data } = supabase.auth.onAuthStateChange((ev) => { if (ev === "SIGNED_IN") void check(); });
    return () => data.subscription.unsubscribe();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function signIn() {
    setErr(""); setState("busy");
    const r = await lovable.auth.signInWithOAuth("google", { redirect_uri: window.location.origin + "/auth", extraParams: { prompt: "select_account" } });
    if (r.error) { setErr("Não foi possível entrar com o Google. Tente novamente."); setState("idle"); return; }
    if (r.redirected) return;
    await check();
  }

  async function signOut() { await supabase.auth.signOut(); setEmail(""); setState("idle"); }

  return (
    <div className="dark min-h-screen bg-background text-foreground">
      <div className="pointer-events-none fixed inset-0 bg-[radial-gradient(60%_50%_at_50%_0%,var(--brand-glow),transparent)]" />
      <main className="relative mx-auto flex min-h-screen max-w-md flex-col items-center justify-center px-6">
        <BrandLogo className="mb-10" />
        <div className="w-full rounded-2xl border bg-card/80 p-8 shadow-2xl backdrop-blur">
          {state === "denied" ? (
            <div className="text-center">
              <ShieldAlert className="mx-auto mb-3 size-10 text-brand" />
              <h1 className="text-xl font-semibold">Acesso não autorizado</h1>
              <p className="mt-2 text-sm text-muted-foreground">
                A conta <span className="font-medium text-foreground">{email}</span> ainda não foi liberada pelo administrador. Peça a liberação e tente de novo.
              </p>
              <button onClick={signOut} className="mt-6 w-full rounded-lg border px-4 py-2.5 text-sm font-medium hover:bg-accent">Entrar com outra conta</button>
            </div>
          ) : (
            <>
              <h1 className="text-xl font-semibold">Painel de Frota</h1>
              <p className="mt-1 text-sm text-muted-foreground">Acesso restrito. Entre com sua conta Google autorizada.</p>
              <button
                onClick={signIn}
                disabled={state !== "idle"}
                className="mt-6 flex w-full items-center justify-center gap-[10px] rounded-lg border border-[#8E918F] bg-[#131314] px-3 py-2.5 text-sm font-medium text-[#E3E3E3] transition-opacity hover:opacity-90 disabled:opacity-60"
              >
                <GoogleG />
                {state === "checking" ? "Verificando…" : state === "busy" ? "Entrando…" : "Entrar com o Google"}
              </button>
              {err && <p className="mt-3 text-center text-sm text-destructive">{err}</p>}
            </>
          )}
        </div>
        <p className="mt-6 text-xs text-muted-foreground">© Você Telecom · Gestão de Frota</p>
      </main>
    </div>
  );
}
