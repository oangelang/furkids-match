export type Dog = {
  id: string;
  name: string;
  age: number;
  ageLabel: string;
  sex: "Male" | "Female";
  size: "Small" | "Medium" | "Large";
  weightKg: string;
  breed: string;
  energy: 1 | 2 | 3 | 4 | 5;
  vaccinated: boolean;
  neutered: boolean;
  goodWithKids: boolean;
  goodWithDogs: boolean;
  goodWithCats: boolean;
  ownerExperience: boolean;
  medical?: string;
  rescued: string;
  photo: string;
  photos: string[];
  bio: string;
  bonded?: string;
  intakeDate?: string;
  longBio?: string;
};

type PetRow = {
  id: string;
  name: string;
  sex: string | null;
  age_label: string | null;
  age_years: number | string | null;
  breed: string | null;
  weight_kg: number | string | null;
  energy: number | null;
  vaccinated: boolean;
  neutered: boolean;
  good_with_kids: boolean;
  good_with_dogs: boolean;
  good_with_cats: boolean;
  owner_experience: boolean;
  medical: string | null;
  story: string | null;
  bio: string | null;
  bonded_with: string | null;
  cover_photo: string | null;
  intake_date?: string | null;
  birth_date?: string | null;
  long_bio?: string | null;
};

const FALLBACK = "/placeholder.svg";

export function petToDog(p: PetRow, photos: string[] = []): Dog {
  const weight = p.weight_kg ? Number(p.weight_kg) : 0;
  const size: Dog["size"] = weight && weight < 12 ? "Small" : weight && weight < 22 ? "Medium" : "Large";
  const list = photos.length ? photos : p.cover_photo ? [p.cover_photo] : [];
  // Prefer birth_date so age auto-updates every year. Fall back to stored age_years.
  let age = p.age_years ? Math.round(Number(p.age_years)) : 0;
  if (p.birth_date) {
    const bd = new Date(p.birth_date).getTime();
    if (!Number.isNaN(bd)) {
      const years = (Date.now() - bd) / (1000 * 60 * 60 * 24 * 365.25);
      age = Math.max(0, Math.floor(years));
    }
  } else if (!age && p.age_label) {
    // Fall back to the first number found in the age label, e.g. "2-3 yrs" -> 2.
    const m = String(p.age_label).match(/\d+/);
    if (m) age = parseInt(m[0], 10);
  }
  // Format intake_date as "Mon YYYY" so the UI can show "Rescued <date>".
  // Fall back to the legacy story text (stripped of any leading "Rescued").
  let rescued = "";
  if (p.intake_date) {
    const d = new Date(p.intake_date);
    if (!Number.isNaN(d.getTime())) {
      rescued = d.toLocaleDateString(undefined, { month: "short", year: "numeric" });
    }
  }
  if (!rescued && p.story) {
    rescued = p.story.replace(/^\s*Rescued\s+/i, "").trim();
  }
  return {
    id: p.id,
    name: p.name,
    age,
    ageLabel: p.age_label ?? "—",
    sex: p.sex === "Female" ? "Female" : "Male",
    size,
    weightKg: p.weight_kg ? String(p.weight_kg) : "—",
    breed: p.breed ?? "Mixed",
    energy: ((p.energy as Dog["energy"]) ?? 3),
    vaccinated: p.vaccinated,
    neutered: p.neutered,
    goodWithKids: p.good_with_kids,
    goodWithDogs: p.good_with_dogs,
    goodWithCats: p.good_with_cats,
    ownerExperience: p.owner_experience,
    medical: p.medical ?? undefined,
    rescued,
    photo: list[0] ?? FALLBACK,
    photos: list,
    bio: p.bio ?? "",
    bonded: p.bonded_with ?? undefined,
    intakeDate: p.intake_date ?? undefined,
    longBio: p.long_bio ?? undefined,
  };
}

// Legacy static data kept for backwards compatibility — the app now reads from the database.
export const DOGS: Dog[] = [];
