import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { AdopterProfile, lifestyleLabel, accommodationLabel, requestResumeLink } from "@/hooks/useAdopterProfile";
import { Briefcase, GraduationCap, Users, MapPin, IdCard, Building2, Mail } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

type Props = {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  profile: AdopterProfile;
  setProfile: (p: AdopterProfile) => void;
};

export function AdopterProfileDialog({ open, onOpenChange, profile, setProfile }: Props) {
  const update = <K extends keyof AdopterProfile>(k: K, v: AdopterProfile[K]) =>
    setProfile({ ...profile, [k]: v });
  const [sending, setSending] = useState(false);

  const sendLink = async () => {
    setSending(true);
    try {
      await requestResumeLink(profile.email);
      toast.success("Check your inbox — we sent a resume link.");
    } catch (e: any) {
      toast.error(e?.message ?? "Couldn't send the link.");
    } finally {
      setSending(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="font-display text-2xl">Your adopter profile</DialogTitle>
          <DialogDescription>
            We share this with Furkids when you apply. Auto-saved to your email so you can pick up on any device.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-2">
          <Field label="Full name">
            <Input value={profile.fullName} onChange={(e) => update("fullName", e.target.value)} placeholder="Jane Doe" />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Email">
              <Input type="email" value={profile.email} onChange={(e) => update("email", e.target.value)} placeholder="you@email.com" />
            </Field>
            <Field label="Phone">
              <Input value={profile.phone} onChange={(e) => update("phone", e.target.value)} placeholder="+974 …" />
            </Field>
          </div>
          {/.+@.+\..+/.test(profile.email) && profile.fullName.trim().length > 1 && (
            <button
              type="button"
              onClick={sendLink}
              disabled={sending}
              className="w-full flex items-center justify-center gap-2 text-xs font-semibold text-secondary bg-muted hover:bg-muted/70 rounded-xl py-2 transition disabled:opacity-60"
            >
              <Mail className="size-3.5" />
              {sending ? "Sending…" : "Email me a link to resume on another device"}
            </button>
          )}
          <div className="grid grid-cols-2 gap-3">
            <Field label="WhatsApp">
              <Input value={profile.whatsapp} onChange={(e) => update("whatsapp", e.target.value)} placeholder="+974 …" />
            </Field>
            <Field label="Emergency contact">
              <Input value={profile.emergencyContact} onChange={(e) => update("emergencyContact", e.target.value)} placeholder="Name + number" />
            </Field>
          </div>

          <Group icon={<IdCard className="size-4" />} title="About you">
            <div className="grid grid-cols-2 gap-3">
              <Field label="Nationality">
                <Input value={profile.nationality} onChange={(e) => update("nationality", e.target.value)} />
              </Field>
              <Field label="Your age">
                <Input type="number" min={0} value={profile.ageYears || ""} onChange={(e) => update("ageYears", Number(e.target.value) || 0)} />
              </Field>
            </div>
            <Field label="Profession">
              <Input value={profile.profession} onChange={(e) => update("profession", e.target.value)} />
            </Field>
            <Field label="Primary adopter (full legal name)">
              <Input value={profile.primaryAdopterName} onChange={(e) => update("primaryAdopterName", e.target.value)} placeholder="Responsible person if circumstances change" />
            </Field>
          </Group>

          <Group icon={<Building2 className="size-4" />} title="Accommodation">
            <Select value={profile.accommodationType} onValueChange={(v) => update("accommodationType", v as AdopterProfile["accommodationType"])}>
              <SelectTrigger><SelectValue placeholder="Accommodation type" /></SelectTrigger>
              <SelectContent>
                {(["own_villa","apartment","studio","shared_villa","shared_apartment","other"] as const).map(k => (
                  <SelectItem key={k} value={k}>{accommodationLabel[k]}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <div className="flex items-center justify-between">
              <Label className="text-sm">Accommodation allows pets</Label>
              <Switch checked={profile.accommodationAllowsPets} onCheckedChange={(v) => update("accommodationAllowsPets", v)} />
            </div>
            <Textarea rows={2} value={profile.address} onChange={(e) => update("address", e.target.value)} placeholder="City, street, house/building number" />
          </Group>

          <Group icon={<Briefcase className="size-4" />} title="Lifestyle">
            <Select value={profile.lifestyle} onValueChange={(v) => update("lifestyle", v as AdopterProfile["lifestyle"])}>
              <SelectTrigger><SelectValue placeholder="A typical day looks like…" /></SelectTrigger>
              <SelectContent>
                {(["work_from_home", "stay_at_home", "hybrid", "office"] as const).map((k) => (
                  <SelectItem key={k} value={k}>{lifestyleLabel[k]}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Group>

          <Group icon={<Users className="size-4" />} title="Household">
            <div className="flex items-center justify-between">
              <Label className="text-sm">Kids at home</Label>
              <Switch checked={profile.hasKids} onCheckedChange={(v) => update("hasKids", v)} />
            </div>
            {profile.hasKids && (
              <Input value={profile.kidsAges} onChange={(e) => update("kidsAges", e.target.value)} placeholder="Ages, e.g. 4 and 7" />
            )}
            <Textarea rows={2} value={profile.householdDescription} onChange={(e) => update("householdDescription", e.target.value)} placeholder="Who else lives with you?" />
            <div className="grid grid-cols-2 gap-3">
              <Field label="Dogs at home">
                <Input type="number" min={0} value={profile.numDogs} onChange={(e) => update("numDogs", Number(e.target.value) || 0)} />
              </Field>
              <Field label="Cats at home">
                <Input type="number" min={0} value={profile.numCats} onChange={(e) => update("numCats", Number(e.target.value) || 0)} />
              </Field>
            </div>
            <Textarea rows={2} value={profile.currentPets} onChange={(e) => update("currentPets", e.target.value)} placeholder="Current pets (species, breed, age)" />
            <Textarea rows={2} value={profile.pastPets} onChange={(e) => update("pastPets", e.target.value)} placeholder="Past pets — what happened to them?" />
            <div className="flex items-center justify-between">
              <Label className="text-sm">Anyone in the household allergic to dogs?</Label>
              <Switch checked={profile.allergies} onCheckedChange={(v) => update("allergies", v)} />
            </div>
          </Group>

          <Group icon={<MapPin className="size-4" />} title="Location">
            <Select value={profile.location} onValueChange={(v) => update("location", v as AdopterProfile["location"])}>
              <SelectTrigger><SelectValue placeholder="Where are you based?" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="qatar">Qatar</SelectItem>
                <SelectItem value="other">Another country</SelectItem>
              </SelectContent>
            </Select>
            {profile.location === "other" && (
              <Input value={profile.countryOther} onChange={(e) => update("countryOther", e.target.value)} placeholder="Country" />
            )}
            <Input value={profile.city} onChange={(e) => update("city", e.target.value)} placeholder="City / area (e.g. Doha, West Bay)" />
            {profile.location === "qatar" && (
              <div className="grid grid-cols-2 gap-3">
                <Field label="Years in Qatar">
                  <Input type="number" min={0} value={profile.yearsInQatar || ""} onChange={(e) => update("yearsInQatar", Number(e.target.value) || 0)} />
                </Field>
                <Field label="Plan to stay (yrs)">
                  <Input type="number" min={0} value={profile.plannedStayYears || ""} onChange={(e) => update("plannedStayYears", Number(e.target.value) || 0)} />
                </Field>
              </div>
            )}
          </Group>

          <Group icon={<GraduationCap className="size-4" />} title="Experience">
            <p className="text-[11px] text-muted-foreground">
              Furkids counts you as an <b>experienced owner</b> if you have <b>2+ years</b> consistently owning, fostering or rescuing dogs.
            </p>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Years owning dogs">
                <Input type="number" min={0} value={profile.yearsExperience} onChange={(e) => update("yearsExperience", Number(e.target.value) || 0)} />
              </Field>
              <Field label="Years owning cats">
                <Input type="number" min={0} value={profile.yearsCats} onChange={(e) => update("yearsCats", Number(e.target.value) || 0)} />
              </Field>
              <Field label="Years fostering">
                <Input type="number" min={0} value={profile.yearsFostering} onChange={(e) => update("yearsFostering", Number(e.target.value) || 0)} />
              </Field>
              <Field label="Years rescuing">
                <Input type="number" min={0} value={profile.yearsRescuing} onChange={(e) => update("yearsRescuing", Number(e.target.value) || 0)} />
              </Field>
            </div>
            <div className="flex items-center justify-between">
              <Label className="text-sm">I've trained dogs before</Label>
              <Switch checked={profile.trainedDogs} onCheckedChange={(v) => update("trainedDogs", v)} />
            </div>
          </Group>

          <Field label="Anything else Furkids should know?">
            <Textarea rows={3} value={profile.notes} onChange={(e) => update("notes", e.target.value)} placeholder="Allergies, travel plans, why you're adopting…" />
          </Field>
        </div>

        <DialogFooter>
          <Button onClick={() => onOpenChange(false)} className="grad-warm text-primary-foreground border-0">Save profile</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1.5">
      <Label className="text-xs font-bold text-secondary/80 uppercase tracking-wide">{label}</Label>
      {children}
    </div>
  );
}

function Group({ icon, title, children }: { icon: React.ReactNode; title: string; children: React.ReactNode }) {
  return (
    <div className="rounded-2xl border border-border bg-muted/30 p-3 space-y-3">
      <div className="flex items-center gap-2 text-sm font-bold text-secondary">
        <span className="size-7 rounded-lg bg-card grid place-items-center">{icon}</span>
        {title}
      </div>
      {children}
    </div>
  );
}