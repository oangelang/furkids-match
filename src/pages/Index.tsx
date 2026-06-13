import { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion, PanInfo, useMotionValue, useTransform } from "framer-motion";
import {
  Heart, X, Settings as SettingsIcon, Sparkles, Undo2,
  Syringe, Stethoscope, Baby, Cat, Dog as DogIcon, Zap,
  Ruler, MapPin, ChevronLeft, ChevronRight, PawPrint, UserCog, ShieldCheck, Instagram, ExternalLink, AlertTriangle, Clock, HelpCircle,
} from "lucide-react";
import { type Dog } from "@/data/dogs";
import { usePets } from "@/hooks/usePets";
import { useMyApplications, type MyApp } from "@/hooks/useMyApplications";
import { useAdopterProfile, type AdopterProfile } from "@/hooks/useAdopterProfile";
import { useAuth } from "@/hooks/useAuth";
import { Link } from "react-router-dom";
import { ApplyDialog } from "@/components/ApplyDialog";
import { AdopterProfileDialog } from "@/components/AdopterProfileDialog";
import furkidsLogo from "@/assets/furkids-logo.png";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";

type Filters = {
  minAge: number;
  maxAge: number;
  energy: number[]; // selected energy levels 1..5
  vaccinatedOnly: boolean;
  noMedical: boolean;
  goodWithKids: boolean;
  goodWithDogs: boolean;
  goodWithCats: boolean;
  sex: "Any" | "Male" | "Female";
  size: Array<"Small" | "Medium" | "Large">;
};

const defaultFilters: Filters = {
  minAge: 0, maxAge: 12,
  energy: [1, 2, 3, 4, 5],
  vaccinatedOnly: false, noMedical: false,
  goodWithKids: false, goodWithDogs: false, goodWithCats: false,
  sex: "Any", size: ["Small", "Medium", "Large"],
};

const LIKES_KEY = "pawmance.likes";
const PASSES_KEY = "pawmance.passes";
const FILTERS_KEY = "pawmance.filters";
const SPECIES_KEY = "pawmance.species";
const HOWTO_KEY = "pawmance.howto.seen";

const load = <T,>(k: string, fb: T): T => {
  try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : fb; } catch { return fb; }
};

type Tab = "swipe" | "matches" | "underdogs" | "settings";

// A pet is an "Underdog" once they've been at Furkids for a year or more.
export const UNDERDOG_DAYS = 730;
export function daysAtFurkids(d: { intakeDate?: string }): number | null {
  if (!d.intakeDate) return null;
  const t = new Date(d.intakeDate).getTime();
  if (Number.isNaN(t)) return null;
  return Math.max(0, Math.floor((Date.now() - t) / (1000 * 60 * 60 * 24)));
}
export function isUnderdog(d: { intakeDate?: string }): boolean {
  const days = daysAtFurkids(d);
  return days !== null && days >= UNDERDOG_DAYS;
}

