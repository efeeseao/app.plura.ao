import { countLabel, formatDay } from "@/features/metrics/rules";

/** Visits per day as bars, with the same numbers in a table for who prefers one. */
export function VisitsChart({ daily }: { daily: { day: string; visits: number }[] }) {
  const max = Math.max(1, ...daily.map((item) => item.visits));
  const first = daily[0];
  const middle = daily[Math.floor(daily.length / 2)];
  const last = daily.at(-1);
  return (
    <figure>
      <div className="flex gap-2">
        <div
          aria-hidden="true"
          className="flex h-40 flex-col justify-between text-right text-xs text-muted-foreground tabular-nums"
        >
          <span>{max.toLocaleString("pt-PT")}</span>
          <span>0</span>
        </div>
        <ol
          aria-hidden="true"
          className="flex h-40 min-w-0 flex-1 items-stretch gap-0.5 border-b border-foreground/20"
        >
          {daily.map((item) => (
            <li key={item.day} className="group relative flex min-w-0 flex-1 items-end">
              <span
                className="w-full rounded-t-sm bg-primary group-hover:bg-primary/70"
                style={{
                  height: item.visits === 0 ? "0" : `max(2px, ${(item.visits / max) * 100}%)`,
                }}
              />
              <span className="pointer-events-none absolute bottom-full left-1/2 z-10 mb-1 hidden -translate-x-1/2 rounded-md border bg-popover px-2 py-1 text-xs whitespace-nowrap shadow-sm group-hover:block">
                <span className="font-semibold">
                  {countLabel(item.visits, "visita", "visitas")}
                </span>{" "}
                · {formatDay(item.day)}
              </span>
            </li>
          ))}
        </ol>
      </div>
      <div
        aria-hidden="true"
        className="mt-1 ml-8 flex justify-between text-xs text-muted-foreground"
      >
        <span>{first && formatDay(first.day)}</span>
        <span>{middle && formatDay(middle.day)}</span>
        <span>{last && formatDay(last.day)}</span>
      </div>
      <figcaption className="sr-only">Visitas por dia nos últimos 30 dias.</figcaption>
      <details className="mt-3 text-sm">
        <summary className="cursor-pointer font-medium underline underline-offset-4">
          Ver os números por dia
        </summary>
        <table className="mt-2 w-full max-w-xs text-left tabular-nums">
          <thead>
            <tr className="border-b text-muted-foreground">
              <th scope="col" className="py-1 font-medium">
                Dia
              </th>
              <th scope="col" className="py-1 text-right font-medium">
                Visitas
              </th>
            </tr>
          </thead>
          <tbody>
            {daily.toReversed().map((item) => (
              <tr key={item.day} className="border-b last:border-0">
                <th scope="row" className="py-1 font-normal">
                  {formatDay(item.day)}
                </th>
                <td className="py-1 text-right">{item.visits.toLocaleString("pt-PT")}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </figure>
  );
}
