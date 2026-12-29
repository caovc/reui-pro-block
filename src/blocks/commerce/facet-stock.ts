import type { Catalog, Color, Product } from "./facet-model";

// Bricklane's local assortment. Each row is one sellable color, not a
// multiplication of the number of pieces by the number of available sizes.
type Style = {
  name: string;
  category: string;
  department: string;
  brand: string;
  material: string;
  price: number;
  previous?: number;
  rating: number;
  runs: [Color, string, boolean?][];
};
const styles: Style[] = [
  {
    name: "Studio Coat",
    category: "Outerwear",
    department: "Women",
    brand: "Northline",
    material: "Cotton",
    price: 145,
    previous: 175,
    rating: 4.8,
    runs: [
      ["Black", "XS S M L XL"],
      ["Olive", "S M L XXL"],
      ["Beige", "XS M L"],
    ],
  },
  {
    name: "Field Jacket",
    category: "Outerwear",
    department: "Women",
    brand: "Northline",
    material: "Cotton",
    price: 118,
    rating: 4.4,
    runs: [
      ["Black", "S L XXL"],
      ["Navy", "XS S M L XL XXL"],
      ["Ivory", "XS M L"],
    ],
  },
  {
    name: "Storm Shell",
    category: "Outerwear",
    department: "Kids",
    brand: "Field Supply",
    material: "Recycled fibers",
    price: 82,
    rating: 4.5,
    runs: [
      ["Black", "XS S M"],
      ["Rust", "XS S M L"],
    ],
  },
  {
    name: "Harbor Peacoat",
    category: "Outerwear",
    department: "Men",
    brand: "Maven & Co.",
    material: "Wool",
    price: 220,
    rating: 4.9,
    runs: [
      ["Navy", "S M L XL XXL"],
      ["Black", "M L XL", false],
    ],
  },
  {
    name: "Everyday Knit",
    category: "Knitwear",
    department: "Women",
    brand: "Northline",
    material: "Cotton",
    price: 108,
    rating: 4.7,
    runs: [
      ["Black", "S M L XL"],
      ["Ivory", "XS M XL"],
      ["Rust", "S M L"],
    ],
  },
  {
    name: "Sunday Cardigan",
    category: "Knitwear",
    department: "Women",
    brand: "Aster Goods",
    material: "Cashmere",
    price: 180,
    previous: 215,
    rating: 4.6,
    runs: [
      ["Black", "XS M XL"],
      ["Beige", "M L XL", false],
    ],
  },
  {
    name: "Fisherman Rib",
    category: "Knitwear",
    department: "Men",
    brand: "Field Supply",
    material: "Wool",
    price: 132,
    rating: 3.8,
    runs: [
      ["Navy", "M L XL XXL"],
      ["Olive", "S M L XL"],
    ],
  },
  {
    name: "Boxy Crew Tee",
    category: "Tops",
    department: "Women",
    brand: "Aster Goods",
    material: "Cotton",
    price: 40,
    previous: 48,
    rating: 4.3,
    runs: [
      ["Black", "XS S M L XL"],
      ["Ivory", "S M L XL"],
      ["Rust", "M L XL XXL"],
    ],
  },
  {
    name: "Linen Field Shirt",
    category: "Tops",
    department: "Men",
    brand: "Maven & Co.",
    material: "Linen",
    price: 80,
    rating: 4.1,
    runs: [
      ["Olive", "XS S L XL XXL"],
      ["Beige", "M L XL"],
      ["Navy", "S M L XXL"],
    ],
  },
  {
    name: "Play Tee",
    category: "Tops",
    department: "Kids",
    brand: "Northline",
    material: "Cotton",
    price: 20,
    rating: 3.2,
    runs: [
      ["Black", "XS S M"],
      ["Ivory", "S M L"],
      ["Rust", "M L", false],
    ],
  },
  {
    name: "Straight-Leg Trouser",
    category: "Bottoms",
    department: "Women",
    brand: "Field Supply",
    material: "Cotton",
    price: 96,
    rating: 4.2,
    runs: [
      ["Black", "XS M L XL"],
      ["Beige", "S M L XL"],
    ],
  },
  {
    name: "Weekend Shorts",
    category: "Bottoms",
    department: "Men",
    brand: "Aster Goods",
    material: "Linen",
    price: 64,
    previous: 85,
    rating: 3.4,
    runs: [
      ["Navy", "S M L"],
      ["Olive", "S M L XXL"],
    ],
  },
  {
    name: "Park Joggers",
    category: "Bottoms",
    department: "Kids",
    brand: "Field Supply",
    material: "Recycled fibers",
    price: 32,
    rating: 2.9,
    runs: [
      ["Navy", "XS S M"],
      ["Olive", "S M L", false],
    ],
  },
  {
    name: "Poplin Midi Dress",
    category: "Dresses",
    department: "Women",
    brand: "Maven & Co.",
    material: "Cotton",
    price: 124,
    rating: 4.6,
    runs: [
      ["Ivory", "XS S M L"],
      ["Black", "S M L XL XXL"],
    ],
  },
  {
    name: "Seaside Dress",
    category: "Dresses",
    department: "Kids",
    brand: "Aster Goods",
    material: "Linen",
    price: 54,
    previous: 72,
    rating: 3.9,
    runs: [
      ["Beige", "XS M L"],
      ["Rust", "XS M L"],
    ],
  },
  {
    name: "Everyday Derby",
    category: "Footwear",
    department: "Women",
    brand: "Field Supply",
    material: "Leather",
    price: 148,
    rating: 4.6,
    runs: [
      ["Black", "36 37 38 39 40"],
      ["Rust", "36 38 39"],
    ],
  },
  {
    name: "Canvas Walker",
    category: "Footwear",
    department: "Men",
    brand: "Northline",
    material: "Cotton",
    price: 88,
    rating: 4.1,
    runs: [
      ["Olive", "40 41 42 43 44"],
      ["Ivory", "39 40 41 42"],
    ],
  },
  {
    name: "Market Tote",
    category: "Bags",
    department: "Women",
    brand: "Maven & Co.",
    material: "Cotton",
    price: 58,
    rating: 4.8,
    runs: [
      ["Beige", "One"],
      ["Black", "One"],
    ],
  },
  {
    name: "Travel Tote",
    category: "Bags",
    department: "Men",
    brand: "Field Supply",
    material: "Recycled fibers",
    price: 98,
    previous: 140,
    rating: 4.3,
    runs: [
      ["Black", "One"],
      ["Olive", "One", false],
    ],
  },
];

export function localAssortment(catalog: Catalog): Product[] {
  return styles
    .filter((style) => style.category !== (catalog === "core" ? "Dresses" : "Bags"))
    .flatMap(({ runs, ...style }) =>
      runs.map(([color, run, available = true]) => ({
        ...style,
        category: catalog === "core" && style.category === "Footwear" ? "Shoes" : style.category,
        color,
        available,
        sizes: run.split(" "),
      })),
    );
}