export default function Index() {
  const [tab, setTab] = useState<Tab>("swipe");
  const [species, setSpecies] = useState<"Dogs" | "Cats">(() => load(SPECIES_KEY, "Dogs"));
  const [filters, setFilters] = useState<Filters>(() => {
    const stored = load<Partial<Filters>>(FILTERS_KEY, {} as Partial<Filters>);
    return { ...defaultFilters, ...stored } as Filters;
  });
  const [likes, setLikes] = useState<string[]>(() => load(LIKES_KEY, []));
  const [passes, setPasses] = useState<string[]>(() => load(PASSES_KEY, []));
  const [history, setHistory] = useState<Array<{ id: string; action: "like" | "pass" | "super" }>>([]);
  const [openProfile, setOpenProfile] = useState<Dog | null>(null);
  const [matchPop, setMatchPop] = useState<Dog | null>(null);
  const [adopterOpen, setAdopterOpen] = useState(false);
  const [applyFor, setApplyFor] = useState<{ dog: Dog; type: "adopt" | "foster" } | null>(null);
  const [mismatchFor, setMismatchFor] = useState<{ dog: Dog; reasons: string[]; action: "like" | "super" } | null>(null);
  const [howtoOpen, setHowtoOpen] = useState<boolean>(() => !load<boolean>(HOWTO_KEY, false));
  const { dogs: pets } = usePets("dog");
  const { profile: adopter, setProfile: setAdopter, isComplete: adopterReady } = useAdopterProfile();
  const { isAdmin } = useAuth();
  const { byPet: myAppsByPet } = useMyApplications();

  useEffect(() => { localStorage.setItem(LIKES_KEY, JSON.stringify(likes)); }, [likes]);
  useEffect(() => { localStorage.setItem(PASSES_KEY, JSON.stringify(passes)); }, [passes]);
  useEffect(() => { localStorage.setItem(FILTERS_KEY, JSON.stringify(filters)); }, [filters]);
  useEffect(() => { localStorage.setItem(SPECIES_KEY, JSON.stringify(species)); }, [species]);
  const closeHowto = () => { setHowtoOpen(false); localStorage.setItem(HOWTO_KEY, JSON.stringify(true)); };

  const filtered = useMemo(() => {
    if (species === "Cats") return [];
    return pets.filter((d) => {
      if (likes.includes(d.id) || passes.includes(d.id)) return false;
      if (d.age < filters.minAge || d.age > filters.maxAge) return false;
      if (!filters.energy.includes(d.energy)) return false;
      if (filters.vaccinatedOnly && !d.vaccinated) return false;
      if (filters.noMedical && d.medical) return false;
      if (filters.goodWithKids && !d.goodWithKids) return false;
      if (filters.goodWithDogs && !d.goodWithDogs) return false;
      if (filters.goodWithCats && !d.goodWithCats) return false;
      if (filters.sex !== "Any" && d.sex !== filters.sex) return false;
      if (!filters.size.includes(d.size)) return false;
      return true;
    });
  }, [filters, likes, passes, species, pets]);

  const commitSwipe = (dog: Dog, action: "like" | "pass" | "super") => {
    setHistory((h) => [...h, { id: dog.id, action }]);
    if (action === "like" || action === "super") {
      setLikes((l) => [...l, dog.id]);
      if (action === "super") {
        setTimeout(() => setApplyFor({ dog, type: "adopt" }), 250);
      } else if (Math.random() < 0.7) {
        setTimeout(() => setMatchPop(dog), 250);
      }
    } else {
      setPasses((p) => [...p, dog.id]);
    }
  };

  const handleSwipe = (dog: Dog, action: "like" | "pass" | "super") => {
    if ((action === "like" || action === "super") && adopterReady) {
      const reasons = getMismatches(dog, adopter);
      if (reasons.length > 0) {
        setMismatchFor({ dog, reasons, action });
        return;
      }
    }
    commitSwipe(dog, action);
  };

  const undo = () => {
    const last = history[history.length - 1];
    if (!last) return;
    setHistory((h) => h.slice(0, -1));
    if (last.action === "pass") setPasses((p) => p.filter((x) => x !== last.id));
    else setLikes((l) => l.filter((x) => x !== last.id));
    toast("Brought them back");
  };

  const matched = pets.filter((d) => likes.includes(d.id) || myAppsByPet.has(d.id));

  // Keyboard shortcuts on the swipe deck: ←/→ pass/like, ↑ super, space opens profile
  useEffect(() => {
    if (tab !== "swipe") return;
    const top = filtered[0];
    if (!top) return;
    const onKey = (e: KeyboardEvent) => {
      if (openProfile || matchPop || mismatchFor || adopterOpen || applyFor) return;
      const t = e.target as HTMLElement | null;
      if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.isContentEditable)) return;
      if (e.key === "ArrowLeft") { e.preventDefault(); handleSwipe(top, "pass"); }
      else if (e.key === "ArrowRight") { e.preventDefault(); handleSwipe(top, "like"); }
      else if (e.key === "ArrowUp") { e.preventDefault(); handleSwipe(top, "super"); }
      else if (e.key === " " || e.key === "Enter") { e.preventDefault(); setOpenProfile(top); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [tab, filtered, openProfile, matchPop, mismatchFor, adopterOpen, applyFor, adopter, adopterReady]);

  return (
    <div className="min-h-screen flex flex-col">
      <Header isAdmin={isAdmin} onOpenAdopter={() => setAdopterOpen(true)} onShowHowto={() => setHowtoOpen(true)} />

      <main className="flex-1 w-full max-w-md mx-auto px-4 pb-28 pt-2">
        {tab === "swipe" && (
          <SwipeDeck
            dogs={filtered}
            species={species}
            onSpecies={setSpecies}
            onSwipe={handleSwipe}
            onOpen={setOpenProfile}
            onUndo={undo}
            canUndo={history.length > 0}
            onResetFilters={() => {
              setPasses([]);
              setHistory([]);
              toast("Passed pups are back in the deck");
            }}
            onEditFilters={() => setTab("settings")}
          />
        )}
        {tab === "matches" && <Matches dogs={matched} onOpen={setOpenProfile} myAppsByPet={myAppsByPet} />}
        {tab === "underdogs" && <Underdogs dogs={pets} onOpen={setOpenProfile} />}
        {tab === "settings" && (
          <SettingsPanel
            filters={filters}
            setFilters={setFilters}
            species={species}
            onOpenAdopter={() => setAdopterOpen(true)}
          />
        )}
      </main>

      <BottomNav tab={tab} setTab={setTab} matches={matched.length} />

      <AnimatePresence>
        {openProfile && (
          <ProfileSheet
            dog={openProfile}
            onClose={() => setOpenProfile(null)}
            onApply={(t) => setApplyFor({ dog: openProfile, type: t })}
            myApps={myAppsByPet.get(openProfile.id) ?? []}
          />
        )}
      </AnimatePresence>
      <AnimatePresence>
        {matchPop && <MatchModal dog={matchPop} onClose={() => setMatchPop(null)} />}
      </AnimatePresence>
      <AnimatePresence>
        {howtoOpen && <HowToModal onClose={closeHowto} />}
      </AnimatePresence>
      <AnimatePresence>
        {mismatchFor && (
          <MismatchModal
            dog={mismatchFor.dog}
            reasons={mismatchFor.reasons}
            onPass={() => { commitSwipe(mismatchFor.dog, "pass"); setMismatchFor(null); }}
            onContinue={() => { commitSwipe(mismatchFor.dog, mismatchFor.action); setMismatchFor(null); }}
            onEditProfile={() => { setMismatchFor(null); setAdopterOpen(true); }}
          />
        )}
      </AnimatePresence>

      <AdopterProfileDialog
        open={adopterOpen}
        onOpenChange={setAdopterOpen}
        profile={adopter}
        setProfile={setAdopter}
      />
      {applyFor && (
        <ApplyDialog
          open={!!applyFor}
          onOpenChange={(v) => { if (!v) setApplyFor(null); }}
          petId={applyFor.dog.id}
          petName={applyFor.dog.name}
          defaultType={applyFor.type}
          mismatches={getMismatches(applyFor.dog, adopter)}
          onEditProfile={() => { setApplyFor(null); setAdopterOpen(true); }}
        />
      )}
    </div>
  );
}

function Header({ isAdmin, onOpenAdopter, onShowHowto }: { isAdmin: boolean; onOpenAdopter: () => void; onShowHowto: () => void }) {
  return (
    <header className="w-full max-w-md mx-auto px-5 pt-6 pb-2">
      <div className="flex items-center justify-between">
        <a
        href="https://furkidsbynagham.org/"
        target="_blank" rel="noreferrer"
        className="flex items-center gap-2 group"
        title="Visit Furkids Sanctuary"
      >
        <img src={furkidsLogo} alt="Furkids Sanctuary" className="h-10 w-auto" />
        <ExternalLink className="size-3 text-muted-foreground opacity-0 group-hover:opacity-100 transition" />
      </a>
      <div className="flex items-center gap-1">
        <button
          onClick={onShowHowto}
          title="How it works"
          className="size-9 grid place-items-center rounded-full text-secondary/70 hover:bg-muted hover:text-secondary transition"
        >
          <HelpCircle className="size-4" />
        </button>
        <button
          onClick={onOpenAdopter}
          title="Your adopter profile"
          className="size-9 grid place-items-center rounded-full text-secondary/70 hover:bg-muted hover:text-secondary transition"
        >
          <UserCog className="size-4" />
        </button>
        {isAdmin && (
          <Link
            to="/admin"
            title="Admin dashboard"
            className="size-9 grid place-items-center rounded-full text-secondary/70 hover:bg-muted hover:text-secondary transition"
          >
            <ShieldCheck className="size-4" />
          </Link>
        )}
        <a
          href="https://www.instagram.com/furkidsqatar/"
          target="_blank" rel="noreferrer"
          title="Furkids on Instagram"
          className="size-9 grid place-items-center rounded-full text-secondary/70 hover:bg-muted hover:text-secondary transition"
        >
          <Instagram className="size-4" />
        </a>
      </div>
      </div>
      <div className="mt-2 pl-1">
        <div className="font-display font-black text-2xl text-secondary leading-none">Pawmance</div>
        <div className="text-xs text-muted-foreground mt-0.5">Swipe to find your furever love.</div>
      </div>
    </header>
  );
}

function BottomNav({ tab, setTab, matches }: { tab: Tab; setTab: (t: Tab) => void; matches: number }) {
  const items: Array<{ key: Tab; icon: React.ReactNode; label: string; badge?: number }> = [
    { key: "swipe", icon: <PawPrint className="size-5" />, label: "Discover" },
    { key: "matches", icon: <Heart className="size-5" />, label: "Matches", badge: matches },
    { key: "underdogs", icon: <Clock className="size-5" />, label: "Underdogs" },
    { key: "settings", icon: <SettingsIcon className="size-5" />, label: "Filters" },
  ];
  return (
    <nav className="fixed bottom-4 left-1/2 -translate-x-1/2 w-[calc(100%-2rem)] max-w-sm z-40">
      <div className="bg-card/95 backdrop-blur shadow-card rounded-3xl border border-border flex items-center justify-between p-1.5">
        {items.map((it) => {
          const active = tab === it.key;
          return (
            <button
              key={it.key}
              onClick={() => setTab(it.key)}
              className={`relative flex-1 flex flex-col items-center gap-0.5 py-2.5 rounded-2xl transition ${
                active ? "grad-warm text-primary-foreground shadow-soft" : "text-secondary/70 hover:text-secondary"
              }`}
            >
              {it.icon}
              <span className="text-[10px] font-bold tracking-wide uppercase">{it.label}</span>
              {it.badge ? (
                <span className="absolute top-1 right-3 bg-accent text-accent-foreground text-[10px] font-extrabold rounded-full size-4 grid place-items-center">
                  {it.badge}
                </span>
              ) : null}
            </button>
          );
        })}
      </div>
    </nav>
  );
}

function SwipeDeck({
  dogs, species, onSpecies, onSwipe, onOpen, onUndo, canUndo, onResetFilters, onEditFilters,
}: {
  dogs: Dog[]; species: "Dogs" | "Cats"; onSpecies: (s: "Dogs" | "Cats") => void;
  onSwipe: (d: Dog, a: "like" | "pass" | "super") => void;
  onOpen: (d: Dog) => void; onUndo: () => void; canUndo: boolean;
  onResetFilters: () => void; onEditFilters: () => void;
}) {
  const top = dogs[0];
  return (
    <div>
      <div className="flex justify-center mb-4">
        <div className="inline-flex bg-card border border-border rounded-full p-1 shadow-soft">
          {(["Dogs", "Cats"] as const).map((s) => (
            <button
              key={s}
              onClick={() => onSpecies(s)}
              className={`px-5 py-1.5 rounded-full text-sm font-bold transition ${
                species === s ? "grad-warm text-primary-foreground shadow" : "text-secondary/60"
              }`}
            >
              {s === "Dogs" ? "🐶 Dogs" : "🐱 Cats"}
            </button>
          ))}
        </div>
      </div>

      <div className="relative h-[540px] w-full">
        {species === "Cats" ? (
          <EmptyState
            emoji="🐱"
            title="Cats coming soon"
            body="Furkids is adding cats to the sanctuary roster. For now, meet our pups!"
            actionLabel="See dogs"
            onAction={() => onSpecies("Dogs")}
          />
        ) : dogs.length === 0 ? (
          <EmptyState
            emoji="🐾"
            title="You've met everyone!"
            body="Want a second look? Reset your filters and bring back the pups you passed on."
            actionLabel="Re-meet passed pups"
            onAction={onResetFilters}
            secondaryLabel="Edit your filters"
            onSecondary={onEditFilters}
          />
        ) : (
          <AnimatePresence initial={false}>
            {dogs.slice(0, 3).reverse().map((dog, i, arr) => {
              const isTop = i === arr.length - 1;
              const depth = arr.length - 1 - i;
              return (
                <SwipeCard
                  key={dog.id}
                  dog={dog}
                  depth={depth}
                  isTop={isTop}
                  onSwipe={onSwipe}
                  onOpen={onOpen}
                />
              );
            })}
          </AnimatePresence>
        )}
      </div>

      {top && species === "Dogs" && (
        <div className="flex items-center justify-center gap-4 mt-5">
          <ActionButton onClick={onUndo} disabled={!canUndo} className="size-12 text-secondary/70 bg-card">
            <Undo2 className="size-5" />
          </ActionButton>
          <ActionButton onClick={() => onSwipe(top, "pass")} className="size-16 bg-card text-nope">
            <X className="size-8" strokeWidth={3} />
          </ActionButton>
          <ActionButton onClick={() => onSwipe(top, "like")} className="size-16 bg-card text-like">
            <Heart className="size-8" strokeWidth={3} fill="currentColor" />
          </ActionButton>
        </div>
      )}
    </div>
  );
}

function ActionButton({
  children, onClick, className = "", disabled = false,
}: { children: React.ReactNode; onClick: () => void; className?: string; disabled?: boolean }) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className={`grid place-items-center rounded-full shadow-card border border-border/60 transition active:scale-90 disabled:opacity-40 disabled:active:scale-100 ${className}`}
    >
      {children}
    </button>
  );
}

