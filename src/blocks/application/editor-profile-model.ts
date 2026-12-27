// Slot times and gaps from MIT ReUI c-calendar-14 (c) Keenthemes.
// https://reui.io/r/radix-nova/c-calendar-14.json
const blocked = new Set(["09:00", "09:30", "12:00", "14:30", "15:00"]);
export const slots = Array.from({ length: 18 }, (_, i) => {
  const time = String(9 + Math.floor(i / 2)).padStart(2, "0") + (i % 2 ? ":30" : ":00");
  return { time, available: !blocked.has(time) };
});

export const specialties = [
  "Product strategy",
  "Team workshops",
  "Prototyping",
  "User research",
  "Design systems",
  "Brand identity",
  "Product analytics",
  "Accessibility",
];
export const visibilityOptions = ["Team only", "Public", "Private"];
export function initialProfile() {
  return {
    name: "Noa Brooks",
    birth: new Date(1991, 8, 18),
    date: new Date(2026, 3, 24),
    time: "10:30",
    company: "Harborline Systems",
    specialties: specialties.slice(0, 2),
    dismissal: "17:30" as string | null,
    phone: "+1 (312) 555-0128",
    visibility: "Team only",
    hire: true,
  };
}
export type Profile = ReturnType<typeof initialProfile>;

export function profileErrors(profile: Profile) {
  const phone = profile.phone.trim();
  const name = profile.name.trim();
  const issues: Partial<Record<keyof Profile, string>> = {};
  if (!name) issues.name = "Enter a full name.";
  if (!Number.isFinite(profile.birth.valueOf()) || profile.birth > new Date())
    issues.birth = "Choose a birth date no later than today.";
  if (
    !Number.isFinite(profile.date.valueOf()) ||
    profile.date <= profile.birth ||
    !slots.some((slot) => slot.time === profile.time && slot.available)
  )
    issues.date = "Select an available appointment after the birth date.";
  if (phone && (!/^\+?[\d().\s-]+$/.test(phone) || !/^\d{7,15}$/.test(phone.replace(/\D/g, ""))))
    issues.phone = "Use a phone number with 7 to 15 digits.";
  return issues;
}

export function completion(profile: Profile, hasPhoto: boolean) {
  const invalid = profileErrors(profile);
  const done = [
    !invalid.name,
    !invalid.birth,
    !invalid.date,
    profile.company.trim(),
    profile.specialties.length,
    profile.dismissal,
    profile.phone.trim() && !invalid.phone,
  ];
  return done.filter(Boolean).length * 12 + (hasPhoto ? 16 : 0);
}
