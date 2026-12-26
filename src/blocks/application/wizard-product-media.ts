// ReUI's upload hook owns File input, drag-and-drop and validation. Local
// metadata also supports restoring an in-memory draft after editing closes.
import { useEffect, useRef } from "react";
import { useFileUpload, type FileMetadata, type FileWithPreview } from "@/hooks/use-file-upload";
import { svgImage } from "@/lib/demo-artwork";
import { sampleProduct } from "./wizard-product-model";
export const starterPhotos: FileMetadata[] = sampleProduct.options[0].values.map(
  ({ id, color }, index) => {
    const artwork = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 240">
 <defs><linearGradient id="bg" x1="0" x2=".75" y2="1"><stop stop-color="#f5f3ee"/><stop offset="1" stop-color="#d7d8d4"/></linearGradient>
 <linearGradient id="suede" x2=".4" y2="1"><stop stop-color="${color}"/><stop offset="1" stop-color="#211816" stop-opacity=".33"/></linearGradient>
 <pattern id="knit" width="4" height="4" patternUnits="userSpaceOnUse"><path d="M0 1l2 2 2-2" stroke="#fff" stroke-opacity=".15" fill="none"/></pattern></defs>
 <rect width="240" height="240" fill="url(#bg)"/>
 <g transform="rotate(${[-17, 0, 12][index]} 120 125)">
 <ellipse cx="121" cy="164" rx="91" ry="9" fill="#282625" opacity=".13"/>
 <path d="M26 139l188-4v13q-7 18-75 14H31q-8-7-5-23" fill="#353331"/>
 <path d="M28 130q72 11 184-5l5 19q-22 17-86 13l-49-2-56 2q-6-17 2-27" fill="#faf6ed" stroke="#d1cdc4"/>
 <defs><path id="upper" d="M28 137l7-44q2-11 13-7 28 18 47-18l22 4q24 34 72 40 25 2 25 20-19 13-81 10z"/></defs>
 <use href="#upper" fill="${color}"/>
 <use href="#upper" fill="url(#suede)" opacity=".38"/>
 <use href="#upper" fill="url(#knit)" style="mix-blend-mode:soft-light"/>
 <path d="M32 130l8-39 26 24 6 22H49M93 131l31-27 15 6-27 23z" fill="#332d29" opacity=".34"/>
 <path d="M31 138q135 16 178-4M92 76l17 15m-9-17 17 14m-8-12 15 13m-6-7 14 13" fill="none" stroke="#fff7e7" stroke-width="3.5" stroke-linecap="round"/>
 <path d="M38 144l40 3m61 4q42 0 66-9" stroke="#bcb5ac" fill="none" stroke-width="2"/>
 </g></svg>`;
    return {
      id,
      name: "drift-" + id + ".svg",
      type: "image/svg+xml",
      size: artwork.length,
      url: svgImage(artwork),
    };
  },
);

export function useProductGallery(initialFiles: FileMetadata[], maxFiles = 10) {
  const upload = useFileUpload({
    multiple: true,
    maxFiles,
    maxSize: 5 * 1024 * 1024,
    accept: "image/jpeg,image/png,image/webp",
    initialFiles,
  });
  const [{ files }] = upload;
  const latest = useRef(files);
  useEffect(() => {
    latest.current = files;
  }, [files]);
  useEffect(
    () => () => {
      for (const image of latest.current)
        if (image.preview?.startsWith("blob:")) URL.revokeObjectURL(image.preview);
    },
    [],
  );
  return upload;
}

// A saved draft must remain usable after the upload hook revokes a removed photo.
export async function snapshotPhotos(files: FileWithPreview[]) {
  return Promise.all(
    files.map(({ file, id }) => {
      if (!(file instanceof File)) return file;
      return new Promise<FileMetadata>((resolve, reject) => {
        const reader = new FileReader();
        reader.onerror = () => reject(reader.error);
        reader.onload = () =>
          resolve({
            id,
            name: file.name,
            type: file.type,
            size: file.size,
            url: String(reader.result),
          });
        reader.readAsDataURL(file);
      });
    }),
  );
}
