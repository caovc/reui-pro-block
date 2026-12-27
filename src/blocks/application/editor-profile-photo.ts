import { useEffect, useRef, useState } from "react";
import type { FileWithPreview } from "@/hooks/use-file-upload";

// c-file-upload-2 owns the live file preview. It revokes its URL on replacement.
// Keep an independent snapshot so a canceled replacement can restore the saved photo.
export function useProfilePhoto(initial?: string) {
  const [saved, setSaved] = useState(initial);
  const [photo, setPhoto] = useState(initial);
  const [version, setVersion] = useState(0);
  const urls = useRef(new Set<string>());
  const preview = useRef<string | undefined>(undefined);
  useEffect(() => {
    const pending = urls.current;
    return () => {
      for (const value of pending) URL.revokeObjectURL(value);
      pending.clear();
    };
  }, []);
  function release(url?: string) {
    if (url && urls.current.delete(url)) URL.revokeObjectURL(url);
  }
  function change(url?: string) {
    if (photo !== saved) release(photo);
    setPhoto(url);
  }
  function close(next?: string) {
    release(preview.current);
    preview.current = undefined;
    if (saved !== next) release(saved);
    if (photo !== next) release(photo);
    setPhoto(next);
    setSaved(next);
    setVersion((value) => value + 1);
  }
  function onFileChange(file: FileWithPreview | null) {
    release(preview.current);
    preview.current = file?.preview;
    if (!file || !(file.file instanceof File)) return;
    const url = URL.createObjectURL(file.file);
    if (file.preview) urls.current.add(file.preview);
    urls.current.add(url);
    change(url);
  }
  return {
    photo,
    version,
    dirty: saved !== photo,
    save: () => close(photo),
    cancel: () => close(saved),
    bindings: { defaultAvatar: photo, onDefaultRemove: () => change(), onFileChange },
  };
}
