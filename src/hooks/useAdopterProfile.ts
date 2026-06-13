import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";

export type AdopterProfile = {
  fullName: string;
  email: string;
  phone: string;
  hasKids: boolean;
  kidsAges: string;
  numDogs: number;
  numCats: number;
  yearsExperience: number;
  trainedDogs: boolean;
  lifestyle: "" | "work_from_home" | "stay_at_home" | "office" | "hybrid";
  home: "" | "villa_yard" | "villa_no_yard" | "apartment" | "compound";
  yearsCats: number;
  yearsFostering: number;
  yearsRescuing: number;
  location: "" | "qatar" | "other";
  countryOther: string;
  city: string;
  nationality: string;
  profession: string;
  ageYears: number;
  whatsapp: string;
  emergencyContact: string;
  primaryAdopterName: string;
  address: string;
  accommodationType: "" | "own_villa" | "apartment" | "studio" | "shared_villa" | "shared_apartment" | "other";
  accommodationAllowsPets: boolean;
  householdDescription: string;
  currentPets: string;
  pastPets: string;
  allergies: boolean;
  yearsInQatar: number;
  plannedStayYears: number;
  notes: string;
};

const KEY = "pawmance.adopter";

export const emptyAdopter: AdopterProfile = {
  fullName: "", email: "", phone: "",
  hasKids: false, kidsAges: "",
  numDogs: 0, numCats: 0,
  yearsExperience: 0, trainedDogs: false,
  lifestyle: "", home: "", notes: "",
  yearsCats: 0, yearsFostering: 0, yearsRescuing: 0,
  location: "", countryOther: "", city: "",
  nationality: "", profession: "", ageYears: 0,
  whatsapp: "", emergencyContact: "", primaryAdopterName: "",
  address: "", accommodationType: "", accommodationAllowsPets: false,
  householdDescription: "", currentPets: "", pastPets: "",
  allergies: false, yearsInQatar: 0, plannedStayYears: 0,
};

export const accommodationLabel: Record<AdopterProfile["accommodationType"], string> = {
  "": "—",
  own_villa: "Own villa (not shared)",
  apartment: "Apartment",
  studio: "Studio",
  shared_villa: "Shared villa",
  shared_apartment: "Shared apartment",
  other: "Other",
};

export const lifestyleLabel: Record<AdopterProfile["lifestyle"], string> = {
  "": "—",
  work_from_home: "Work from home",
  stay_at_home: "Stay-at-home",
  office: "Office-based",
  hybrid: "Hybrid",
};

export const homeLabel: Record<AdopterProfile["home"], string> = {
  "": "—",
  villa_yard: "Villa with yard",
  villa_no_yard: "Villa without yard",
  apartment: "Apartment",
  compound: "Compound",
};

export function useAdopterProfile() {
  const [profile, setProfile] = useState<AdopterProfile>(() => {
    try {
      const v = localStorage.getItem(KEY);
      return v ? { ...emptyAdopter, ...JSON.parse(v) } : emptyAdopter;
    } catch { return emptyAdopter; }
  });
  useEffect(() => { localStorage.setItem(KEY, JSON.stringify(profile)); }, [profile]);

  // Auto-save to server (keyed by email) so it can be resumed via magic link.
  // Debounced. Only runs once email looks valid and full name is set.
  useEffect(() => {
    const email = profile.email.trim().toLowerCase();
    if (!/.+@.+\..+/.test(email) || profile.fullName.trim().length < 2) return;
    const t = setTimeout(() => {
      supabase.functions.invoke("save-adopter-profile", {
        body: { email, profile },
      }).catch(() => { /* silent — purely a convenience */ });
    }, 1500);
    return () => clearTimeout(t);
  }, [profile]);

  const isComplete = profile.fullName.trim().length > 1 && /.+@.+\..+/.test(profile.email);
  return { profile, setProfile, isComplete };
}

/** Ask the server to email a magic link to resume this profile on another device. */
export async function requestResumeLink(email: string) {
  const e = email.trim().toLowerCase();
  if (!/.+@.+\..+/.test(e)) throw new Error("Enter a valid email first.");
  const { error } = await supabase.functions.invoke("send-resume-link", {
    body: { email: e, origin: window.location.origin },
  });
  if (error) throw error;
}