function SwipeCard({
  dog, depth, isTop, onSwipe, onOpen,
}: {
  dog: Dog; depth: number; isTop: boolean;
  onSwipe: (d: Dog, a: "like" | "pass" | "super") => void;
  onOpen: (d: Dog) => void;
}) {
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const rotate = useTransform(x, [-200, 200], [-18, 18]);
  const likeOpacity = useTransform(x, [40, 140], [0, 1]);
  const nopeOpacity = useTransform(x, [-140, -40], [1, 0]);
  const superOpacity = useTransform(y, [-140, -40], [1, 0]);

  const onDragEnd = (_: any, info: PanInfo) => {
    const { offset, velocity } = info;
    if (offset.x > 120 || velocity.x > 600) onSwipe(dog, "like");
    else if (offset.x < -120 || velocity.x < -600) onSwipe(dog, "pass");
    else if (offset.y < -120 || velocity.y < -600) onSwipe(dog, "super");
  };

  const baseScale = 1 - depth * 0.05;
  const baseY = depth * 12;

  return (
    <motion.div
      className="absolute inset-0"
      style={isTop ? { x, y, rotate, zIndex: 30 } : { zIndex: 20 - depth }}
      initial={{ scale: baseScale, y: baseY, opacity: depth === 2 ? 0 : 1 }}
      animate={{ scale: baseScale, y: baseY, opacity: 1 }}
      exit={{ x: x.get() > 0 ? 600 : x.get() < 0 ? -600 : 0, y: y.get() < 0 ? -600 : 0, opacity: 0, transition: { duration: 0.3 } }}
      drag={isTop ? true : false}
      dragElastic={0.7}
      onDragEnd={onDragEnd}
      onTap={() => { if (isTop) onOpen(dog); }}
      whileTap={isTop ? { cursor: "grabbing" } : {}}
    >
      <div className="relative h-full w-full rounded-[2rem] overflow-hidden shadow-card bg-card select-none cursor-pointer">
        <img
          src={dog.photo}
          alt={`${dog.name}, ${dog.ageLabel} ${dog.sex.toLowerCase()} ${dog.breed} available for adoption at Furkids Sanctuary`}
          className="absolute inset-0 w-full h-full object-cover pointer-events-none"
          draggable={false}
        />
        <div className="absolute inset-0 bg-gradient-to-t from-secondary/95 via-secondary/30 to-transparent" />

        {isUnderdog(dog) && (
          <div className="absolute top-4 left-4 flex items-center gap-1 bg-accent text-secondary text-[11px] font-extrabold uppercase tracking-wider px-2.5 py-1 rounded-full shadow-soft">
            <Clock className="size-3" /> Underdog
          </div>
        )}

        {isTop && (
          <>
            <motion.div
              style={{ opacity: likeOpacity }}
              className="absolute top-8 left-6 rotate-[-12deg] border-4 border-like text-like font-display font-black text-3xl px-4 py-1 rounded-xl bg-card/90"
            >LIKE</motion.div>
            <motion.div
              style={{ opacity: nopeOpacity }}
              className="absolute top-8 right-6 rotate-[12deg] border-4 border-nope text-nope font-display font-black text-3xl px-4 py-1 rounded-xl bg-card/90"
            >NOPE</motion.div>
            <motion.div
              style={{ opacity: superOpacity }}
              className="absolute top-1/3 left-1/2 -translate-x-1/2 border-4 border-super text-super font-display font-black text-3xl px-4 py-1 rounded-xl bg-card/90"
            >ADOPT ME</motion.div>
          </>
        )}

        <div className="absolute inset-x-0 bottom-0 p-6 text-left text-primary-foreground pointer-events-none">
          <div className="flex items-end justify-between gap-3">
            <div>
              <h2 className="font-display font-black text-4xl leading-none">
                {dog.name} <span className="font-bold text-2xl opacity-90">{dog.age}</span>
              </h2>
              <p className="text-sm font-semibold opacity-90 mt-1">{dog.breed}</p>
            </div>
            <span className="text-2xl">{dog.sex === "Female" ? "♀" : "♂"}</span>
          </div>
          <div className="flex flex-wrap gap-1.5 mt-3">
            <Chip><Ruler className="size-3" /> {dog.size}</Chip>
            <Chip><Zap className="size-3" /> Energy {dog.energy}/5</Chip>
            {dog.vaccinated && <Chip><Syringe className="size-3" /> Vaxxed</Chip>}
            {dog.goodWithKids && <Chip><Baby className="size-3" /> Kids</Chip>}
            {dog.goodWithDogs && <Chip><DogIcon className="size-3" /> Dogs</Chip>}
            {dog.goodWithCats && <Chip><Cat className="size-3" /> Cats</Chip>}
          </div>
          <p className="text-xs opacity-80 mt-3 flex items-center gap-1">
            <MapPin className="size-3" /> Rescued {dog.rescued} · Tap for full story
          </p>
        </div>
      </div>
    </motion.div>
  );
}

