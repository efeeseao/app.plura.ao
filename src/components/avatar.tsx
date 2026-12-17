import { cn } from "@/lib/utils";

interface AvatarProps {
  name: string;
  image: string | null;
  className?: string;
}

/** Someone's photo, or the initial of their name when there is none. Decorative: the name is next to it. */
export function Avatar({ name, image, className }: AvatarProps) {
  const initial = name.trim().charAt(0).toUpperCase() || "?";
  return (
    <span
      aria-hidden="true"
      className={cn(
        "flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-full bg-navy font-heading font-bold text-ivory select-none dark:bg-secondary dark:ring-1 dark:ring-border",
        className,
      )}
    >
      {image ? (
        // Photos come from Google, GitHub or the upload storage, at sizes
        // already small: no need to send them through the image optimiser.
        // eslint-disable-next-line @next/next/no-img-element
        <img src={image} alt="" referrerPolicy="no-referrer" className="size-full object-cover" />
      ) : (
        initial
      )}
    </span>
  );
}
