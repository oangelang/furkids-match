import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { toast } from "sonner";
import { Download, LogOut, PawPrint, Plus, Trash2, X, Edit3, Inbox, Shield } from "lucide-react";
import { PawLogo } from "@/components/PawLogo";
import furkidsLogo from "@/assets/furkids-logo.png";

type Application = {
  id: string;
  created_at: string;
  pet_id: string | null;
  pet_name: string | null;
  type: "adopt" | "foster";
  status: "new" | "reviewing" | "in_trial" | "approved" | "rejected" | "archived";
  full_name: string;
  email: string;
  phone: string | null;
  message: string | null;
  adopter_profile: any;
  review_note: string | null;
  reviewed_by: string | null;
  reviewed_by_email: string | null;
  reviewed_at: string | null;
  status_history: Array<{ at: string; from: string; to: string; by: string | null; note: string | null }>;
};

type Pet = {
  id: string;
  species: "dog" | "cat";
  name: string;
  sex: string | null;
  age_label: string | null;
  age_years: number | null;
  breed: string | null;
  weight_kg: number | null;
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
  published: boolean;
  intake_date: string | null;
  birth_date: string | null;
  long_bio: string | null;
  adopted: boolean;
  adopted_at: string | null;
  pet_photos?: Array<{ id: string; url: string; position: number }>;
};

export default function Admin() {
  const { user, isAdmin, loading } = useAuth();
  const navigate = useNavigate();

  useEffect(() => { document.title = "Furkids admin"; }, []);

  useEffect(() => {
    if (!loading && !user) navigate("/auth", { replace: true });
  }, [user, loading, navigate]);

  if (loading) return <div className="min-h-screen grid place-items-center text-muted-foreground">Loading…</div>;
  if (!user) return null;
  if (!isAdmin) {
    return (
      <div className="min-h-screen grid place-items-center p-8 text-center">
        <div className="max-w-sm">
          <div className="size-16 mx-auto rounded-3xl grad-warm grid place-items-center text-primary-foreground mb-4">
            <PawLogo className="size-8" />
          </div>
          <h1 className="font-display text-2xl font-black text-secondary">Not an admin yet</h1>
          <p className="text-sm text-muted-foreground mt-2">
            Your account isn't on the Furkids staff allowlist. Ask an admin to add <b>{user.email}</b>, then sign back in.
          </p>
          <Button onClick={() => supabase.auth.signOut()} variant="outline" className="mt-6">Sign out</Button>
          <Link to="/" className="block mt-3 text-xs text-muted-foreground hover:text-secondary">← Back to Pawmance</Link>
        </div>
      </div>
    );
  }

  return <AdminPanel />;
}

function AdminPanel() {
  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-30 bg-card/95 backdrop-blur border-b border-border">
        <div className="max-w-5xl mx-auto px-4 py-3 flex items-center justify-between gap-3">
          <Link to="/" className="flex items-center gap-2">
            <img src={furkidsLogo} alt="Furkids Sanctuary" className="h-9 w-auto" />
            <div className="leading-tight">
              <div className="font-display font-black text-secondary">Furkids Admin</div>
              <div className="text-[10px] uppercase tracking-wider text-muted-foreground">Pawmance dashboard</div>
            </div>
          </Link>
          <Button variant="ghost" size="sm" onClick={() => supabase.auth.signOut()}>
            <LogOut className="size-4 mr-1" /> Sign out
          </Button>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 py-6">
        <Tabs defaultValue="apps">
          <TabsList>
            <TabsTrigger value="apps"><Inbox className="size-4 mr-1.5" /> Applications</TabsTrigger>
            <TabsTrigger value="pets"><PawPrint className="size-4 mr-1.5" /> Pets</TabsTrigger>
            <TabsTrigger value="admins"><Shield className="size-4 mr-1.5" /> Admins</TabsTrigger>
          </TabsList>
          <TabsContent value="apps" className="mt-4"><ApplicationsTab /></TabsContent>
          <TabsContent value="pets" className="mt-4"><PetsTab /></TabsContent>
          <TabsContent value="admins" className="mt-4"><AdminsTab /></TabsContent>
        </Tabs>
      </main>
    </div>
  );
}

/* ============ APPLICATIONS ============ */

const STATUS_OPTIONS: Application["status"][] = ["new", "reviewing", "in_trial", "approved", "rejected", "archived"];

const STATUS_LABEL: Record<Application["status"], string> = {
  new: "New",
  reviewing: "Reviewing",
  in_trial: "In Trial",
  approved: "Approved",
  rejected: "Rejected",
  archived: "Archived",
};

