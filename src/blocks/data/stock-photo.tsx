import { IconTile } from "@/components/reui/icon-tile";

// Both original contact sheets have four columns and three rows of square cells.
export function StockPhoto({
  src,
  photo,
  small = false,
}: {
  src: string;
  photo: number;
  small?: boolean;
}) {
  return (
    <IconTile
      aria-hidden="true"
      variant="soft"
      className={
        "relative shrink-0 overflow-hidden rounded-md bg-muted " + (small ? "size-7" : "size-10")
      }
    >
      <img
        src={src}
        alt=""
        width={1448}
        height={1086}
        className="absolute h-[300%] w-[400%] max-w-none"
        style={{ top: -Math.floor(photo / 4) * 100 + "%", left: -(photo % 4) * 100 + "%" }}
      />
    </IconTile>
  );
}
