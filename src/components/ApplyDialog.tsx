import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import {
  AlertDialog, AlertDialogContent, AlertDialogHeader, AlertDialogTitle,
  AlertDialogDescription, AlertDialogFooter, AlertDialogAction, AlertDialogCancel,
} from "@/components/ui/alert-dialog";
import { supabase } from "@/integrations/supabase/client";
import {
  useAdopterProfile,
  lifestyleLabel,
  accommodationLabel,
  type AdopterProfile,
} from "@/hooks/useAdopterProfile";
import { toast } from "sonner";
import { Heart, Home as HomeIcon, UserCog, AlertTriangle } from "lucide-react";
import { recordSubmittedApplication } from "@/hooks/useMyApplications";

type Props = {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  petId: string;
  petName: string;
  defaultType?: "adopt" | "foster";
  onEditProfile?: () => void;
  mismatches?: string[];
};

type AppDetails = {
  whenAdopting: "anytime" | "other";
  whenAdoptingOther: string;
  dogSleepLocation: string;
  indoorsLiving: boolean;
  workPlan: string;
  walkTwiceDaily: boolean;
  vaxAnnual: boolean;
  takeWhenLeaving: "yes" | "no" | "maybe";
  reasonForAdopting: string;
};

const emptyDetails: AppDetails = {
  whenAdopting: "anytime",
  whenAdoptingOther: "",
  dogSleepLocation: "",
  indoorsLiving: true,
  workPlan: "",
  walkTwiceDaily: true,
  vaxAnnual: true,
  takeWhenLeaving: "yes",
  reasonForAdopting: "",
};

