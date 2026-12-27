import { Card, CardContent, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { TooltipProvider } from "@/components/ui/tooltip";
import type { BlockProps } from "@/data/types";
import { IdentityField, ProfileNotice, ProfileUpload } from "./preferences-personal-fields";
import { useIdentity } from "./preferences-personal-state";

export function PersonalProfile({ block, title }: Partial<BlockProps> & { title?: string } = {}) {
  const profile = useIdentity("personal");
  const review = () => document.getElementById(profile.id("name"))?.focus();
  return (
    <TooltipProvider>
      <section
        aria-label={block?.name ?? "Personal Profile"}
        className="reui-reference mx-auto w-full max-w-[62rem] min-w-0 space-y-6 p-4 text-sm sm:p-8 lg:p-12"
      >
        <header className="space-y-1 px-1">
          <h1 className="text-2xl font-semibold tracking-tight">
            {title ?? (block ? "Profile" : "Personal Profile")}
          </h1>
          <p className="leading-relaxed text-muted-foreground">
            Manage the identity and regional details shared across your workspace memberships.
          </p>
        </header>
        <ProfileNotice
          title="Profile updates are shared"
          description="Changes sync to mentions, approvals, and people directories in every workspace you join."
          review={review}
          onDismiss={review}
        >
          Review Details
        </ProfileNotice>
        <form
          aria-label="Personal details"
          noValidate
          onSubmit={(event) => {
            event.preventDefault();
            profile.save();
          }}
        >
          <Card className="min-w-0 gap-0 rounded-2xl py-0">
            <CardContent className="min-w-0 space-y-6 px-6 pt-7 pb-11 sm:px-8">
              <section className="relative min-w-0 pt-[4.75rem] sm:min-h-16 sm:ps-[4.75rem] sm:pt-0">
                <h2 className="text-base font-semibold tracking-tight">Profile Picture</h2>
                <p className="text-muted-foreground">
                  We only support PNGs, JPEGs and GIFs under 10MB.
                </p>
                <ProfileUpload profile={profile} />
              </section>
              <Separator />
              <section className="space-y-6">
                <header className="space-y-1">
                  <h2 className="text-base font-semibold tracking-tight">Basic Details</h2>
                  <p className="text-muted-foreground">
                    Keep your contact and identity fields current.
                  </p>
                </header>
                <div className="grid min-w-0 grid-cols-1 gap-6 md:grid-cols-2">
                  <IdentityField profile={profile} field="name" label="First Name" />
                  <IdentityField
                    profile={profile}
                    field="lastName"
                    label="Last Name"
                    placeholder="Optional"
                  />
                  <IdentityField
                    profile={profile}
                    field="email"
                    label="Primary Email Address"
                    hint="Changing this address clears the verified badge."
                    description="Used for sign-in, recovery, and workspace notices."
                  />
                  <IdentityField
                    profile={profile}
                    field="preferredName"
                    label="Preferred Name"
                    hint="The name teammates see in mentions and approvals."
                  />
                  <IdentityField
                    profile={profile}
                    field="username"
                    label="Username"
                    hint="Use your username in profile links and mentions."
                  />
                  <IdentityField
                    profile={profile}
                    field="role"
                    label="Role"
                    options={["Product Operations", "Growth Lead", "Customer Operations"]}
                  />
                  <IdentityField
                    profile={profile}
                    field="phone"
                    label="Phone Number"
                    description="Used only for urgent verification and recovery."
                  />
                  <IdentityField profile={profile} field="website" label="Website" />
                </div>
              </section>
              <Separator />
              <section className="space-y-6">
                <header className="space-y-1">
                  <h2 className="text-base font-semibold tracking-tight">Regional Preferences</h2>
                  <p className="text-muted-foreground">
                    Choose how time and scheduling fields appear.
                  </p>
                </header>
                <div className="grid min-w-0 grid-cols-1 gap-6 md:grid-cols-2">
                  <IdentityField
                    profile={profile}
                    field="timezone"
                    label="Preferred Timezone"
                    hint="Times and dates are displayed in this time zone."
                  />
                  <IdentityField
                    profile={profile}
                    field="week"
                    label="Start Week On"
                    hint="The first day shown in your calendar."
                    options={["Monday", "Sunday", "Saturday"]}
                  />
                  <IdentityField
                    profile={profile}
                    field="language"
                    label="Language"
                    options={["English", "French", "Spanish", "German", "Japanese"]}
                  />
                  <IdentityField
                    profile={profile}
                    field="format"
                    label="Time Format"
                    options={["24-hour", "12-hour"]}
                  />
                </div>
              </section>
            </CardContent>
            <CardFooter className="flex-wrap justify-between gap-3 px-6 py-4 sm:px-8">
              <p role="status" className="text-muted-foreground">
                {profile.message ||
                  "Save once to update your shared profile across every workspace."}
              </p>
              <div className="flex flex-wrap gap-2">
                <Button variant="outline" type="button" onClick={profile.reset}>
                  Reset
                </Button>
                <Button type="submit">Save Changes</Button>
              </div>
            </CardFooter>
          </Card>
        </form>
      </section>
    </TooltipProvider>
  );
}

export default PersonalProfile;
