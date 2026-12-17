import { RemoteImage } from "@/components/remote-image";
import { cn } from "@/lib/utils";

const tints = [
  "bg-navy text-ivory dark:bg-secondary dark:ring-1 dark:ring-border",
  "bg-lime text-navy",
  "bg-coral text-navy",
  "bg-ivory text-navy",
];

interface ProjectLogoProps {
  name: string;
  logoUrl: string | null;
  className?: string;
}

/**
 * A project's logo. Without one, the initial of its name on a colour that is
 * always the same for that name: a project with no logo still looks cared for.
 */
export function ProjectLogo({ name, logoUrl, className }: ProjectLogoProps) {
  const label = name.trim() || "?";
  // Only to pick a colour, so counting code units is enough.
  let sum = 0;
  for (let index = 0; index < label.length; index += 1) {
    sum += label.charCodeAt(index);
  }
  const tint = tints[sum % tints.length];
  return (
    <span
      aria-hidden="true"
      className={cn(
        "flex size-14 shrink-0 items-center justify-center overflow-hidden rounded-2xl border font-heading text-2xl font-extrabold select-none",
        !logoUrl && tint,
        className,
      )}
    >
      {logoUrl ? (
        <RemoteImage
          src={logoUrl}
          alt=""
          width={80}
          height={80}
          className="size-full object-cover"
        />
      ) : (
        label.charAt(0).toUpperCase()
      )}
    </span>
  );
}
