import { useEffect, useState, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { petToDog, type Dog } from "@/data/dogs";

export function usePets(species: "dog" | "cat" = "dog") {
  const [dogs, setDogs] = useState<Dog[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    const { data } = await supabase
      .from("pets")
      .select("*, pet_photos(url, position)")
      .eq("species", species)
      .eq("published", true)
      .eq("adopted", false)
      .order("created_at", { ascending: true });
    const mapped: Dog[] = (data ?? []).map((p: any) => {
      const photos = ((p.pet_photos ?? []) as Array<{ url: string; position: number }>)
        .sort((a, b) => a.position - b.position)
        .map((x) => x.url);
      return petToDog(p, photos);
    });
    setDogs(mapped);
    setLoading(false);
  }, [species]);

  useEffect(() => { load(); }, [load]);

  return { dogs, loading, reload: load };
}