function ApplicationsTab() {
  const [apps, setApps] = useState<Application[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<"all" | Application["status"]>("all");
  const [typeFilter, setTypeFilter] = useState<"all" | "adopt" | "foster">("all");
  const { user } = useAuth();
  const [reviewFor, setReviewFor] = useState<{ app: Application; nextStatus: Application["status"] } | null>(null);
  const [reviewNote, setReviewNote] = useState("");

  const load = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from("applications").select("*").order("created_at", { ascending: false });
    if (error) toast.error(error.message);
    setApps((data ?? []) as unknown as Application[]);
    setLoading(false);
  };
  useEffect(() => { load(); }, []);

  const filtered = apps.filter(a =>
    (filter === "all" || a.status === filter) &&
    (typeFilter === "all" || a.type === typeFilter)
  );

  const requestStatusChange = (app: Application, nextStatus: Application["status"]) => {
    if (nextStatus === app.status) return;
    setReviewNote("");
    setReviewFor({ app, nextStatus });
  };

  const saveStatusChange = async () => {
    if (!reviewFor) return;
    const { app, nextStatus } = reviewFor;
    const noteRequired = nextStatus === "approved" || nextStatus === "rejected";
    if (noteRequired && !reviewNote.trim()) {
      toast.error("Please add a short note explaining the decision.");
      return;
    }
    const entry = {
      at: new Date().toISOString(),
      from: app.status,
      to: nextStatus,
      by: user?.email ?? null,
      note: reviewNote.trim() || null,
    };
    const history = [...(app.status_history ?? []), entry];
    const patch = {
      status: nextStatus,
      review_note: reviewNote.trim() || app.review_note,
      reviewed_by: user?.id ?? null,
      reviewed_by_email: user?.email ?? null,
      reviewed_at: entry.at,
      status_history: history,
    };
    const prev = apps;
    setApps(a => a.map(x => x.id === app.id ? { ...x, ...patch } as Application : x));
    const { error } = await supabase.from("applications").update(patch).eq("id", app.id);
    if (error) { toast.error(error.message); setApps(prev); return; }
    // Auto-unpublish the pet when an applicant moves into trial or is adopted
    if (app.pet_id && (nextStatus === "in_trial" || nextStatus === "approved")) {
      const { error: petErr } = await supabase.from("pets").update({ published: false }).eq("id", app.pet_id);
      if (petErr) toast.error(`Status saved, but couldn't unpublish pet: ${petErr.message}`);
      else toast.message(`${app.pet_name ?? "Pet"} hidden from the dashboard`);
    }
    toast.success(`Marked ${nextStatus}`);
    setReviewFor(null);
    setReviewNote("");
  };

  const remove = async (id: string) => {
    if (!confirm("Delete this application?")) return;
    const { error } = await supabase.from("applications").delete().eq("id", id);
    if (error) return toast.error(error.message);
    setApps(a => a.filter(x => x.id !== id));
  };

  const exportCsv = () => {
    const rows = filtered.map(a => ({
      submitted_at: new Date(a.created_at).toISOString(),
      type: a.type,
      status: a.status,
      pet: a.pet_name ?? "",
      full_name: a.full_name,
      email: a.email,
      phone: a.phone ?? "",
      whatsapp: a.adopter_profile?.whatsapp ?? "",
      emergency_contact: a.adopter_profile?.emergencyContact ?? "",
      nationality: a.adopter_profile?.nationality ?? "",
      profession: a.adopter_profile?.profession ?? "",
      age: a.adopter_profile?.ageYears ?? "",
      primary_adopter: a.adopter_profile?.primaryAdopterName ?? "",
      location: a.adopter_profile?.location === "qatar" ? "Qatar" : (a.adopter_profile?.countryOther ?? ""),
      city: a.adopter_profile?.city ?? "",
      years_in_qatar: a.adopter_profile?.yearsInQatar ?? "",
      planned_stay_yrs: a.adopter_profile?.plannedStayYears ?? "",
      address: a.adopter_profile?.address ?? "",
      accommodation: a.adopter_profile?.accommodationLabel ?? "",
      accommodation_allows_pets: a.adopter_profile?.accommodationAllowsPets ? "Yes" : "No",
      lifestyle: a.adopter_profile?.lifestyleLabel ?? "",
      kids_at_home: a.adopter_profile?.hasKids ? `Yes (${a.adopter_profile?.kidsAges || "n/a"})` : "No",
      household: a.adopter_profile?.householdDescription ?? "",
      dogs_at_home: a.adopter_profile?.numDogs ?? 0,
      cats_at_home: a.adopter_profile?.numCats ?? 0,
      current_pets: a.adopter_profile?.currentPets ?? "",
      past_pets: a.adopter_profile?.pastPets ?? "",
      allergies: a.adopter_profile?.allergies ? "Yes" : "No",
      years_experience: a.adopter_profile?.yearsExperience ?? 0,
      years_cats: a.adopter_profile?.yearsCats ?? 0,
      years_fostering: a.adopter_profile?.yearsFostering ?? 0,
      years_rescuing: a.adopter_profile?.yearsRescuing ?? 0,
      trained_dogs: a.adopter_profile?.trainedDogs ? "Yes" : "No",
      when_adopting: a.adopter_profile?.application?.whenAdopting ?? "",
      indoors: a.adopter_profile?.application?.indoorsLiving ? "Yes" : "No",
      sleep_location: a.adopter_profile?.application?.dogSleepLocation ?? "",
      work_plan: a.adopter_profile?.application?.workPlan ?? "",
      walks_twice_daily: a.adopter_profile?.application?.walkTwiceDaily ? "Yes" : "No",
      vaccinations_annual: a.adopter_profile?.application?.vaxAnnual ? "Yes" : "No",
      take_when_leaving: a.adopter_profile?.application?.takeWhenLeaving ?? "",
      reason_for_adopting: a.adopter_profile?.application?.reasonForAdopting ?? "",
      agreement_accepted: a.adopter_profile?.agreementsAccepted ? "Yes" : "No",
      notes: a.adopter_profile?.notes ?? "",
      message: a.message ?? "",
      review_note: a.review_note ?? "",
      reviewed_by: a.reviewed_by_email ?? "",
      reviewed_at: a.reviewed_at ?? "",
    }));
    downloadCsv(`furkids-applications-${todayStamp()}.csv`, rows);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2 justify-between">
        <div className="flex flex-wrap gap-2">
          <Select value={filter} onValueChange={(v) => setFilter(v as any)}>
            <SelectTrigger className="w-40"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All statuses</SelectItem>
              {STATUS_OPTIONS.map(s => <SelectItem key={s} value={s}>{STATUS_LABEL[s]}</SelectItem>)}
            </SelectContent>
          </Select>
          <Select value={typeFilter} onValueChange={(v) => setTypeFilter(v as any)}>
            <SelectTrigger className="w-36"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All types</SelectItem>
              <SelectItem value="adopt">Adopt</SelectItem>
              <SelectItem value="foster">Foster</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <Button variant="outline" onClick={exportCsv} disabled={!filtered.length}>
          <Download className="size-4 mr-1.5" /> Export CSV ({filtered.length})
        </Button>
      </div>

      {loading ? <p className="text-sm text-muted-foreground">Loading…</p> :
        filtered.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-border p-10 text-center text-muted-foreground">
            No applications match these filters yet.
          </div>
        ) : (
          <div className="space-y-3">
            {filtered.map(a => (
              <article key={a.id} className="rounded-2xl border border-border bg-card p-4 shadow-soft">
                <div className="flex items-start justify-between gap-3 flex-wrap">
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="font-display font-black text-lg text-secondary">{a.full_name}</h3>
                      <span className={`text-[10px] uppercase tracking-wide font-bold px-2 py-0.5 rounded-full ${
                        a.type === "adopt" ? "bg-primary/15 text-primary" : "bg-accent/30 text-secondary"
                      }`}>{a.type}</span>
                    </div>
                    <div className="text-xs text-muted-foreground mt-0.5">
                      {a.pet_name ? `Interested in ${a.pet_name} · ` : ""}{new Date(a.created_at).toLocaleString()}
                    </div>
                    <div className="text-sm mt-2">
                      <a href={`mailto:${a.email}`} className="text-primary hover:underline">{a.email}</a>
                      {a.phone && <span className="text-muted-foreground"> · {a.phone}</span>}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Select value={a.status} onValueChange={(v) => requestStatusChange(a, v as Application["status"])}>
                      <SelectTrigger className="w-32 h-8 text-xs"><SelectValue /></SelectTrigger>
                      <SelectContent>{STATUS_OPTIONS.map(s => <SelectItem key={s} value={s}>{STATUS_LABEL[s]}</SelectItem>)}</SelectContent>
                    </Select>
                    <Button size="icon" variant="ghost" onClick={() => remove(a.id)}><Trash2 className="size-4 text-destructive" /></Button>
                  </div>
                </div>

                <div className="grid grid-cols-2 md:grid-cols-4 gap-2 mt-3 text-xs">
                  <Info label="Lifestyle" value={a.adopter_profile?.lifestyleLabel} />
                  <Info label="Kids" value={a.adopter_profile?.hasKids ? `Yes ${a.adopter_profile?.kidsAges ? `(${a.adopter_profile.kidsAges})` : ""}` : "No"} />
                  <Info label="Pets at home" value={`${a.adopter_profile?.numDogs ?? 0} dogs · ${a.adopter_profile?.numCats ?? 0} cats`} />
                  <Info label="Years owning dogs" value={String(a.adopter_profile?.yearsExperience ?? 0)} />
                  <Info label="Trained dogs" value={a.adopter_profile?.trainedDogs ? "Yes" : "No"} />
                  <Info label="Location" value={a.adopter_profile?.location === "qatar" ? `Qatar · ${a.adopter_profile?.city || ""}` : (a.adopter_profile?.countryOther || a.adopter_profile?.city || "")} />
                  <Info label="Accommodation" value={a.adopter_profile?.accommodationLabel} />
                  <Info label="Walks 2×/day" value={a.adopter_profile?.application?.walkTwiceDaily ? "Yes" : "No"} />
                  <Info label="Indoors" value={a.adopter_profile?.application?.indoorsLiving ? "Yes" : "No"} />
                  <Info label="Takes dog if leaving" value={a.adopter_profile?.application?.takeWhenLeaving} />
                  <Info label="Agreement" value={a.adopter_profile?.agreementsAccepted ? "✓ Accepted" : "—"} />
                </div>

                {(a.message || a.adopter_profile?.notes) && (
                  <div className="mt-3 space-y-2">
                    {a.message && <Quote label="Message">{a.message}</Quote>}
                    {a.adopter_profile?.notes && <Quote label="Notes">{a.adopter_profile.notes}</Quote>}
                    {a.adopter_profile?.application?.reasonForAdopting && <Quote label={`Why ${a.pet_name || "this pet"}`}>{a.adopter_profile.application.reasonForAdopting}</Quote>}
                    {a.adopter_profile?.application?.workPlan && <Quote label="Work plan">{a.adopter_profile.application.workPlan}</Quote>}
                  </div>
                )}

                {a.review_note && (
                  <div className="mt-3 rounded-xl border border-primary/30 bg-primary/5 px-3 py-2">
                    <div className="text-[10px] uppercase tracking-wider text-primary font-bold">
                      Reviewer note · {a.reviewed_by_email ?? "admin"} {a.reviewed_at && `· ${new Date(a.reviewed_at).toLocaleString()}`}
                    </div>
                    <p className="text-sm text-secondary/90 whitespace-pre-wrap mt-0.5">{a.review_note}</p>
                  </div>
                )}

                {a.status_history && a.status_history.length > 0 && (
                  <details className="mt-3 rounded-xl bg-muted/40 px-3 py-2">
                    <summary className="text-[11px] font-bold text-secondary cursor-pointer">
                      History ({a.status_history.length})
                    </summary>
                    <ul className="mt-2 space-y-1.5 text-xs">
                      {[...a.status_history].reverse().map((h, i) => (
                        <li key={i} className="border-l-2 border-border pl-2">
                          <div className="text-muted-foreground">
                            {new Date(h.at).toLocaleString()} — <b className="text-secondary">{h.from}</b> → <b className="text-secondary">{h.to}</b>
                            {h.by && <> · {h.by}</>}
                          </div>
                          {h.note && <div className="text-secondary/90 whitespace-pre-wrap">{h.note}</div>}
                        </li>
                      ))}
                    </ul>
                  </details>
                )}
              </article>
            ))}
          </div>
        )}

      <Dialog open={!!reviewFor} onOpenChange={(v) => { if (!v) setReviewFor(null); }}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="font-display">
              Mark as <span className="text-primary">{reviewFor ? STATUS_LABEL[reviewFor.nextStatus] : ""}</span>
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <div className="text-sm text-muted-foreground">
              {reviewFor?.app.full_name} · {reviewFor?.app.pet_name || "—"}
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs font-bold uppercase tracking-wide text-secondary/80">
                Reason / note {(reviewFor?.nextStatus === "approved" || reviewFor?.nextStatus === "rejected") && <span className="text-primary">*</span>}
              </Label>
              <Textarea
                rows={4}
                value={reviewNote}
                onChange={(e) => setReviewNote(e.target.value)}
                placeholder={
                  reviewFor?.nextStatus === "approved" ? "Why are they a great match? Next steps for the family…" :
                  reviewFor?.nextStatus === "rejected" ? "Why isn't this a match? (housing, experience, lifestyle…)" :
                  reviewFor?.nextStatus === "reviewing" ? "What still needs checking? (home visit, references…)" :
                  "Optional context"
                }
              />
              <p className="text-[11px] text-muted-foreground">
                Saved with your name ({user?.email}) and timestamp. Visible to all admins.
              </p>
            </div>
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setReviewFor(null)}>Cancel</Button>
            <Button onClick={saveStatusChange} className="grad-warm text-primary-foreground border-0">Save</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function Info({ label, value }: { label: string; value: string | null | undefined }) {
  return (
    <div className="rounded-xl bg-muted/50 px-3 py-2">
      <div className="text-[10px] uppercase tracking-wider text-muted-foreground font-bold">{label}</div>
      <div className="font-bold text-secondary truncate">{value || "—"}</div>
    </div>
  );
}
function Quote({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="rounded-xl border-l-4 border-primary/40 bg-muted/30 pl-3 pr-2 py-2">
      <div className="text-[10px] uppercase tracking-wider text-muted-foreground font-bold">{label}</div>
      <p className="text-sm text-secondary/90 whitespace-pre-wrap">{children}</p>
    </div>
  );
}

