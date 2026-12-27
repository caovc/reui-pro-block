// Original Bricklane covers and bundled free photographs. See the adjacent
// asset directories for the image credits and license information.
import studio from "../application/assets/auth-editorial/office-backdrop.jpg";
import team from "../application/assets/auth-editorial/team-workspace.jpg";
import office from "./assets/workspace.jpg";
import building from "./assets/architecture.jpg";
import coast from "./assets/coast.jpg";
import books from "./assets/detail-grid/books.jpg";
import reading from "./assets/detail-grid/reading.jpg";
import library from "./assets/detail-grid/library.jpg";
import blue from "./assets/journal/blue.jpg";
import prism from "./assets/journal/prism.jpg";
import tide from "./assets/journal/tide.jpg";
import type { Story } from "./journal-data";

export const art: Record<Story["cover"], { src: string; alt: string }> = {
  blue: { src: blue, alt: "An arc of cyan light against a deep blue wave" },
  prism: { src: prism, alt: "Ribbons of coral, purple and spectral light" },
  tide: { src: tide, alt: "An amber wave folding over turquoise" },
  studio: { src: studio, alt: "Shared desks in a bright design studio" },
  team: { src: team, alt: "A team working together around a table" },
  desk: { src: office, alt: "A light-filled workspace" },
  coast: { src: coast, alt: "Waves on a dark sea" },
  building: { src: building, alt: "Glass towers seen from below" },
  books: { src: books, alt: "A stack of well-used books" },
  library: { src: library, alt: "Tall shelves filled with books" },
  reading: { src: reading, alt: "A reader holding an open book" },
};
