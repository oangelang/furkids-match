import { useEffect, useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PawLogo } from "@/components/PawLogo";
import { toast } from "sonner";

export default function AuthPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    document.title = "Sign in · Furkids admin";
  }, []);

  useEffect(() => {
    if (user) navigate("/admin", { replace: true });
  }, [user, navigate]);

  const signInGoogle = async () => {
    setBusy(true);
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: window.location.origin + "/admin" },
    });
    setBusy(false);
    if (error) toast.error("Google sign-in failed.");
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    if (mode === "signup") {
      const { error } = await supabase.auth.signUp({
        email, password,
        options: { emailRedirectTo: window.location.origin + "/admin" },
      });
      setBusy(false);
      if (error) return toast.error(error.message);
      toast.success("Account created — check your email if confirmation is required.");
    } else {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      setBusy(false);
      if (error) return toast.error(error.message);
      navigate("/admin");
    }
  };

  return (
    <div className="min-h-screen grid place-items-center px-5 py-10 bg-background">
      <div className="w-full max-w-sm">
        <Link to="/" className="flex items-center gap-2.5 mb-8 justify-center">
          <div className="size-10 rounded-2xl grad-warm grid place-items-center text-primary-foreground shadow-soft">
            <PawLogo className="size-5" />
          </div>
          <div className="leading-tight">
            <div className="font-display font-black text-xl text-secondary">Pawmance</div>
            <div className="text-[11px] uppercase tracking-[0.18em] text-muted-foreground">Furkids Sanctuary</div>
          </div>
        </Link>

        <div className="bg-card border border-border rounded-3xl shadow-card p-6">
          <h1 className="font-display font-black text-2xl text-secondary">
            {mode === "signin" ? "Sign in" : "Create account"}
          </h1>
          <p className="text-sm text-muted-foreground mb-5">
            Furkids staff use this to access the admin panel.
          </p>

          <Button onClick={signInGoogle} disabled={busy} variant="outline" className="w-full font-bold mb-4">
            Continue with Google
          </Button>

          <div className="relative my-2 text-center">
            <span className="text-[11px] uppercase tracking-wide text-muted-foreground bg-card px-2">or email</span>
          </div>

          <form onSubmit={submit} className="space-y-3 mt-4">
            <div className="space-y-1.5">
              <Label className="text-xs font-bold uppercase tracking-wide">Email</Label>
              <Input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs font-bold uppercase tracking-wide">Password</Label>
              <Input type="password" required minLength={6} value={password} onChange={(e) => setPassword(e.target.value)} />
            </div>
            <Button disabled={busy} type="submit" className="w-full grad-warm text-primary-foreground border-0 font-bold">
              {busy ? "…" : mode === "signin" ? "Sign in" : "Sign up"}
            </Button>
          </form>

          <button
            onClick={() => setMode(mode === "signin" ? "signup" : "signin")}
            className="text-xs text-muted-foreground hover:text-secondary mt-5 w-full text-center"
          >
            {mode === "signin" ? "Need an account? Sign up" : "Already have an account? Sign in"}
          </button>
        </div>

        <Link to="/" className="block text-center text-xs text-muted-foreground mt-6 hover:text-secondary">
          ← Back to Pawmance
        </Link>
      </div>
    </div>
  );
}