import { RotateCcw, Save, Sparkles, Upload, X } from "lucide-react";
import { useId, useState } from "react";
import { Badge } from "@/components/reui/badge";
import { TimePicker } from "@/components/reui/time-picker";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardTitle,
  CardDescription,
  CardContent,
  CardFooter,
  CardHeader,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { TooltipProvider } from "@/components/ui/tooltip";
import type { BlockMeta } from "@/data/types";
import { Choice } from "../data/grid-advanced-shared";
import { LocalAvatarUpload } from "./dialog-variants/workspace/free/avatar-upload";
import { AvailabilityPicker, BirthdayPicker } from "./editor-profile-calendar";
import { ProfileRow, SpecialtyPicker } from "./editor-profile-fields";
import {
  completion,
  initialProfile,
  profileErrors,
  visibilityOptions,
  type Profile,
} from "./editor-profile-model";
import { useProfilePhoto } from "./editor-profile-photo";

const idle = "Changes stay private until saved.";

export default function ProfileSettings({ block }: { block: BlockMeta }) {
  const prefix = useId();
  const [saved, setSaved] = useState(initialProfile);
  const [draft, setDraft] = useState(saved);
  const [attempted, setAttempted] = useState(false);
  const [notice, setNotice] = useState(idle);
  const image = useProfilePhoto();
  const issues = attempted ? profileErrors(draft) : {};
  const percent = completion(draft, !!image.photo);
  const id = (key: keyof Profile) => prefix + "-" + key;
  function change(update: Partial<Profile>) {
    setDraft((previous) => ({ ...previous, ...update }));
    setNotice(idle);
  }
  function cancel() {
    setDraft(saved);
    setAttempted(false);
    image.cancel();
    setNotice("Changes discarded.");
  }
  function save() {
    const errors = profileErrors(draft);
    const first = Object.keys(errors)[0] as keyof Profile | undefined;
    setAttempted(true);
    if (first) {
      document.getElementById(id(first))?.focus();
      setNotice("Check the highlighted fields.");
      return;
    }
    const next = {
      ...draft,
      name: draft.name.trim(),
      phone: draft.phone.trim(),
      company: draft.company.trim(),
    };
    setSaved(next);
    setDraft(next);
    image.save();
    setAttempted(false);
    setNotice("Profile saved in this preview.");
  }
  return (
    <TooltipProvider>
      <section
        className="reui-reference flex min-h-dvh w-full min-w-0 items-center justify-center px-4 py-6 text-sm"
        aria-label={block.name}
      >
        <Card className="w-full max-w-2xl min-w-0 gap-0 rounded-2xl py-0">
          <CardHeader className="flex flex-wrap items-center justify-between gap-2 border-b px-5 py-5 sm:px-6">
            <div className="space-y-1">
              <CardTitle>
                <h1>Profile Settings</h1>
              </CardTitle>
              <CardDescription>Identity and availability.</CardDescription>
            </div>
            <Badge size="sm" variant={percent === 100 ? "success-light" : "warning-light"}>
              <Sparkles />
              {percent}% complete
            </Badge>
          </CardHeader>
          <form
            aria-label="Profile settings"
            noValidate
            onSubmit={(event) => {
              event.preventDefault();
              save();
            }}
          >
            <CardContent className="grid min-w-0 grid-cols-1 gap-5 p-5 sm:p-6">
              <ProfileRow label="Photo">
                <LocalAvatarUpload
                  key={image.version}
                  label="Upload profile photo"
                  className="min-w-0 gap-2 wrap-anywhere [&>div:first-child>div]:size-10 [&>div:nth-child(2)]:flex-wrap"
                  changeLabel={
                    <>
                      <Upload />
                      Change
                    </>
                  }
                  removeLabel={
                    <>
                      <X />
                      Remove
                    </>
                  }
                  {...image.bindings}
                />
              </ProfileRow>
              <ProfileRow id={id("name")} label="Full Name" error={issues.name}>
                <Input
                  id={id("name")}
                  required
                  autoComplete="off"
                  maxLength={100}
                  value={draft.name}
                  onChange={(event) => change({ name: event.target.value })}
                  aria-invalid={!!issues.name}
                  aria-describedby={issues.name ? id("name") + "-error" : undefined}
                />
              </ProfileRow>
              <ProfileRow
                id={id("birth")}
                label="Birth Date"
                error={issues.birth}
                hint="Use your birth date for your private profile record."
              >
                <BirthdayPicker
                  id={id("birth")}
                  date={draft.birth}
                  onPick={(birth) => change({ birth })}
                />
              </ProfileRow>
              <ProfileRow
                id={id("date")}
                label="Availability Date"
                error={issues.date}
                hint="Choose a date, then select an open half-hour slot."
              >
                <AvailabilityPicker
                  id={id("date")}
                  date={draft.date}
                  time={draft.time}
                  onPick={(date, time) => change({ date, time })}
                />
              </ProfileRow>
              <ProfileRow id={id("company")} label="Company">
                <Input
                  id={id("company")}
                  maxLength={100}
                  value={draft.company}
                  onChange={(event) => change({ company: event.target.value })}
                />
              </ProfileRow>
              <ProfileRow id={id("specialties")} label="Specialties">
                <SpecialtyPicker
                  key={image.version}
                  id={id("specialties")}
                  value={draft.specialties}
                  onChange={(specialties) => change({ specialties })}
                />
              </ProfileRow>
              <ProfileRow
                id={id("dismissal")}
                label="Dismissal Time"
                hint="Set your usual end of day in local time."
              >
                <TimePicker
                  id={id("dismissal")}
                  aria-label="Dismissal Time"
                  hourCycle={12}
                  value={draft.dismissal}
                  onValueChange={(dismissal) => change({ dismissal })}
                  className="w-full"
                />
              </ProfileRow>
              <ProfileRow id={id("phone")} label="Phone Number" error={issues.phone}>
                <Input
                  id={id("phone")}
                  type="tel"
                  autoComplete="off"
                  maxLength={32}
                  placeholder="+1 (555) 000-0000"
                  value={draft.phone}
                  onChange={(event) => change({ phone: event.target.value })}
                  aria-invalid={!!issues.phone}
                  aria-describedby={issues.phone ? id("phone") + "-error" : undefined}
                />
              </ProfileRow>
              <ProfileRow label="Visibility">
                <Choice
                  label="Visibility"
                  options={visibilityOptions}
                  value={draft.visibility}
                  className="w-full"
                  onChange={(visibility) => change({ visibility })}
                />
              </ProfileRow>
              <ProfileRow label="Availability">
                <div className="flex items-center gap-2">
                  <Switch
                    id={id("hire")}
                    checked={draft.hire}
                    onCheckedChange={(hire) => change({ hire })}
                  />
                  <Label htmlFor={id("hire")} className="font-normal">
                    Available to hire
                  </Label>
                </div>
              </ProfileRow>
            </CardContent>
            <CardFooter className="flex flex-col gap-3 border-t bg-muted/40 px-5 py-4 text-center sm:flex-row sm:justify-between sm:px-6 sm:text-start">
              <p role="status" className="text-muted-foreground">
                {image.dirty && !attempted ? idle : notice}
              </p>
              <div className="grid grid-cols-1 gap-2 sm:flex">
                <Button type="button" variant="outline" onClick={cancel}>
                  <RotateCcw />
                  Cancel
                </Button>
                <Button type="submit">
                  <Save />
                  Save changes
                </Button>
              </div>
            </CardFooter>
          </form>
        </Card>
      </section>
    </TooltipProvider>
  );
}