function Chip({ children }: { children: React.ReactNode }) {
  return (
    <span className="inline-flex items-center gap-1 bg-card/25 backdrop-blur-sm border border-card/30 rounded-full px-2.5 py-1 text-[11px] font-bold">
      {children}
    </span>
  );
}

function EmptyState({
  emoji, title, body, actionLabel, onAction, secondaryLabel, onSecondary,
}: { emoji: string; title: string; body: string; actionLabel: string; onAction: () => void; secondaryLabel?: string; onSecondary?: () => void }) {
  return (
    <div className="h-full rounded-[2rem] border-2 border-dashed border-border bg-card/60 grid place-items-center p-8 text-center">
      <div>
        <div className="text-6xl mb-4">{emoji}</div>
        <h3 className="font-display text-2xl font-black text-secondary">{title}</h3>
        <p className="text-sm text-muted-foreground mt-2 max-w-xs">{body}</p>
        <div className="mt-6 flex flex-col items-center gap-2">
          <Button onClick={onAction} className="grad-warm text-primary-foreground border-0 rounded-full px-6 font-bold">
            {actionLabel}
          </Button>
          {secondaryLabel && onSecondary && (
            <Button onClick={onSecondary} variant="ghost" className="rounded-full px-6 font-bold text-secondary/70">
              {secondaryLabel}
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}

function Matches({ dogs, onOpen, myAppsByPet }: { dogs: Dog[]; onOpen: (d: Dog) => void; myAppsByPet: Map<string, MyApp[]> }) {
  return (
    <div className="pt-2">
      <h1 className="font-display font-black text-3xl text-secondary mb-1">Your Matches</h1>
      <p className="text-sm text-muted-foreground mb-5">
        {dogs.length === 0 ? "Start swiping to meet your forever friend." : `${dogs.length} pup${dogs.length === 1 ? "" : "s"} waiting to meet you.`}
      </p>
      {dogs.length === 0 ? (
        <div className="rounded-3xl bg-card border border-border shadow-soft p-8 text-center">
          <div className="text-5xl mb-3">💛</div>
          <p className="text-secondary/70 font-semibold">No matches yet</p>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3">
          {dogs.map((d) => (
            (() => { const apps = myAppsByPet.get(d.id) ?? []; return (
            <button
              key={d.id}
              onClick={() => onOpen(d)}
              className="relative aspect-[3/4] rounded-3xl overflow-hidden shadow-card group"
            >
              <img src={d.photo} alt={d.name} className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition" />
              <div className="absolute inset-0 bg-gradient-to-t from-secondary/90 to-transparent" />
              <div className="absolute bottom-0 left-0 right-0 p-3 text-primary-foreground text-left">
                <div className="font-display font-black text-xl leading-none">{d.name}</div>
                <div className="text-[11px] opacity-90 mt-0.5">{d.ageLabel} · {d.breed}</div>
                {apps.length > 0 && (
                  <div className="mt-1.5 flex flex-wrap gap-1">
                    {apps.map((a, i) => (
                      <span key={i} className={`text-[9px] uppercase tracking-wider font-extrabold px-1.5 py-0.5 rounded-full ${statusPillClass(a.status)}`}>
                        {a.type} · {statusLabel(a.status)}
                      </span>
                    ))}
                  </div>
                )}
              </div>
              <div className="absolute top-2 right-2 size-8 grid place-items-center rounded-full bg-card/90 text-like">
                <Heart className="size-4" fill="currentColor" />
              </div>
            </button>
            ); })()
          ))}
        </div>
      )}
    </div>
  );
}

function SettingsPanel({ filters, setFilters, species, onOpenAdopter }: { filters: Filters; setFilters: (f: Filters) => void; species: "Dogs" | "Cats"; onOpenAdopter: () => void }) {
  const isCats = species === "Cats";
  const update = <K extends keyof Filters>(k: K, v: Filters[K]) => setFilters({ ...filters, [k]: v });
  const toggleEnergy = (n: number) => {
    const has = filters.energy.includes(n);
    update("energy", (has ? filters.energy.filter((x) => x !== n) : [...filters.energy, n]).sort());
  };
  const toggleSize = (s: "Small" | "Medium" | "Large") => {
    const has = filters.size.includes(s);
    update("size", has ? filters.size.filter((x) => x !== s) : [...filters.size, s]);
  };

  return (
    <div className="pt-2 pb-6 space-y-5">
      <div>
        <h1 className="font-display font-black text-3xl text-secondary">Find your match</h1>
        <p className="text-sm text-muted-foreground mt-1">Tell us what kind of furkid fits your home.</p>
      </div>

      <button
        onClick={onOpenAdopter}
        className="w-full text-left rounded-3xl p-5 border border-border bg-card shadow-soft hover:bg-muted/40 transition"
      >
        <div className="font-display font-extrabold text-lg text-secondary">Your adopter profile</div>
        <div className="text-xs text-muted-foreground mt-1">Kids, home, lifestyle, experience — sent with every application.</div>
      </button>

      <Section title="Age" subtitle={`${filters.minAge} – ${filters.maxAge} years`}>
        <div className="px-1 pt-2">
          <Slider
            min={0} max={15} step={1}
            value={[filters.minAge, filters.maxAge]}
            onValueChange={(v) => setFilters({ ...filters, minAge: v[0], maxAge: v[1] })}
          />
          <div className="flex justify-between text-[11px] text-muted-foreground mt-2 font-semibold">
            <span>{isCats ? "Kitten" : "Puppy"}</span><span>Senior</span>
          </div>
        </div>
      </Section>

      <Section title="Energy level" subtitle="Pick all that work for you">
        <div className="flex gap-2">
          {[1, 2, 3, 4, 5].map((n) => {
            const on = filters.energy.includes(n);
            const label = ["", "Low", "Chill", "Medium", "High", "Zoomies"][n];
            return (
              <button
                key={n}
                onClick={() => toggleEnergy(n)}
                className={`flex-1 rounded-2xl py-3 border-2 text-[11px] font-bold transition ${
                  on ? "grad-warm text-primary-foreground border-transparent shadow-soft" : "bg-card border-border text-secondary/60"
                }`}
              >
                <Zap className="size-4 mx-auto mb-1" />
                {label}
              </button>
            );
          })}
        </div>
      </Section>

      <Section title="Size">
        <div className="flex gap-2">
          {(["Small", "Medium", "Large"] as const).map((s) => {
            const on = filters.size.includes(s);
            return (
              <button
                key={s}
                onClick={() => toggleSize(s)}
                className={`flex-1 rounded-2xl py-3 border-2 text-sm font-bold transition ${
                  on ? "grad-warm text-primary-foreground border-transparent" : "bg-card border-border text-secondary/60"
                }`}
              >{s}</button>
            );
          })}
        </div>
      </Section>

      <Section title="Sex">
        <div className="flex gap-2">
          {(["Any", "Female", "Male"] as const).map((s) => (
            <button
              key={s}
              onClick={() => update("sex", s)}
              className={`flex-1 rounded-2xl py-3 border-2 text-sm font-bold transition ${
                filters.sex === s ? "grad-warm text-primary-foreground border-transparent" : "bg-card border-border text-secondary/60"
              }`}
            >{s}</button>
          ))}
        </div>
      </Section>

      <Section title="Gets along with">
        <ToggleRow icon={<Baby className="size-4" />} label="Kids" value={filters.goodWithKids} onChange={(v) => update("goodWithKids", v)} />
        <ToggleRow icon={<DogIcon className="size-4" />} label={isCats ? "Dogs" : "Other dogs"} value={filters.goodWithDogs} onChange={(v) => update("goodWithDogs", v)} />
        <ToggleRow icon={<Cat className="size-4" />} label={isCats ? "Other cats" : "Cats"} value={filters.goodWithCats} onChange={(v) => update("goodWithCats", v)} />
      </Section>

      <Section title="Health">
        <ToggleRow icon={<Syringe className="size-4" />} label="Fully vaccinated only" value={filters.vaccinatedOnly} onChange={(v) => update("vaccinatedOnly", v)} />
        <ToggleRow icon={<Stethoscope className="size-4" />} label="No ongoing medical issues" value={filters.noMedical} onChange={(v) => update("noMedical", v)} />
      </Section>

      <Button
        variant="ghost"
        className="w-full text-secondary/60 font-bold"
        onClick={() => setFilters(defaultFilters)}
      >Reset all filters</Button>
    </div>
  );
}

function Section({ title, subtitle, children }: { title: string; subtitle?: string; children: React.ReactNode }) {
  return (
    <div className="bg-card rounded-3xl p-5 shadow-soft border border-border/60">
      <div className="flex items-baseline justify-between mb-3">
        <h2 className="font-display font-extrabold text-lg text-secondary">{title}</h2>
        {subtitle && <span className="text-xs font-semibold text-muted-foreground">{subtitle}</span>}
      </div>
      <div className="space-y-2">{children}</div>
    </div>
  );
}

function ToggleRow({ icon, label, value, onChange }: { icon: React.ReactNode; label: string; value: boolean; onChange: (v: boolean) => void }) {
  return (
    <div className="flex items-center justify-between py-1.5">
      <Label className="flex items-center gap-2.5 text-sm font-semibold text-secondary cursor-pointer">
        <span className="size-8 grid place-items-center rounded-xl bg-muted text-secondary/70">{icon}</span>
        {label}
      </Label>
      <Switch checked={value} onCheckedChange={onChange} />
    </div>
  );
}

function ProfileSheet({ dog, onClose, onApply, myApps = [] }: { dog: Dog; onClose: () => void; onApply: (t: "adopt" | "foster") => void; myApps?: MyApp[] }) {
  const photos = dog.photos && dog.photos.length > 0 ? dog.photos : [dog.photo];
  const [idx, setIdx] = useState(0);
  const prev = () => setIdx((i) => (i - 1 + photos.length) % photos.length);
  const next = () => setIdx((i) => (i + 1) % photos.length);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowLeft") { e.preventDefault(); prev(); }
      else if (e.key === "ArrowRight") { e.preventDefault(); next(); }
      else if (e.key === "Escape") { e.preventDefault(); onClose(); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [photos.length]);
  return (
    <motion.div
      className="fixed inset-0 z-50 bg-secondary/60 backdrop-blur-sm flex items-end sm:items-center justify-center"
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      onClick={onClose}
    >
      <motion.div
        className="w-full max-w-md max-h-[92vh] overflow-y-auto bg-background rounded-t-[2.5rem] sm:rounded-[2.5rem] shadow-card no-scrollbar"
        initial={{ y: "100%" }} animate={{ y: 0 }} exit={{ y: "100%" }}
        transition={{ type: "spring", damping: 30, stiffness: 280 }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="relative aspect-[3/4]">
          <AnimatePresence initial={false} mode="popLayout">
            <motion.img
              key={photos[idx]}
              src={photos[idx]}
              alt={`${dog.name} photo ${idx + 1}`}
              className="absolute inset-0 w-full h-full object-cover rounded-t-[2.5rem]"
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              transition={{ duration: 0.18 }}
            />
          </AnimatePresence>
          <div className="absolute inset-0 bg-gradient-to-t from-secondary/90 via-transparent rounded-t-[2.5rem]" />
          <button onClick={onClose} className="absolute top-4 left-4 size-10 rounded-full bg-card/90 text-secondary grid place-items-center shadow-soft">
            <ChevronLeft className="size-5" />
          </button>
          {photos.length > 1 && (
            <>
              <button
                onClick={prev}
                aria-label="Previous photo"
                className="absolute left-3 top-1/2 -translate-y-1/2 size-10 rounded-full bg-card/85 hover:bg-card text-secondary grid place-items-center shadow-soft"
              >
                <ChevronLeft className="size-5" />
              </button>
              <button
                onClick={next}
                aria-label="Next photo"
                className="absolute right-3 top-1/2 -translate-y-1/2 size-10 rounded-full bg-card/85 hover:bg-card text-secondary grid place-items-center shadow-soft"
              >
                <ChevronRight className="size-5" />
              </button>
              <div className="absolute top-4 right-4 bg-card/85 text-secondary text-[11px] font-bold px-2.5 py-1 rounded-full shadow-soft">
                {idx + 1} / {photos.length}
              </div>
              <div className="absolute bottom-24 left-0 right-0 flex justify-center gap-1.5">
                {photos.map((_, i) => (
                  <button
                    key={i}
                    onClick={() => setIdx(i)}
                    aria-label={`Go to photo ${i + 1}`}
                    className={`h-1.5 rounded-full transition-all ${i === idx ? "w-6 bg-card" : "w-1.5 bg-card/50"}`}
                  />
                ))}
              </div>
            </>
          )}
          <div className="absolute bottom-0 left-0 right-0 p-6 text-primary-foreground">
            <h2 className="font-display font-black text-4xl">{dog.name}</h2>
            <p className="font-semibold opacity-90">{dog.ageLabel} · {dog.sex} · {dog.breed}</p>
          </div>
        </div>

        <div className="p-6 space-y-5">
          <p className="text-secondary/85 leading-relaxed italic">"{dog.bio}"</p>

          {dog.longBio && (
            <div className="space-y-2">
              <h3 className="font-display font-extrabold text-sm text-secondary uppercase tracking-wide">About {dog.name}</h3>
              {dog.longBio.split(/\n\s*\n/).map((para, i) => (
                <p key={i} className="text-sm text-secondary/85 leading-relaxed whitespace-pre-line">{para}</p>
              ))}
            </div>
          )}

          {dog.bonded && (
            <div className="rounded-2xl bg-accent/20 border border-accent/40 p-3 text-sm text-secondary font-semibold flex items-center gap-2">
              <Heart className="size-4 text-primary" fill="currentColor" /> Bonded with {dog.bonded} — would love to be adopted together.
            </div>
          )}

          <div className="grid grid-cols-2 gap-2.5">
            <Fact label="Size" value={`${dog.size} · ${dog.weightKg} kg`} />
            <Fact label="Energy" value={`${dog.energy} / 5`} />
            <Fact label="Rescued" value={dog.rescued} />
            <Fact label="Status" value={dog.neutered ? "Neutered" : "Intact"} />
          </div>

          <div>
            <h3 className="font-display font-extrabold text-sm text-secondary uppercase tracking-wide mb-2">Health</h3>
            <div className="flex flex-wrap gap-1.5">
              <Tag good={dog.vaccinated}>{dog.vaccinated ? "Vaccinated" : "Vaccinations in progress"}</Tag>
              <Tag good={dog.neutered}>{dog.neutered ? "Neutered" : "Not yet neutered"}</Tag>
              {dog.medical && <Tag good={false}>{dog.medical}</Tag>}
            </div>
          </div>

          <div>
            <h3 className="font-display font-extrabold text-sm text-secondary uppercase tracking-wide mb-2">Gets along with</h3>
            <div className="flex flex-wrap gap-1.5">
              <Tag good={dog.goodWithKids}>Kids</Tag>
              <Tag good={dog.goodWithDogs}>Other dogs</Tag>
              <Tag good={dog.goodWithCats}>Cats</Tag>
              <Tag good={!dog.ownerExperience}>{dog.ownerExperience ? "Needs experienced owner" : "First-time owner OK"}</Tag>
            </div>
            {dog.ownerExperience && (
              <p className="text-[11px] text-muted-foreground mt-1.5">
                "Experienced owner" = 2+ years of consistently owning, training, fostering or rescuing dogs.
              </p>
            )}
          </div>

          {myApps.length > 0 && (
            <div className="rounded-2xl border-2 border-primary/30 bg-primary/5 p-3 space-y-1.5">
              <div className="text-[10px] uppercase tracking-wider font-bold text-primary">Your applications for {dog.name}</div>
              {myApps.map((a, i) => (
                <div key={i} className="flex items-center justify-between text-sm">
                  <span className="font-bold capitalize text-secondary">{a.type}</span>
                  <span className={`text-[10px] uppercase tracking-wider font-extrabold px-2 py-0.5 rounded-full ${statusPillClass(a.status)}`}>{statusLabel(a.status)}</span>
                </div>
              ))}
              <p className="text-[11px] text-muted-foreground pt-0.5">Furkids will reach out by email. You'll see the latest status here.</p>
            </div>
          )}

          <div className="space-y-2">
            {(() => {
              const adoptApplied = myApps.some((a) => a.type === "adopt");
              const fosterApplied = myApps.some((a) => a.type === "foster");
              return <>
            <button
              onClick={() => onApply("adopt")}
              className={`block w-full text-center font-display font-extrabold text-lg py-4 rounded-2xl shadow-card ${adoptApplied ? "bg-muted text-secondary border border-border" : "grad-warm text-primary-foreground"}`}
            >{adoptApplied ? `Adoption application sent` : `Adopt · ${dog.name}`}</button>
            <button
              onClick={() => onApply("foster")}
              className={`block w-full text-center font-display font-extrabold text-base py-3 rounded-2xl shadow-soft ${fosterApplied ? "bg-muted text-secondary border border-border" : "bg-secondary text-primary-foreground"}`}
            >{fosterApplied ? `Foster application sent` : `Foster · ${dog.name}`}</button>
              </>;
            })()}
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}

function Underdogs({ dogs, onOpen }: { dogs: Dog[]; onOpen: (d: Dog) => void }) {
  const list = dogs
    .filter((d) => d.intakeDate)
    .map((d) => ({ d, days: daysAtFurkids(d) ?? 0 }))
    .sort((a, b) => b.days - a.days);
  const longStay = list.filter((x) => x.days >= UNDERDOG_DAYS);
  return (
    <div className="pt-2">
      <h1 className="font-display font-black text-3xl text-secondary mb-1">Underdogs</h1>
      <p className="text-sm text-muted-foreground mb-5">
        Pups who've been waiting the longest at Furkids. Give them an extra look.
      </p>
      {list.length === 0 ? (
        <div className="rounded-3xl bg-card border border-border shadow-soft p-8 text-center">
          <div className="text-5xl mb-3">🐾</div>
          <p className="text-secondary/70 font-semibold">No intake dates yet</p>
          <p className="text-xs text-muted-foreground mt-1">Admins can add an intake date to each pet to surface them here.</p>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3">
          {(longStay.length ? longStay : list.slice(0, 10)).map(({ d, days }) => {
            const years = Math.floor(days / 365);
            const months = Math.floor((days % 365) / 30);
            const stayLabel = years >= 1 ? `${years}y ${months}m` : `${Math.max(1, Math.floor(days / 30))}m`;
            return (
              <button
                key={d.id}
                onClick={() => onOpen(d)}
                className="relative aspect-[3/4] rounded-3xl overflow-hidden shadow-card group"
              >
                <img src={d.photo} alt={d.name} className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition" />
                <div className="absolute inset-0 bg-gradient-to-t from-secondary/90 to-transparent" />
                <div className="absolute top-2 left-2 flex items-center gap-1 bg-accent text-secondary text-[10px] font-extrabold uppercase tracking-wider px-2 py-1 rounded-full shadow-soft">
                  <Clock className="size-3" /> {stayLabel}
                </div>
                <div className="absolute bottom-0 left-0 right-0 p-3 text-primary-foreground text-left">
                  <div className="font-display font-black text-xl leading-none">{d.name}</div>
                  <div className="text-[11px] opacity-90 mt-0.5">{d.ageLabel} · {d.breed}</div>
                </div>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

function HowToModal({ onClose }: { onClose: () => void }) {
  const rows = [
    { icon: <X className="size-5 text-nope" strokeWidth={3} />, title: "Tap ✕ or swipe left", body: "Pass — they won't show up again unless you reset." },
    { icon: <Heart className="size-5 text-like" fill="currentColor" />, title: "Tap ♥ or swipe right", body: "Save them to Matches so you can come back later." },
    { icon: <Sparkles className="size-5 text-super" />, title: "Swipe up (or ↑)", body: "Adopt me — sends straight to the application." },
    { icon: <Undo2 className="size-5 text-secondary/70" />, title: "Undo", body: "Changed your mind? Bring the last pup back." },
    { icon: <PawPrint className="size-5 text-secondary/70" />, title: "Tap the card", body: "Full story, photos, health notes and apply buttons." },
    { icon: <Clock className="size-5 text-accent-foreground" />, title: "Underdogs", body: "Pups who've been waiting at Furkids for 2+ years. Tap the Underdogs tab to give them an extra look — they need it most." },
  ];
  return (
    <motion.div
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 bg-secondary/70 backdrop-blur-sm grid place-items-center p-5"
      onClick={onClose}
    >
      <motion.div
        initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 20, opacity: 0 }}
        className="bg-card rounded-3xl shadow-card max-w-sm w-full p-6 space-y-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div>
          <h2 className="font-display font-black text-2xl text-secondary">How Pawmance works</h2>
          <p className="text-sm text-muted-foreground mt-1">Swipe through pups looking for their forever home.</p>
        </div>
        <ul className="space-y-3">
          {rows.map((r, i) => (
            <li key={i} className="flex gap-3 items-start">
              <span className="size-9 grid place-items-center rounded-xl bg-muted shrink-0">{r.icon}</span>
              <div>
                <div className="font-bold text-sm text-secondary">{r.title}</div>
                <div className="text-xs text-muted-foreground">{r.body}</div>
              </div>
            </li>
          ))}
        </ul>
        <Button onClick={onClose} className="w-full grad-warm text-primary-foreground border-0 rounded-2xl font-bold py-3">
          Got it — let's meet some pups
        </Button>
      </motion.div>
    </motion.div>
  );
}

function statusPillClass(status: MyApp["status"]) {
  switch (status) {
    case "approved": return "bg-like/15 text-like";
    case "in_trial": return "bg-super/15 text-super";
    case "rejected": return "bg-destructive/15 text-destructive";
    case "reviewing": return "bg-accent text-secondary";
    case "archived": return "bg-muted text-muted-foreground";
    case "new":
    default: return "bg-primary/15 text-primary";
  }
}

function statusLabel(status: MyApp["status"]) {
  if (status === "in_trial") return "In Trial";
  return status.charAt(0).toUpperCase() + status.slice(1);
}

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl bg-muted/60 p-3">
      <div className="text-[10px] uppercase tracking-wider text-muted-foreground font-bold">{label}</div>
      <div className="text-sm font-bold text-secondary mt-0.5">{value}</div>
    </div>
  );
}

function Tag({ good, children }: { good: boolean; children: React.ReactNode }) {
  return (
    <span className={`text-xs font-bold px-3 py-1.5 rounded-full ${good ? "bg-like/15 text-like" : "bg-muted text-muted-foreground"}`}>
      {good ? "✓" : "—"} {children}
    </span>
  );
}

function MatchModal({ dog, onClose }: { dog: Dog; onClose: () => void }) {
  return (
    <motion.div
      className="fixed inset-0 z-50 bg-secondary/80 backdrop-blur-md grid place-items-center p-6"
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      onClick={onClose}
    >
      <motion.div
        initial={{ scale: 0.7, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.8, opacity: 0 }}
        transition={{ type: "spring", damping: 18, stiffness: 220 }}
        className="text-center text-primary-foreground"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="font-display font-black text-6xl grad-warm bg-clip-text text-transparent leading-none mb-4">
          It's a match!
        </div>
        <p className="text-card/90 mb-6 max-w-xs mx-auto">
          {dog.name} is saved to your Matches. Open their story whenever you're ready to apply.
        </p>
        <div className="relative mx-auto size-56 rounded-[2rem] overflow-hidden shadow-card mb-6">
          <img src={dog.photo} alt={dog.name} className="absolute inset-0 w-full h-full object-cover" />
        </div>
        <button
          onClick={onClose}
          className="bg-card text-secondary font-bold px-8 py-3 rounded-full shadow-card"
        >Keep swiping</button>
      </motion.div>
    </motion.div>
  );
}

function getMismatches(dog: Dog, p: AdopterProfile): string[] {
  const r: string[] = [];
  if (dog.ownerExperience && (p.yearsExperience ?? 0) < 2) {
    r.push(`${dog.name} needs an experienced owner, and your profile shows fewer than 2 years with dogs.`);
  }
  if (!dog.goodWithKids && p.hasKids) {
    r.push(`${dog.name} isn't comfortable around kids, and you have children at home${p.kidsAges ? ` (${p.kidsAges})` : ""}.`);
  }
  if (!dog.goodWithDogs && (p.numDogs ?? 0) > 0) {
    r.push(`${dog.name} doesn't get along with other dogs, and you already have ${p.numDogs} at home.`);
  }
  if (!dog.goodWithCats && (p.numCats ?? 0) > 0) {
    r.push(`${dog.name} doesn't do well with cats, and you have ${p.numCats} at home.`);
  }
  if (dog.size === "Large" && (p.accommodationType === "studio" || p.accommodationType === "apartment")) {
    r.push(`${dog.name} is a large dog and may need more space than a ${p.accommodationType}.`);
  }
  if (dog.energy >= 4 && p.lifestyle === "office") {
    r.push(`${dog.name} is high-energy (${dog.energy}/5) and shouldn't be left alone all day during office hours.`);
  }
  if (p.allergies) {
    r.push("Your profile notes someone in the household is allergic to dogs.");
  }
  if (p.accommodationType && !p.accommodationAllowsPets) {
    r.push("Your profile says your accommodation doesn't allow pets — Furkids will need landlord approval.");
  }
  return r;
}

function MismatchModal({
  dog, reasons, onPass, onContinue, onEditProfile,
}: {
  dog: Dog;
  reasons: string[];
  onPass: () => void;
  onContinue: () => void;
  onEditProfile: () => void;
}) {
  return (
    <motion.div
      className="fixed inset-0 z-50 bg-secondary/70 backdrop-blur-sm grid place-items-center p-5"
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
    >
      <motion.div
        initial={{ scale: 0.85, opacity: 0, y: 20 }}
        animate={{ scale: 1, opacity: 1, y: 0 }}
        exit={{ scale: 0.9, opacity: 0 }}
        transition={{ type: "spring", damping: 22, stiffness: 260 }}
        className="w-full max-w-sm bg-background rounded-[2rem] shadow-card overflow-hidden"
      >
        <div className="grad-warm text-primary-foreground p-5 flex items-center gap-3">
          <div className="size-11 rounded-2xl bg-card/25 grid place-items-center shrink-0">
            <AlertTriangle className="size-6" />
          </div>
          <div>
            <h2 className="font-display font-black text-xl leading-tight">Hmm, not a perfect match</h2>
            <p className="text-xs opacity-90">You and {dog.name} might not be the best fit — here's why:</p>
          </div>
        </div>
        <div className="p-5 space-y-3">
          <ul className="space-y-2">
            {reasons.map((r, i) => (
              <li key={i} className="flex gap-2 text-sm text-secondary/90">
                <span className="text-primary mt-0.5">•</span>
                <span>{r}</span>
              </li>
            ))}
          </ul>
          <p className="text-xs text-muted-foreground pt-1">
            Furkids reviews every application carefully, so they'll talk this through with you if you'd like to proceed.
          </p>
          <div className="space-y-2 pt-2">
            <button
              onClick={onContinue}
              className="w-full grad-warm text-primary-foreground font-bold py-3 rounded-2xl shadow-soft"
            >Continue anyway — I understand</button>
            <button
              onClick={onPass}
              className="w-full bg-card border border-border text-secondary font-bold py-3 rounded-2xl"
            >Pass on {dog.name}</button>
            <button
              onClick={onEditProfile}
              className="w-full text-xs text-muted-foreground hover:text-secondary py-1"
            >Edit my adopter profile</button>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}
