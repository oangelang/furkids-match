import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { emptyAdopter } from "@/hooks/useAdopterProfile";

const KEY = "pawmance.adopter";

export default function Resume() {
  const [params] = useSearchParams();
  const token = params.get("token") ?? "";
  const [state, setState] = useState<"loading" | "ok" | "error">("loading");
  const [msg, setMsg] = useState("");
  const [email, setEmail] = useState("");

  useEffect(() => {
    (async () => {
      if (!token) { setState("error"); setMsg("This link is missing its token."); return; }
      try {
        const { data, error } = await supabase.functions.invoke("resume-profile", {
          method: "GET",
        } as any);
        // functions.invoke can't add query params reliably — use direct fetch
        const supabaseUrl = (import.meta as any).env.VITE_SUPABASE_URL;
        const anon = (import.meta as any).env.VITE_SUPABASE_PUBLISHABLE_KEY;
        const res = await fetch(`${supabaseUrl}/functions/v1/resume-profile?token=${encodeURIComponent(token)}`, {
          headers: { apikey: anon, Authorization: `Bearer ${anon}` },
        });
        if (!res.ok) {
          const j = await res.json().catch(() => ({}));
          throw new Error(j.error || `Couldn't load (${res.status})`);
        }
        const j = await res.json();
        const merged = { ...emptyAdopter, ...(j.profile ?? {}), email: j.email };
        localStorage.setItem(KEY, JSON.stringify(merged));
        setEmail(j.email);
        setState("ok");
      } catch (e: any) {
        setState("error");
        setMsg(e?.message ?? "Couldn't load your profile.");
      }
    })();
  }, [token]);

  return (
    <div className="min-h-screen grid place-items-center bg-background p-6">
      <div className="max-w-sm w-full bg-card border border-border rounded-3xl shadow-soft p-6 text-center space-y-4">
        {state === "loading" && (
          <>
            <div className="text-4xl">🐾</div>
            <p className="text-sm text-muted-foreground">Loading your profile…</p>
          </>
        )}
        {state === "ok" && (
          <>
            <div className="text-4xl">🎉</div>
            <h1 className="font-display font-black text-2xl text-secondary">You're back in</h1>
            <p className="text-sm text-muted-foreground">Profile loaded for <b>{email}</b>. Continue where you left off.</p>
            <Link to="/"><Button className="w-full grad-warm text-primary-foreground border-0 rounded-2xl font-bold">Open Pawmance</Button></Link>
          </>
        )}
        {state === "error" && (
          <>
            <div className="text-4xl">😿</div>
            <h1 className="font-display font-black text-xl text-secondary">Link not valid</h1>
            <p className="text-sm text-muted-foreground">{msg} Request a new link from the app.</p>
            <Link to="/"><Button variant="outline" className="w-full rounded-2xl">Back to Pawmance</Button></Link>
          </>
        )}
      </div>
    </div>
  );
}