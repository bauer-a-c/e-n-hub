import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Logo } from "@/components/hub/Logo";

export const Route = createFileRoute("/reset-password")({
  head: () => ({ meta: [
    { title: "Neues Passwort – Trafo-Hub" }, { name: "description", content: "Neues Passwort für den Trafo-Hub setzen." },
    { property: "og:title", content: "Neues Passwort – Trafo-Hub" }, { property: "og:description", content: "Neues Passwort setzen." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" },
  ] }),
  component: Reset,
});

function Reset() {
  const [pw, setPw] = useState(""); const nav = useNavigate();
  return (
    <div className="flex min-h-screen items-center justify-center bg-muted px-4">
      <form className="w-full max-w-sm space-y-4 rounded-md border bg-card p-8" onSubmit={async (e) => {
        e.preventDefault();
        const { error } = await supabase.auth.updateUser({ password: pw });
        if (error) return void toast.error(error.message);
        toast.success("Passwort geändert."); nav({ to: "/dashboard" });
      }}>
        <Logo className="mb-4 h-12" />
        <h1 className="text-2xl">Neues Passwort</h1>
        <Input type="password" minLength={8} value={pw} onChange={(e) => setPw(e.target.value)} required />
        <Button className="w-full">Speichern</Button>
      </form>
    </div>
  );
}
