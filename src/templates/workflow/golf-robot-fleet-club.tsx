import type { GolfBook } from "./golf-robot-fleet-model";
import { GolfTeeSheet } from "./golf-robot-fleet-club-tee-sheet";
import { GolfMembers } from "./golf-robot-fleet-club-members";
import { GolfClubShop } from "./golf-robot-fleet-club-shop";
import "./golf-robot-fleet-club.css";
import "./golf-robot-fleet-club-members.css";

export interface GolfClubPageProps {
  path: string;
  book: GolfBook;
  onChange: (next: GolfBook, notice: string) => void;
  href: (path: string) => string;
}

export function GolfClubPage(props: GolfClubPageProps) {
  if (props.path === "/tee-sheet") return <GolfTeeSheet {...props} />;
  if (props.path === "/members" || props.path.startsWith("/members/"))
    return <GolfMembers {...props} />;
  if (props.path === "/shop") return <GolfClubShop {...props} />;
  return null;
}
