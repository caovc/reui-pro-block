import { useId, useState } from "react";
import { useProfilePhoto } from "./editor-profile-photo";
import {
  cleanIdentity,
  identityIssues,
  initialIdentity,
  type Identity,
  type IdentityKind,
} from "./preferences-personal-model";

export function useIdentity(kind: IdentityKind) {
  const uid = useId();
  const [initial] = useState(() => initialIdentity(kind));
  const [saved, setSaved] = useState(initial);
  const [draft, setDraft] = useState(initial);
  const [editingEmail, setEditingEmail] = useState(kind !== "personal");
  const [attempted, setAttempted] = useState(false);
  const [message, setMessage] = useState("");
  const photo = useProfilePhoto();
  const verified = initial.email === draft.email.trim().toLowerCase();
  const id = (key: keyof Identity) => uid + "-" + key;
  const change = (values: Partial<Identity>) => {
    setDraft((previous) => ({ ...previous, ...values }));
    setMessage("");
  };
  function reset() {
    setDraft(saved);
    setEditingEmail(kind !== "personal");
    setAttempted(false);
    photo.cancel();
    setMessage("Restored your saved profile.");
  }
  function save() {
    const first = Object.keys(identityIssues(kind, draft))[0] as keyof Identity | undefined;
    if (first) {
      setAttempted(true);
      if (first === "email") setEditingEmail(true);
      document.getElementById(id(first))?.focus();
      setMessage("Check the highlighted fields.");
      return;
    }
    const next = cleanIdentity(draft);
    setDraft(next);
    setSaved(next);
    setEditingEmail(kind !== "personal");
    setAttempted(false);
    photo.save();
    setMessage("Profile saved in this preview.");
  }
  return {
    kind,
    id,
    saved,
    draft,
    change,
    reset,
    save,
    photo,
    editingEmail,
    verified,
    editEmail: () => {
      setEditingEmail(true);
      requestAnimationFrame(() => document.getElementById(id("email"))?.focus());
    },
    errors: attempted ? identityIssues(kind, draft) : {},
    message: photo.dirty ? "Photo changes are ready to save." : message,
  };
}

export type IdentityState = ReturnType<typeof useIdentity>;