/* ============ PETS ============ */

const emptyPet: Pet = {
  id: "", species: "dog", name: "", sex: "Female", age_label: "", age_years: null,
  breed: "", weight_kg: null, energy: 3,
  vaccinated: true, neutered: false, good_with_kids: true, good_with_dogs: true,
  good_with_cats: false, owner_experience: false,
  medical: "", story: "", bio: "", bonded_with: "",
  cover_photo: "", published: true, intake_date: null, birth_date: null, long_bio: null,
  adopted: false, adopted_at: null, pet_photos: [],
};

const SIGNED_URL_TTL = 60 * 60 * 24 * 365 * 10; // ~10 years

async function uploadAndSign(petId: string, file: File) {
  const ext = file.name.split(".").pop() || "jpg";
  const path = `${petId}/${crypto.randomUUID()}.${ext}`;
  const { error: upErr } = await supabase.storage.from("pet-photos").upload(path, file, {
    cacheControl: "3600", contentType: file.type || undefined,
  });
  if (upErr) throw upErr;
  const { data: signed, error: signErr } = await supabase.storage
    .from("pet-photos").createSignedUrl(path, SIGNED_URL_TTL);
  if (signErr || !signed) throw signErr ?? new Error("Could not sign URL");
  return signed.signedUrl;
}

