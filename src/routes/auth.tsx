import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Logo } from "@/components/hub/Logo";

export const Route = createFileRoute("/auth")({
  head: () => ({ meta: [
    { title: "Anmelden – Trafo-Hub" }, { name: "description", content: "Persönliche Anmeldung zum Trafo-Hub." },
    { property: "og:title", content: "Anmelden – Trafo-Hub" }, { property: "og:description", content: "Persönliche Anmeldung zum Trafo-Hub." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" },
  ] }),
  component: AuthPage,
});

function AuthPage() {
  const nav = useNavigate();
  const [mode, setMode] = useState<"login" | "signup" | "reset">("login");
  const [email, setEmail] = useState(""); const [password, setPassword] = useState(""); const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault(); setBusy(true);
    try {
      if (mode === "login") {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error; nav({ to: "/dashboard" });
      } else if (mode === "signup") {
        const { error } = await supabase.auth.signUp({ email, password, options: { emailRedirectTo: window.location.origin, data: { full_name: name } } });
        if (error) throw error; toast.success("Bitte bestätige deine E-Mail. Danach schaltet die Administration dich frei.");
      } else {
        const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: `${window.location.origin}/reset-password` });
        if (error) throw error; toast.success("Link zum Zurücksetzen wurde versendet.");
      }
    } catch (err: any) { toast.error(err.message ?? "Fehler"); } finally { setBusy(false); }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-muted px-4">
      <div className="w-full max-w-sm rounded-md border bg-card p-8 shadow-sm">
        <Logo className="mb-8 h-12" />
        <h1 className="mb-6 text-2xl">{mode === "login" ? "Anmelden" : mode === "signup" ? "Zugang beantragen" : "Passwort zurücksetzen"}</h1>
        <form onSubmit={submit} className="space-y-4">
          {mode === "signup" && <div><Label>Name</Label><Input value={name} onChange={(e) => setName(e.target.value)} required /></div>}
          <div><Label>E-Mail</Label><Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required /></div>
          {mode !== "reset" && <div><Label>Passwort</Label><Input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required minLength={8} /></div>}
          <Button className="w-full" disabled={busy}>{mode === "login" ? "Anmelden" : mode === "signup" ? "Registrieren" : "Link senden"}</Button>
        </form>
        <div className="mt-6 flex justify-between text-sm text-muted-foreground">
          {mode !== "login" ? <button onClick={() => setMode("login")}>Zur Anmeldung</button> : <button onClick={() => setMode("reset")}>Passwort vergessen?</button>}
          {mode === "login" && <button onClick={() => setMode("signup")}>Zugang beantragen</button>}
        </div>
      </div>
    </div>
  );
}
