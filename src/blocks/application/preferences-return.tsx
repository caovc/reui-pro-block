// Keep the subpage mounted so returning preserves the local draft and focus.
import { useState, type ReactNode } from "react";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PersonalProfile } from "./preferences-personal";

function focusReturnButton(button: HTMLButtonElement | null) {
  button?.focus();
}

export function ProfileReturn({
  label,
  children,
}: {
  label: string;
  children: (openProfile: () => void) => ReactNode;
}) {
  const [profile, setProfile] = useState<{ trigger: HTMLElement | null } | null>(null);
  function openProfile() {
    setProfile({
      trigger: document.activeElement instanceof HTMLElement ? document.activeElement : null,
    });
  }
  return (
    <>
      <div hidden={!!profile}>{children(openProfile)}</div>
      {profile && (
        <>
          <div className="reui-reference mx-auto max-w-5xl px-6 pt-6 md:px-9">
            <Button
              ref={focusReturnButton}
              type="button"
              variant="outline"
              onClick={() => {
                setProfile(null);
                requestAnimationFrame(() => profile.trigger?.focus());
              }}
            >
              <ArrowLeft />
              {label}
            </Button>
          </div>
          <PersonalProfile />
        </>
      )}
    </>
  );
}
