import { RemoteImage } from "@/components/remote-image";
import { cn } from "@/lib/utils";

interface AvatarProps {
  name: string;
  image: string | null;
  /** The largest size it is shown at, in CSS pixels, when the class makes it bigger than usual. */
  size?: number;
  className?: string;
}

/** Someone's photo, or the initial of their name when there is none. Decorative: the name is next to it. */
export function Avatar({ name, image, size = 48, className }: AvatarProps) {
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
        <RemoteImage
          src={image}
          alt=""
          width={size}
          height={size}
          className="size-full object-cover"
        />
      ) : (
        initial
      )}
    </span>
  );
}
