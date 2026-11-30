import { useId } from "react";
import { ReuiDotPattern } from "@/blocks/data/reui-free-chart-primitives";
/** Domain percentage grid composed from the actual free ReUI c-chart-4 pattern. */
export function GolfDotMatrix({
  values,
  names,
  label,
}: {
  values: number[];
  names: string[];
  label: string;
}) {
  const id = useId().replaceAll(":", "");
  return (
    <div className="golf-dot-matrix" role="group" aria-label={label}>
      {values.map((value, index) => (
        <figure key={index} tabIndex={0} aria-label={`${names[index]}: ${value}% on time`}>
          <strong>{value}%</strong>
          <svg viewBox="0 0 35 150" aria-hidden>
            <defs>
              <ReuiDotPattern
                id={`${id}-${index}-dim`}
                color="#b3c7a2"
                size={7}
                radius={1.5}
                backgroundOpacity={0}
                dotOpacity={0.12}
              />
              <ReuiDotPattern
                id={`${id}-${index}-lit`}
                color="#b9df62"
                size={7}
                radius={1.5}
                backgroundOpacity={0}
                dotOpacity={0.9}
              />
            </defs>
            <rect width="35" height="150" fill={`url(#${id}-${index}-dim)`} />
            <rect
              y={150 - value * 1.5}
              width="35"
              height={value * 1.5}
              fill={`url(#${id}-${index}-lit)`}
            />
          </svg>
          <figcaption>{names[index]}</figcaption>
        </figure>
      ))}
    </div>
  );
}
export function GolfHistoryMatrix({
  days,
  onSelect,
}: {
  days: {
    label: string;
    total: number;
    onTime: number;
    late: number;
    cancelled: number;
    average: number;
  }[];
  onSelect: (index: number) => void;
}) {
  const id = useId().replaceAll(":", "");
  const maximum = Math.max(1, ...days.map((day) => day.total));
  return (
    <div className="golf-history-matrix" role="group" aria-label="Requests by day">
      {days.map((day, index) => {
        const height = (day.total / maximum) * 210;
        const ratio = day.total ? height / day.total : 0;
        const failed = day.cancelled * ratio;
        const late = day.late * ratio;
        const onTime = day.onTime * ratio;
        const complete = day.onTime + day.late + day.cancelled;
        const percent = complete ? (day.onTime / complete) * 100 : 0;
        return (
          <button
            key={day.label}
            aria-label={`${day.label}, ${day.total} requests, ${percent.toFixed(1)}% on time`}
            onClick={() => onSelect(index)}
          >
            <strong>{day.total}</strong>
            <svg viewBox="0 0 56 210" aria-hidden>
              <defs>
                {[
                  ["dim", "#b3c7a2", 0.08],
                  ["good", "#bfe36b", 0.95],
                  ["late", "#e9c35c", 0.95],
                  ["bad", "#ef9d9a", 0.95],
                ].map(([name, color, opacity]) => (
                  <ReuiDotPattern
                    key={name}
                    id={`${id}-${index}-${name}`}
                    color={String(color)}
                    size={7}
                    radius={2.1}
                    backgroundOpacity={0}
                    dotOpacity={Number(opacity)}
                  />
                ))}
              </defs>
              <rect width="56" height="210" fill={`url(#${id}-${index}-dim)`} />
              <rect y={210 - failed} width="56" height={failed} fill={`url(#${id}-${index}-bad)`} />
              <rect
                y={210 - failed - late}
                width="56"
                height={late}
                fill={`url(#${id}-${index}-late)`}
              />
              <rect
                y={210 - failed - late - onTime}
                width="56"
                height={onTime}
                fill={`url(#${id}-${index}-good)`}
              />
            </svg>
            <span>{day.label}</span>
            <small>{percent.toFixed(1)}%</small>
            <small>{day.average.toFixed(1)} min</small>
          </button>
        );
      })}
    </div>
  );
}
