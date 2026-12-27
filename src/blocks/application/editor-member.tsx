// ReUI c-tabs-7 line tabs, MIT (c) Keenthemes.
// https://reui.io/r/radix-nova/c-tabs-7.json
import { Building2, ShieldCheck, UserRoundCog } from "lucide-react";
import { useId, useState } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { TooltipProvider } from "@/components/ui/tooltip";
import type { BlockMeta } from "@/data/types";
import { demoAvatar } from "@/lib/demo-artwork";
import { useProfilePhoto } from "./editor-profile-photo";
import { MemberActivity } from "./editor-member-activity";
import { MemberAudit } from "./editor-member-audit";
import {
  OrganizationFields,
  ProfileFields,
  SecurityFields,
  type MemberFormProps,
} from "./editor-member-fields";
import { MemberHeader } from "./editor-member-header";
import {
  activityYears,
  initialMember,
  memberIssues,
  memberSections,
  normalizeMember,
  type Member,
  type MemberSection,
} from "./editor-member-model";
import { MemberRecords } from "./editor-member-records";

const icons = { Profile: UserRoundCog, Organizations: Building2, Security: ShieldCheck };
const defaultAvatar = demoAvatar("Iris Kwon");

export default function MemberAdmin({ block }: { block: BlockMeta }) {
  const uid = useId();
  const [saved, setSaved] = useState(initialMember);
  const [draft, setDraft] = useState(saved);
  const [section, setSection] = useState<MemberSection>("Profile");
  const [year, setYear] = useState(activityYears[0]);
  const [attempted, setAttempted] = useState(false);
  const [notice, setNotice] = useState("");
  const [synced, setSynced] = useState(false);
  const [updated, setUpdated] = useState(false);
  const [suspended, setSuspended] = useState(false);
  const image = useProfilePhoto(defaultAvatar);
  const dirty = image.dirty || draft !== saved;
  const id = (key: keyof Member) => uid + "-" + key;
  function change(patch: Partial<Member>) {
    setDraft((previous) => ({ ...previous, ...patch }));
    setNotice("");
  }
  function discard() {
    setDraft(saved);
    setAttempted(false);
    image.cancel();
    setNotice("Changes discarded.");
  }
  function save() {
    const errors = memberIssues(draft);
    const first = Object.keys(errors)[0] as keyof typeof errors | undefined;
    if (first) {
      setAttempted(true);
      setSection(
        first === "organization" ? "Organizations" : first === "recovery" ? "Security" : "Profile",
      );
      setNotice("Check the highlighted fields.");
      requestAnimationFrame(() => document.getElementById(id(first))?.focus());
      return;
    }
    const next = normalizeMember(draft);
    setDraft(next);
    setSaved(next);
    image.save();
    setAttempted(false);
    setUpdated(true);
    setNotice("Profile saved in this preview.");
  }
  const fields: MemberFormProps = {
    draft,
    change,
    id,
    errors: attempted ? memberIssues(draft) : {},
  };
  return (
    <TooltipProvider>
      <section
        aria-label={block.name}
        className="reui-reference mx-auto flex min-h-dvh w-full max-w-[75rem] min-w-0 flex-col gap-6 px-4 py-6 text-sm sm:px-6"
      >
        <MemberHeader
          member={saved}
          draft={draft}
          photo={image.photo}
          suspended={suspended}
          dirty={dirty}
          notice={notice}
          save={save}
          discard={discard}
          refresh={() => {
            setSynced(true);
            setNotice("Local identity data refreshed.");
          }}
          toggleAccess={() => {
            setSuspended(!suspended);
            setNotice(suspended ? "Access restored." : "Access suspended.");
          }}
        />
        <Tabs
          value={section}
          onValueChange={(value) => setSection(value as MemberSection)}
          className="min-w-0 gap-6"
        >
          <TabsList
            variant="line"
            aria-label="Member settings"
            className="max-w-full gap-2 min-[380px]:gap-4"
          >
            {memberSections.map((name) => {
              const Icon = icons[name];
              return (
                <TabsTrigger key={name} value={name} className="flex-none gap-2 px-1">
                  <Icon className="max-[380px]:hidden" />
                  {name}
                </TabsTrigger>
              );
            })}
          </TabsList>
          <div className="grid min-w-0 grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_18rem]">
            <form
              aria-label="Member settings"
              className="min-w-0"
              noValidate
              onSubmit={(event) => {
                event.preventDefault();
                if (event.target === event.currentTarget) save();
              }}
            >
              <TabsContent value="Profile" className="min-w-0 space-y-7">
                <MemberActivity year={year} changeYear={setYear} synced={synced} />
                <ProfileFields fields={fields} image={image} />
                <MemberRecords kind="emails" fields={fields} />
                <MemberRecords kind="accounts" fields={fields} />
              </TabsContent>
              <TabsContent value="Organizations" className="min-w-0 space-y-7">
                <OrganizationFields fields={fields} />
                <MemberRecords kind="workspaces" fields={fields} />
              </TabsContent>
              <TabsContent value="Security" className="min-w-0 space-y-7">
                <SecurityFields fields={fields} />
              </TabsContent>
            </form>
            <MemberAudit
              member={draft}
              hasPhoto={!!image.photo}
              synced={synced}
              updated={updated}
              suspended={suspended}
            />
          </div>
        </Tabs>
      </section>
    </TooltipProvider>
  );
}