export function ApplyDialog({
  open, onOpenChange, petId, petName, defaultType = "adopt", onEditProfile, mismatches = [],
}: Props) {
  const { profile, setProfile } = useAdopterProfile();
  const [type, setType] = useState<"adopt" | "foster">(defaultType);
  const [message, setMessage] = useState("");
  const [details, setDetails] = useState<AppDetails>(emptyDetails);
  const [agreed, setAgreed] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [confirmMismatch, setConfirmMismatch] = useState(false);

  const update = <K extends keyof AdopterProfile>(k: K, v: AdopterProfile[K]) =>
    setProfile({ ...profile, [k]: v });
  const setD = <K extends keyof AppDetails>(k: K, v: AppDetails[K]) =>
    setDetails((d) => ({ ...d, [k]: v }));

  const submit = async (force = false) => {
    if (!profile.fullName.trim() || !/.+@.+\..+/.test(profile.email)) {
      toast.error("Please add your name and a valid email.");
      return;
    }
    if (!agreed) {
      toast.error("Please review and accept the adoption agreement.");
      return;
    }
    if (mismatches.length > 0 && !force) {
      setConfirmMismatch(true);
      return;
    }
    setSubmitting(true);
    const { data: userData } = await supabase.auth.getUser();
    const { error } = await supabase.from("applications").insert({
      pet_id: petId,
      pet_name: petName,
      type,
      full_name: profile.fullName.trim().slice(0, 120),
      email: profile.email.trim().slice(0, 200),
      phone: profile.phone.trim().slice(0, 40) || null,
      message: message.trim().slice(0, 2000) || null,
      user_id: userData.user?.id ?? null,
      adopter_profile: {
        // Identity & contact
        nationality: profile.nationality,
        profession: profile.profession,
        ageYears: profile.ageYears,
        whatsapp: profile.whatsapp,
        emergencyContact: profile.emergencyContact,
        primaryAdopterName: profile.primaryAdopterName,
        // Household
        hasKids: profile.hasKids,
        kidsAges: profile.kidsAges,
        householdDescription: profile.householdDescription,
        numDogs: profile.numDogs,
        numCats: profile.numCats,
        currentPets: profile.currentPets,
        pastPets: profile.pastPets,
        allergies: profile.allergies,
        // Experience
        yearsExperience: profile.yearsExperience,
        yearsCats: profile.yearsCats,
        yearsFostering: profile.yearsFostering,
        yearsRescuing: profile.yearsRescuing,
        trainedDogs: profile.trainedDogs,
        // Lifestyle
        lifestyle: profile.lifestyle,
        lifestyleLabel: lifestyleLabel[profile.lifestyle],
        // Accommodation
        accommodationType: profile.accommodationType,
        accommodationLabel: accommodationLabel[profile.accommodationType],
        accommodationAllowsPets: profile.accommodationAllowsPets,
        address: profile.address,
        // Location
        location: profile.location,
        countryOther: profile.countryOther,
        city: profile.city,
        yearsInQatar: profile.yearsInQatar,
        plannedStayYears: profile.plannedStayYears,
        // Application-specific
        application: {
          whenAdopting: details.whenAdopting === "other"
            ? details.whenAdoptingOther.slice(0, 120) || "Other"
            : "Anytime now",
          dogSleepLocation: details.dogSleepLocation.slice(0, 300),
          indoorsLiving: details.indoorsLiving,
          workPlan: details.workPlan.slice(0, 500),
          walkTwiceDaily: details.walkTwiceDaily,
          vaxAnnual: details.vaxAnnual,
          takeWhenLeaving: details.takeWhenLeaving,
          reasonForAdopting: details.reasonForAdopting.slice(0, 800),
        },
        agreementsAccepted: true,
        agreementsAcceptedAt: new Date().toISOString(),
        notes: profile.notes,
      },
    });
    setSubmitting(false);
    if (error) { toast.error("Couldn't send your application: " + error.message); return; }
    recordSubmittedApplication({
      pet_id: petId, type, status: "new", created_at: new Date().toISOString(),
    });
    toast.success(`Application sent for ${petName}! Furkids will be in touch.`);
    onOpenChange(false);
    setMessage("");
    setDetails(emptyDetails);
    setAgreed(false);
    setConfirmMismatch(false);
  };

  return (
    <>
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md max-h-[92vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="font-display text-2xl flex items-center gap-2">
            {type === "adopt" ? <Heart className="size-5 text-primary" /> : <HomeIcon className="size-5 text-primary" />}
            {type === "adopt" ? "Adopt" : "Foster"} {petName}
          </DialogTitle>
          <DialogDescription>
            Furkids reviews every application personally. Auto-saves on this device.
          </DialogDescription>
        </DialogHeader>

        <div className="flex gap-2 pb-2">
          {(["adopt", "foster"] as const).map((t) => (
            <button
              key={t}
              onClick={() => setType(t)}
              className={`flex-1 py-2 rounded-xl text-sm font-bold border-2 transition ${
                type === t ? "grad-warm text-primary-foreground border-transparent" : "bg-card border-border text-secondary/60"
              }`}
            >{t === "adopt" ? "Adopt" : "Foster"}</button>
          ))}
        </div>

        <div className="space-y-3">
          {/* Contact */}
          <Section title="Contact">
            <F label="Full name *">
              <Input value={profile.fullName} onChange={(e) => update("fullName", e.target.value)} maxLength={120} />
            </F>
            <div className="grid grid-cols-2 gap-3">
              <F label="Email *"><Input type="email" value={profile.email} onChange={(e) => update("email", e.target.value)} maxLength={200} /></F>
              <F label="Phone"><Input value={profile.phone} onChange={(e) => update("phone", e.target.value)} placeholder="+974 …" maxLength={40} /></F>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <F label="WhatsApp"><Input value={profile.whatsapp} onChange={(e) => update("whatsapp", e.target.value)} placeholder="+974 …" maxLength={40} /></F>
              <F label="Emergency contact"><Input value={profile.emergencyContact} onChange={(e) => update("emergencyContact", e.target.value)} placeholder="Name + number" maxLength={120} /></F>
            </div>
          </Section>

          {/* Accommodation */}
          <Section title="Home">
            <div className="grid grid-cols-2 gap-3">
              <F label="Accommodation">
                <Select value={profile.accommodationType} onValueChange={(v) => update("accommodationType", v as AdopterProfile["accommodationType"])}>
                  <SelectTrigger><SelectValue placeholder="Type" /></SelectTrigger>
                  <SelectContent>
                    {(["own_villa","apartment","studio","shared_villa","shared_apartment","other"] as const).map(k => (
                      <SelectItem key={k} value={k}>{accommodationLabel[k]}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </F>
              <F label="Lifestyle">
                <Select value={profile.lifestyle} onValueChange={(v) => update("lifestyle", v as AdopterProfile["lifestyle"])}>
                  <SelectTrigger><SelectValue placeholder="A typical day" /></SelectTrigger>
                  <SelectContent>
                    {(["work_from_home","stay_at_home","hybrid","office"] as const).map(k => (
                      <SelectItem key={k} value={k}>{lifestyleLabel[k]}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </F>
            </div>
            <Toggle label="My accommodation allows pets" value={profile.accommodationAllowsPets} onChange={(v) => update("accommodationAllowsPets", v)} />
            <Toggle label={`${petName} will live indoors with us`} value={details.indoorsLiving} onChange={(v) => setD("indoorsLiving", v)} />
            <F label="Where will the dog sleep?">
              <Input value={details.dogSleepLocation} onChange={(e) => setD("dogSleepLocation", e.target.value)} placeholder="e.g. dog bed in the living room" maxLength={300} />
            </F>
          </Section>

          {/* Household */}
          <Section title="Household">
            <Toggle label="Kids at home" value={profile.hasKids} onChange={(v) => update("hasKids", v)} />
            {profile.hasKids && (
              <Input value={profile.kidsAges} onChange={(e) => update("kidsAges", e.target.value)} placeholder="Ages, e.g. 4 and 7" maxLength={120} />
            )}
            <F label="Who lives with you?">
              <Textarea rows={2} value={profile.householdDescription} onChange={(e) => update("householdDescription", e.target.value)} placeholder="Partner, family, roommates…" maxLength={500} />
            </F>
            <div className="grid grid-cols-2 gap-3">
              <F label="Dogs at home"><Input type="number" min={0} value={profile.numDogs} onChange={(e) => update("numDogs", Number(e.target.value) || 0)} /></F>
              <F label="Cats at home"><Input type="number" min={0} value={profile.numCats} onChange={(e) => update("numCats", Number(e.target.value) || 0)} /></F>
            </div>
            <Toggle label="Anyone allergic to dogs" value={profile.allergies} onChange={(v) => update("allergies", v)} />
          </Section>

          {/* Daily plan & commitments */}
          <Section title="Daily life & commitment">
            <F label="When do you plan to adopt?">
              <Select value={details.whenAdopting} onValueChange={(v) => setD("whenAdopting", v as AppDetails["whenAdopting"])}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="anytime">Anytime now</SelectItem>
                  <SelectItem value="other">Other (specify)</SelectItem>
                </SelectContent>
              </Select>
            </F>
            {details.whenAdopting === "other" && (
              <Input value={details.whenAdoptingOther} onChange={(e) => setD("whenAdoptingOther", e.target.value)} placeholder="e.g. in 3 weeks after I move" maxLength={120} />
            )}
            <F label={`Plan for ${petName} while you're at work (dogs shouldn't be alone >4 hrs)`}>
              <Textarea rows={2} value={details.workPlan} onChange={(e) => setD("workPlan", e.target.value)} placeholder="e.g. work from home, dog walker midday…" maxLength={500} />
            </F>
            <Toggle label="Will walk the dog at least twice daily" value={details.walkTwiceDaily} onChange={(v) => setD("walkTwiceDaily", v)} />
            <Toggle label="Will keep vaccinations updated yearly" value={details.vaxAnnual} onChange={(v) => setD("vaxAnnual", v)} />
            {profile.location === "qatar" && (
              <F label="If you leave Qatar, will you take the dog?">
                <Select value={details.takeWhenLeaving} onValueChange={(v) => setD("takeWhenLeaving", v as AppDetails["takeWhenLeaving"])}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="yes">Yes</SelectItem>
                    <SelectItem value="maybe">Maybe / need guidance</SelectItem>
                    <SelectItem value="no">No</SelectItem>
                  </SelectContent>
                </Select>
              </F>
            )}
            <F label={`Why ${petName}?`}>
              <Textarea rows={3} value={details.reasonForAdopting} onChange={(e) => setD("reasonForAdopting", e.target.value)} placeholder="Tell Furkids why this dog is right for you" maxLength={800} />
            </F>
            <F label="Anything else (optional)">
              <Textarea rows={2} value={message} onChange={(e) => setMessage(e.target.value)} maxLength={2000} />
            </F>
          </Section>

          {/* Agreements */}
          <div className="rounded-2xl border-2 border-primary/30 bg-primary/5 p-4 space-y-2.5">
            <h3 className="font-display font-extrabold text-secondary">Furkids Adoption Agreement</h3>
            <p className="text-xs text-secondary/80 leading-relaxed">
              By submitting, I confirm I am ready for a <b>10+ year commitment</b> and I agree to:
            </p>
            <ul className="text-xs text-secondary/80 leading-relaxed list-disc pl-5 space-y-1">
              <li>Contribute <b>1,200 QAR</b> directly to the partner clinic for {petName}'s rescue, vaccinations, microchip, passport &amp; spay/neuter.</li>
              <li>Complete spay/neuter as soon as medically safe if not already done.</li>
              <li>Keep the dog on leash outside the home unless in a secure enclosed area.</li>
              <li>Commit to the 2-week settle-in trial with photos, videos &amp; updates to the team.</li>
              <li>Cover all post-adoption medical costs, including annual vaccinations and dental care.</li>
              <li>Inform Furkids of any emergency (runaway, medical, change of circumstance).</li>
              <li>Allow <b>only Furkids</b> to rehome the dog if I can no longer keep them.</li>
              <li>Stay in touch with monthly updates (message, photo or video).</li>
              <li>If I leave Qatar permanently, I will relocate the dog with me, including the travel blood test (~700–1,000 QAR) within 3 months of adoption.</li>
              <li>This application form acts as a contract with the Furkids Team.</li>
            </ul>
            <label className="flex items-start gap-2 pt-2 cursor-pointer">
              <Checkbox checked={agreed} onCheckedChange={(v) => setAgreed(!!v)} className="mt-0.5" />
              <span className="text-sm font-bold text-secondary">I have read and agree to all the above.</span>
            </label>
          </div>

          {onEditProfile && (
            <button
              type="button"
              onClick={onEditProfile}
              className="w-full text-xs text-muted-foreground hover:text-secondary flex items-center justify-center gap-1.5 py-1"
            >
              <UserCog className="size-3.5" /> Edit full adopter profile (ID, address, past pets…)
            </button>
          )}
        </div>

        <DialogFooter>
          <Button disabled={submitting || !agreed} onClick={() => submit()} className="grad-warm text-primary-foreground border-0 w-full font-bold text-base py-5">
            {submitting ? "Sending…" : `Send ${type} application`}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
    <AlertDialog open={confirmMismatch} onOpenChange={setConfirmMismatch}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle className="flex items-center gap-2">
            <AlertTriangle className="size-5 text-primary" />
            {petName} may not be the right match
          </AlertDialogTitle>
          <AlertDialogDescription asChild>
            <div className="space-y-2 pt-2 text-left">
              <p>Based on your profile:</p>
              <ul className="list-disc pl-5 space-y-1 text-secondary">
                {mismatches.map((r, i) => <li key={i}>{r}</li>)}
              </ul>
              <p className="pt-2">You can still submit — Furkids will review every application personally.</p>
            </div>
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Reconsider</AlertDialogCancel>
          <AlertDialogAction onClick={() => { setConfirmMismatch(false); submit(true); }}>
            Submit anyway
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
    </>
  );
}

function F({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1.5">
      <Label className="text-xs font-bold text-secondary/80 uppercase tracking-wide">{label}</Label>
      {children}
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <details className="rounded-2xl border border-border bg-muted/30 p-3" open>
      <summary className="text-sm font-bold text-secondary cursor-pointer">{title}</summary>
      <div className="space-y-3 pt-3">{children}</div>
    </details>
  );
}

function Toggle({ label, value, onChange }: { label: string; value: boolean; onChange: (v: boolean) => void }) {
  return (
    <div className="flex items-center justify-between">
      <Label className="text-sm">{label}</Label>
      <Switch checked={value} onCheckedChange={onChange} />
    </div>
  );
}