import { cn } from "@/lib/utils";

/*
 * The Plura mark ("Elo"): two modules that overlap. The overlap is the idea
 * that connects them, and the only part with colour. Drawn on a 64 × 64 grid.
 */
export const MARK_PATHS = {
  first: "M14 4h16a10 10 0 0 1 10 10v16a10 10 0 0 1-10 10H14A10 10 0 0 1 4 30V14A10 10 0 0 1 14 4z",
  second:
    "M34 24h16a10 10 0 0 1 10 10v16a10 10 0 0 1-10 10H34a10 10 0 0 1-10-10V34a10 10 0 0 1 10-10z",
  link: "M34 24h6v6a10 10 0 0 1-10 10h-6v-6a10 10 0 0 1 10-10z",
} as const;

/** The lowercase wordmark, one stroke weight, on a 134 × 60 grid. */
export const WORDMARK_PATHS = [
  "M3 16v38M3 28a12 12 0 1 0 24 0a12 12 0 1 0-24 0",
  "M39 4v36",
  "M51 16v13a11 11 0 0 0 22 0V16M73 16v24",
  "M85 16v24M85 28a12 12 0 0 1 12-12",
  "M131 16v24M107 28a12 12 0 1 0 24 0a12 12 0 1 0-24 0",
] as const;

interface MarkProps {
  className?: string;
  /** One colour only: the overlap is cut out instead of filled with Lime. */
  mono?: boolean;
}

/** The symbol alone. Decorative by default: pair it with visible or sr-only text. */
export function LogoMark({ className, mono = false }: MarkProps) {
  return (
    <svg
      viewBox="0 0 64 64"
      fill="currentColor"
      aria-hidden="true"
      className={cn("size-8 shrink-0", className)}
    >
      {mono ? (
        <path fillRule="evenodd" d={`${MARK_PATHS.first}${MARK_PATHS.second}`} />
      ) : (
        <>
          <path d={MARK_PATHS.first} className="plura-mark__first" />
          <path d={MARK_PATHS.second} className="plura-mark__second" />
          <path d={MARK_PATHS.link} fill="var(--lime)" className="plura-mark__link" />
        </>
      )}
    </svg>
  );
}

/** The name alone, drawn rather than typed, so it never depends on a font. */
export function Wordmark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 134 60"
      fill="none"
      stroke="currentColor"
      strokeWidth="6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={cn("h-8 w-auto shrink-0", className)}
    >
      {WORDMARK_PATHS.map((d) => (
        <path key={d} d={d} />
      ))}
    </svg>
  );
}

interface LogoProps extends MarkProps {
  layout?: "horizontal" | "vertical";
  /** On hover the two modules part and rejoin (see globals.css). For links and demos. */
  interactive?: boolean;
}

/** Symbol and name together. Sized by font-size: the symbol is 1em tall. */
export function Logo({ className, mono, layout = "horizontal", interactive = false }: LogoProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center",
        layout === "vertical" ? "flex-col gap-[0.3em]" : "gap-[0.28em]",
        interactive && "plura-lift",
        className,
      )}
    >
      <LogoMark mono={mono} className="size-[1em]" />
      <Wordmark className={layout === "vertical" ? "h-[0.62em]" : "h-[0.94em]"} />
      <span className="sr-only">Plura</span>
    </span>
  );
}
