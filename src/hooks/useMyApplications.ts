import { useEffect, useState, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";

export type MyApp = {
  pet_id: string;
  type: "adopt" | "foster";
  status: "new" | "reviewing" | "in_trial" | "approved" | "rejected" | "archived";
  created_at: string;
};

const KEY = "pawmance.myApplications";

const readLocal = (): MyApp[] => {
  try { return JSON.parse(localStorage.getItem(KEY) || "[]"); } catch { return []; }
};
const writeLocal = (apps: MyApp[]) => localStorage.setItem(KEY, JSON.stringify(apps));

export function recordSubmittedApplication(a: MyApp) {
  const prev = readLocal().filter((x) => !(x.pet_id === a.pet_id && x.type === a.type));
  writeLocal([a, ...prev]);
  window.dispatchEvent(new Event("pawmance:applications"));
}

export function useMyApplications() {
  const [apps, setApps] = useState<MyApp[]>(() => readLocal());

  const refresh = useCallback(async () => {
    const local = readLocal();
    const { data: userData } = await supabase.auth.getUser();
    const uid = userData.user?.id;
    if (!uid) { setApps(local); return; }
    const { data } = await supabase
      .from("applications")
      .select("pet_id,type,status,created_at")
      .eq("user_id", uid);
    const remote: MyApp[] = (data ?? []).filter((r: any) => r.pet_id) as MyApp[];
    // Merge: prefer remote (server-authoritative status), keep local-only entries
    const merged = [...remote];
    for (const l of local) {
      if (!remote.find((r) => r.pet_id === l.pet_id && r.type === l.type)) merged.push(l);
    }
    setApps(merged);
  }, []);

  useEffect(() => {
    refresh();
    const handler = () => refresh();
    window.addEventListener("pawmance:applications", handler);
    return () => window.removeEventListener("pawmance:applications", handler);
  }, [refresh]);

  const byPet = new Map<string, MyApp[]>();
  for (const a of apps) {
    const list = byPet.get(a.pet_id) ?? [];
    list.push(a);
    byPet.set(a.pet_id, list);
  }
  return { apps, byPet, refresh };
}