function PetsTab() {
  const [pets, setPets] = useState<Pet[]>([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState<Pet | null>(null);
  const [speciesFilter, setSpeciesFilter] = useState<"all" | "dog" | "cat">("all");
  const [statusFilter, setStatusFilter] = useState<"available" | "draft" | "adopted" | "all">("available");
  const [search, setSearch] = useState("");

  const load = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from("pets").select("*, pet_photos(id, url, position)")
      .order("created_at", { ascending: false });
    if (error) toast.error(error.message);
    const sorted = (data ?? []).map((p: any) => ({
      ...p,
      pet_photos: (p.pet_photos ?? []).sort((a: any, b: any) => a.position - b.position),
    })) as Pet[];
    setPets(sorted);
    setLoading(false);
  };
  useEffect(() => { load(); }, []);

  const q = search.trim().toLowerCase();
  const visible = pets.filter(p => {
    if (speciesFilter !== "all" && p.species !== speciesFilter) return false;
    if (statusFilter === "available" && (!p.published || p.adopted)) return false;
    if (statusFilter === "draft" && (p.published || p.adopted)) return false;
    if (statusFilter === "adopted" && !p.adopted) return false;
    if (!q) return true;
    return (
      p.name.toLowerCase().includes(q) ||
      (p.breed ?? "").toLowerCase().includes(q)
    );
  });

  const remove = async (p: Pet) => {
    if (!confirm(`Delete ${p.name}? This removes them from the app permanently.`)) return;
    const { error } = await supabase.from("pets").delete().eq("id", p.id);
    if (error) return toast.error(error.message);
    toast.success(`${p.name} removed`);
    setPets(prev => prev.filter(x => x.id !== p.id));
  };

  const togglePublished = async (p: Pet) => {
    const next = !p.published;
    const { error } = await supabase.from("pets").update({ published: next }).eq("id", p.id);
    if (error) return toast.error(error.message);
    setPets(prev => prev.map(x => x.id === p.id ? { ...x, published: next } : x));
  };

  const toggleAdopted = async (p: Pet) => {
    const next = !p.adopted;
    const adopted_at = next ? new Date().toISOString() : null;
    const { error } = await supabase.from("pets").update({ adopted: next, adopted_at }).eq("id", p.id);
    if (error) return toast.error(error.message);
    setPets(prev => prev.map(x => x.id === p.id ? { ...x, adopted: next, adopted_at } : x));
    toast.success(next ? `${p.name} marked as adopted 🎉` : `${p.name} is back on the app`);
  };

  const exportCsv = () => {
    const rows = visible.map(p => ({
      name: p.name, species: p.species, sex: p.sex, age_label: p.age_label, age_years: p.age_years,
      breed: p.breed, weight_kg: p.weight_kg, energy: p.energy,
      vaccinated: p.vaccinated, neutered: p.neutered,
      good_with_kids: p.good_with_kids, good_with_dogs: p.good_with_dogs, good_with_cats: p.good_with_cats,
      needs_experienced: p.owner_experience,
      medical: p.medical, bonded_with: p.bonded_with,
      story: p.story, bio: p.bio, published: p.published,
      photos: (p.pet_photos ?? []).map(x => x.url).join(" | "),
    }));
    downloadCsv(`furkids-pets-${todayStamp()}.csv`, rows);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex gap-2">
          <Select value={speciesFilter} onValueChange={(v) => setSpeciesFilter(v as any)}>
            <SelectTrigger className="w-32"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All</SelectItem>
              <SelectItem value="dog">Dogs</SelectItem>
              <SelectItem value="cat">Cats</SelectItem>
            </SelectContent>
          </Select>
          <Select value={statusFilter} onValueChange={(v) => setStatusFilter(v as any)}>
            <SelectTrigger className="w-36"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="available">Available</SelectItem>
              <SelectItem value="draft">Draft</SelectItem>
              <SelectItem value="adopted">Adopted</SelectItem>
              <SelectItem value="all">All statuses</SelectItem>
            </SelectContent>
          </Select>
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name or breed…"
            className="w-56"
          />
          <Button variant="outline" onClick={exportCsv} disabled={!visible.length}>
            <Download className="size-4 mr-1.5" /> Export CSV
          </Button>
        </div>
        <Button onClick={() => setEditing({ ...emptyPet })} className="grad-warm text-primary-foreground border-0">
          <Plus className="size-4 mr-1" /> Add pet
        </Button>
      </div>

      {loading ? <p className="text-sm text-muted-foreground">Loading…</p> :
        visible.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-border p-10 text-center text-muted-foreground">
            No pets yet. Click <b>Add pet</b> to create the first profile.
          </div>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {visible.map(p => {
              const cover = p.pet_photos?.[0]?.url || p.cover_photo || "/placeholder.svg";
              return (
                <article key={p.id} className="bg-card border border-border rounded-2xl overflow-hidden shadow-soft">
                  <div className="aspect-[4/3] bg-muted relative">
                    <img src={cover} alt={p.name} className="absolute inset-0 w-full h-full object-cover" />
                    {p.adopted ? (
                      <span className="absolute top-2 left-2 text-[10px] uppercase tracking-wider font-bold bg-like text-primary-foreground px-2 py-0.5 rounded-full">Adopted</span>
                    ) : !p.published && (
                      <span className="absolute top-2 left-2 text-[10px] uppercase tracking-wider font-bold bg-secondary text-primary-foreground px-2 py-0.5 rounded-full">Draft</span>
                    )}
                    <span className="absolute top-2 right-2 text-[10px] uppercase tracking-wider font-bold bg-card/90 px-2 py-0.5 rounded-full">
                      {(p.pet_photos?.length ?? 0)} photo{(p.pet_photos?.length ?? 0) === 1 ? "" : "s"}
                    </span>
                  </div>
                  <div className="p-3 space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="font-display font-black text-secondary truncate">{p.name}</div>
                        <div className="text-xs text-muted-foreground truncate">{p.breed} · {p.age_label}</div>
                      </div>
                      <Switch checked={p.published && !p.adopted} disabled={p.adopted} onCheckedChange={() => togglePublished(p)} />
                    </div>
                    <Button
                      size="sm"
                      variant={p.adopted ? "secondary" : "outline"}
                      className="w-full"
                      onClick={() => toggleAdopted(p)}
                    >
                      {p.adopted ? "Mark as available again" : "Mark as adopted"}
                    </Button>
                    <div className="flex gap-1.5">
                      <Button size="sm" variant="outline" className="flex-1" onClick={() => setEditing(p)}>
                        <Edit3 className="size-3.5 mr-1" /> Edit
                      </Button>
                      <Button size="sm" variant="ghost" onClick={() => remove(p)}>
                        <Trash2 className="size-4 text-destructive" />
                      </Button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}

      {editing && (
        <PetEditor
          pet={editing}
          onClose={() => setEditing(null)}
          onSaved={async () => { setEditing(null); await load(); }}
        />
      )}
    </div>
  );
}

type PhotoItem =
  | { kind: "saved"; id: string; url: string }
  | { kind: "pending"; tempId: string; file: File; previewUrl: string };

function PetEditor({ pet, onClose, onSaved }: { pet: Pet; onClose: () => void; onSaved: () => void }) {
  const [draft, setDraft] = useState<Pet>(pet);
  const [photos, setPhotos] = useState<PhotoItem[]>(
    (pet.pet_photos ?? []).map((p) => ({ kind: "saved" as const, id: p.id, url: p.url }))
  );
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [dragIdx, setDragIdx] = useState<number | null>(null);

  const isNew = !pet.id;
  const set = <K extends keyof Pet>(k: K, v: Pet[K]) => setDraft({ ...draft, [k]: v });

  const photoKey = (p: PhotoItem) => (p.kind === "saved" ? p.id : p.tempId);

  const addFiles = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setUploading(true);
    if (isNew) {
      const additions: PhotoItem[] = Array.from(files).map((file) => ({
        kind: "pending",
        tempId: crypto.randomUUID(),
        file,
        previewUrl: URL.createObjectURL(file),
      }));
      setPhotos((prev) => [...prev, ...additions]);
      setUploading(false);
      return;
    }
    let added = 0;
    for (const file of Array.from(files)) {
      try {
        const url = await uploadAndSign(draft.id, file);
        const position = photos.length + added;
        const { data: row, error: insErr } = await supabase
          .from("pet_photos")
          .insert({ pet_id: draft.id, url, position })
          .select().single();
        if (insErr) throw insErr;
        setPhotos((prev) => [...prev, { kind: "saved", id: row.id, url: row.url }]);
        added++;
      } catch (e: any) {
        toast.error(e.message ?? "Upload failed");
      }
    }
    setUploading(false);
    if (added) toast.success(`${added} photo${added === 1 ? "" : "s"} added`);
  };

  const removePhoto = async (p: PhotoItem) => {
    if (p.kind === "pending") {
      URL.revokeObjectURL(p.previewUrl);
      setPhotos((prev) => prev.filter((x) => photoKey(x) !== p.tempId));
      return;
    }
    const { error } = await supabase.from("pet_photos").delete().eq("id", p.id);
    if (error) return toast.error(error.message);
    setPhotos((prev) => prev.filter((x) => photoKey(x) !== p.id));
  };

  const reorder = (from: number, to: number) => {
    if (from === to || to < 0 || to >= photos.length) return;
    setPhotos((prev) => {
      const next = [...prev];
      const [m] = next.splice(from, 1);
      next.splice(to, 0, m);
      return next;
    });
  };

  const makeCover = (idx: number) => reorder(idx, 0);

  const save = async () => {
    if (!draft.name.trim()) { toast.error("Name is required."); return; }
    setSaving(true);
    const coverUrl =
      photos[0]?.kind === "saved" ? photos[0].url
      : photos[0]?.kind === "pending" ? null // will be set after upload
      : draft.cover_photo || null;
    const payload = {
      species: draft.species, name: draft.name.trim(),
      sex: draft.sex || null, age_label: draft.age_label || null,
      age_years: null,
      breed: draft.breed || null,
      weight_kg: draft.weight_kg === null || draft.weight_kg === undefined ? null : Number(draft.weight_kg),
      energy: draft.energy ? Number(draft.energy) : null,
      vaccinated: draft.vaccinated, neutered: draft.neutered,
      good_with_kids: draft.good_with_kids, good_with_dogs: draft.good_with_dogs,
      good_with_cats: draft.good_with_cats, owner_experience: draft.owner_experience,
      medical: draft.medical || null, story: draft.story || null,
      bio: draft.bio || null, bonded_with: draft.bonded_with || null,
      cover_photo: coverUrl,
      published: draft.published,
      intake_date: draft.intake_date || null,
      birth_date: draft.birth_date || null,
      long_bio: draft.long_bio || null,
      adopted: draft.adopted,
      adopted_at: draft.adopted ? (draft.adopted_at ?? new Date().toISOString()) : null,
    };
    try {
      let petId = draft.id;
      if (isNew) {
        const { data, error } = await supabase.from("pets").insert(payload).select().single();
        if (error) throw error;
        petId = data.id;
      } else {
        const { error } = await supabase.from("pets").update(payload).eq("id", petId);
        if (error) throw error;
      }
      // Upload pending photos in order, then persist the order of all photos.
      const finalRows: Array<{ id: string; url: string }> = [];
      for (let i = 0; i < photos.length; i++) {
        const p = photos[i];
        if (p.kind === "saved") {
          await supabase.from("pet_photos").update({ position: i }).eq("id", p.id);
          finalRows.push({ id: p.id, url: p.url });
        } else {
          const url = await uploadAndSign(petId, p.file);
          const { data: row, error: insErr } = await supabase.from("pet_photos")
            .insert({ pet_id: petId, url, position: i }).select().single();
          if (insErr) throw insErr;
          URL.revokeObjectURL(p.previewUrl);
          finalRows.push({ id: row.id, url: row.url });
        }
      }
      // If cover wasn't set (new pet with pending first photo), patch it now.
      if (!coverUrl && finalRows[0]) {
        await supabase.from("pets").update({ cover_photo: finalRows[0].url }).eq("id", petId);
      }
      toast.success(isNew ? `${draft.name} created` : `${draft.name} updated`);
      onSaved();
    } catch (e: any) {
      toast.error(e.message ?? "Save failed");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open onOpenChange={(v) => { if (!v) onClose(); }}>
      <DialogContent className="max-w-2xl max-h-[92vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="font-display text-2xl">{isNew ? "Add a pet" : `Edit ${draft.name}`}</DialogTitle>
        </DialogHeader>

        <div className="space-y-5">
          <section>
            <SectionTitle>Photos</SectionTitle>
            <p className="text-xs text-muted-foreground mb-2">
              Click a photo to set it as the cover. Drag to reorder. Changes apply when you save.
            </p>
            <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
              {photos.map((p, i) => {
                const url = p.kind === "saved" ? p.url : p.previewUrl;
                const key = photoKey(p);
                return (
                  <div
                    key={key}
                    draggable
                    onDragStart={() => setDragIdx(i)}
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={() => { if (dragIdx !== null) reorder(dragIdx, i); setDragIdx(null); }}
                    onDragEnd={() => setDragIdx(null)}
                    className={`relative aspect-square rounded-xl overflow-hidden border bg-muted cursor-grab active:cursor-grabbing ${
                      i === 0 ? "border-primary ring-2 ring-primary/30" : "border-border"
                    } ${dragIdx === i ? "opacity-50" : ""}`}
                  >
                    <button
                      type="button"
                      onClick={() => makeCover(i)}
                      className="absolute inset-0 w-full h-full"
                      title={i === 0 ? "Cover photo" : "Make cover"}
                    >
                      <img src={url} draggable={false} className="absolute inset-0 w-full h-full object-cover pointer-events-none" alt="" />
                    </button>
                    {i === 0 && (
                      <span className="absolute top-1 left-1 text-[9px] uppercase tracking-wide font-bold bg-primary text-primary-foreground px-1.5 py-0.5 rounded pointer-events-none">
                        Cover
                      </span>
                    )}
                    {p.kind === "pending" && (
                      <span className="absolute bottom-1 left-1 text-[9px] uppercase tracking-wide font-bold bg-secondary/80 text-primary-foreground px-1.5 py-0.5 rounded pointer-events-none">
                        New
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={(e) => { e.stopPropagation(); removePhoto(p); }}
                      className="absolute top-1 right-1 size-6 grid place-items-center bg-secondary/80 text-primary-foreground rounded-full"
                    >
                      <X className="size-3.5" />
                    </button>
                  </div>
                );
              })}
              <label className="aspect-square rounded-xl border-2 border-dashed border-border grid place-items-center text-xs font-bold text-muted-foreground cursor-pointer hover:bg-muted/40 transition">
                <input type="file" accept="image/*" multiple className="hidden"
                  onChange={(e) => { addFiles(e.target.files); e.target.value = ""; }} />
                <span className="text-center">{uploading ? "Uploading…" : <>+ Add<br/>photos</>}</span>
              </label>
            </div>
          </section>

          <section className="grid sm:grid-cols-2 gap-3">
            <SectionTitle className="col-span-full">Basics</SectionTitle>
            <F label="Name *"><Input value={draft.name} onChange={(e) => set("name", e.target.value)} /></F>
            <F label="Species">
              <Select value={draft.species} onValueChange={(v) => set("species", v as Pet["species"])}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="dog">Dog</SelectItem>
                  <SelectItem value="cat">Cat</SelectItem>
                </SelectContent>
              </Select>
            </F>
            <F label="Sex">
              <Select value={draft.sex ?? "Female"} onValueChange={(v) => set("sex", v)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="Female">Female</SelectItem>
                  <SelectItem value="Male">Male</SelectItem>
                </SelectContent>
              </Select>
            </F>
            <F label="Breed"><Input value={draft.breed ?? ""} onChange={(e) => set("breed", e.target.value)} placeholder="e.g. Saluki mix" /></F>
            <F label="Age"><Input value={draft.age_label ?? ""} onChange={(e) => set("age_label", e.target.value)} placeholder="e.g. 2–3 yrs" /></F>
            <F label="Weight (kg)"><Input type="number" step="0.5" value={draft.weight_kg ?? ""} onChange={(e) => set("weight_kg", e.target.value === "" ? null : Number(e.target.value))} /></F>
            <F label="Energy (1-5)"><Input type="number" min={1} max={5} value={draft.energy ?? 3} onChange={(e) => set("energy", Number(e.target.value))} /></F>
          </section>

          <section>
            <SectionTitle>Health & compatibility</SectionTitle>
            <div className="grid sm:grid-cols-2 gap-2">
              <Toggle label="Vaccinated" value={draft.vaccinated} onChange={(v) => set("vaccinated", v)} />
              <Toggle label="Neutered / spayed" value={draft.neutered} onChange={(v) => set("neutered", v)} />
              <Toggle label="Good with kids" value={draft.good_with_kids} onChange={(v) => set("good_with_kids", v)} />
              <Toggle label="Good with dogs" value={draft.good_with_dogs} onChange={(v) => set("good_with_dogs", v)} />
              <Toggle label="Good with cats" value={draft.good_with_cats} onChange={(v) => set("good_with_cats", v)} />
              <Toggle label="Needs experienced owner" value={draft.owner_experience} onChange={(v) => set("owner_experience", v)} />
            </div>
            <div className="mt-3">
              <F label="Medical notes"><Input value={draft.medical ?? ""} onChange={(e) => set("medical", e.target.value)} placeholder="e.g. Small eye ulcer — vision good" /></F>
            </div>
          </section>

          <section className="space-y-3">
            <SectionTitle>Story</SectionTitle>
            <F label="Short bio (1st person)">
              <Textarea rows={3} value={draft.bio ?? ""} onChange={(e) => set("bio", e.target.value)} placeholder="Hi, I'm…" />
            </F>
            <F label="Full story (about them, 3rd person)">
              <Textarea
                rows={6}
                value={draft.long_bio ?? ""}
                onChange={(e) => set("long_bio", e.target.value)}
                placeholder="Background, personality, how they came to Furkids, what kind of home they'd thrive in…"
              />
            </F>
            <div className="grid sm:grid-cols-2 gap-3">
              <F label="Bonded with"><Input value={draft.bonded_with ?? ""} onChange={(e) => set("bonded_with", e.target.value)} placeholder="Sibling name (if any)" /></F>
            </div>
            <div className="grid sm:grid-cols-2 gap-3">
              <F label="Intake date (at Furkids)">
                <Input
                  type="date"
                  value={draft.intake_date ?? ""}
                  onChange={(e) => set("intake_date", e.target.value || null)}
                />
              </F>
              <F label="Birthday (or best estimate)">
                <Input
                  type="date"
                  value={draft.birth_date ?? ""}
                  onChange={(e) => set("birth_date", e.target.value || null)}
                />
              </F>
            </div>
            <p className="text-[11px] text-muted-foreground -mt-1">
              If you only know an approximate age (e.g. "2–3 yrs"), set the birthday to roughly that many years ago.
              The displayed age will update automatically each year. Use the Age field above for the range label.
            </p>
            <div className="flex items-center justify-between rounded-xl bg-muted/40 p-3">
              <Label className="text-sm font-semibold">Published (visible in the app)</Label>
              <Switch checked={draft.published && !draft.adopted} disabled={draft.adopted} onCheckedChange={(v) => set("published", v)} />
            </div>
            <div className="flex items-center justify-between rounded-xl bg-like/10 p-3">
              <div>
                <Label className="text-sm font-semibold">Adopted 🎉</Label>
                <p className="text-[11px] text-muted-foreground">Keeps their record, but hides them from the app.</p>
              </div>
              <Switch checked={draft.adopted} onCheckedChange={(v) => set("adopted", v)} />
            </div>
          </section>
        </div>

        <DialogFooter className="gap-2">
          <Button variant="outline" onClick={onClose}>Close</Button>
          <Button onClick={save} disabled={saving} className="grad-warm text-primary-foreground border-0">
            {saving ? "Saving…" : isNew ? "Create" : "Save changes"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function SectionTitle({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <h3 className={`font-display font-extrabold text-sm uppercase tracking-wide text-secondary/80 mb-2 ${className}`}>{children}</h3>;
}
function F({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1.5">
      <Label className="text-xs font-bold uppercase tracking-wide text-secondary/80">{label}</Label>
      {children}
    </div>
  );
}
function Toggle({ label, value, onChange }: { label: string; value: boolean; onChange: (v: boolean) => void }) {
  return (
    <div className="flex items-center justify-between rounded-xl bg-muted/40 px-3 py-2">
      <Label className="text-sm">{label}</Label>
      <Switch checked={value} onCheckedChange={onChange} />
    </div>
  );
}

/* ============ CSV helpers ============ */

function todayStamp() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}
function csvEscape(v: unknown) {
  if (v === null || v === undefined) return "";
  const s = String(v);
  if (/[",\n\r]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
  return s;
}
function downloadCsv(filename: string, rows: Array<Record<string, unknown>>) {
  if (!rows.length) return;
  const headers = Object.keys(rows[0]);
  const body = rows.map(r => headers.map(h => csvEscape(r[h])).join(",")).join("\n");
  const csv = headers.join(",") + "\n" + body;
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url; a.download = filename; a.click();
  URL.revokeObjectURL(url);
}

/* ============ ADMINS ============ */

function AdminsTab() {
  const { user } = useAuth();
  const [rows, setRows] = useState<Array<{ email: string; created_at: string }>>([]);
  const [loading, setLoading] = useState(true);
  const [email, setEmail] = useState("");
  const [adding, setAdding] = useState(false);

  const load = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from("admin_allowlist")
      .select("email, created_at")
      .order("created_at", { ascending: true });
    if (error) toast.error(error.message);
    setRows(data ?? []);
    setLoading(false);
  };
  useEffect(() => { load(); }, []);

  const add = async () => {
    const e = email.trim().toLowerCase();
    if (!/.+@.+\..+/.test(e)) return toast.error("Enter a valid email.");
    setAdding(true);
    const { error } = await supabase.from("admin_allowlist").insert({ email: e });
    setAdding(false);
    if (error) return toast.error(error.message);
    toast.success(`${e} can now access admin. They get admin on next sign-in (or immediately if already signed in).`);
    setEmail("");
    load();
  };

  const remove = async (e: string) => {
    if (e.toLowerCase() === (user?.email ?? "").toLowerCase()) {
      if (!confirm("That's your own email. Remove yourself as admin?")) return;
    } else if (!confirm(`Remove ${e} from admins?`)) return;
    const { error } = await supabase.from("admin_allowlist").delete().eq("email", e);
    if (error) return toast.error(error.message);
    toast.success(`${e} removed`);
    load();
  };

  return (
    <div className="space-y-4 max-w-xl">
      <div className="rounded-2xl border border-border bg-card p-4 space-y-3">
        <div>
          <h3 className="font-display font-extrabold text-secondary">Add an admin</h3>
          <p className="text-xs text-muted-foreground">They'll get admin access the moment they sign in with this email (or instantly if they're already signed in).</p>
        </div>
        <div className="flex gap-2">
          <Input
            type="email"
            placeholder="new.admin@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && add()}
          />
          <Button onClick={add} disabled={adding} className="grad-warm text-primary-foreground border-0">
            <Plus className="size-4 mr-1" /> Add
          </Button>
        </div>
      </div>

      <div className="rounded-2xl border border-border bg-card overflow-hidden">
        <div className="px-4 py-3 border-b border-border">
          <h3 className="font-display font-extrabold text-secondary">Current admins</h3>
        </div>
        {loading ? (
          <p className="p-4 text-sm text-muted-foreground">Loading…</p>
        ) : rows.length === 0 ? (
          <p className="p-4 text-sm text-muted-foreground">No admins yet.</p>
        ) : (
          <ul className="divide-y divide-border">
            {rows.map((r) => (
              <li key={r.email} className="flex items-center justify-between px-4 py-3">
                <div>
                  <div className="font-semibold text-secondary text-sm">{r.email}</div>
                  <div className="text-[11px] text-muted-foreground">Added {new Date(r.created_at).toLocaleDateString()}</div>
                </div>
                <Button size="sm" variant="ghost" onClick={() => remove(r.email)}>
                  <Trash2 className="size-4 text-destructive" />
                </Button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}