import Image from "next/image";

import { canResize } from "@/lib/image-hosts";

interface RemoteImageProps {
  src: string;
  alt: string;
  /** The largest size it is shown at, in CSS pixels. Sharper screens get twice that. */
  width: number;
  height: number;
  /** How wide it is on screen, for pictures whose width follows the page. */
  sizes?: string;
  /** For the one picture that is the main thing on the screen: fetched first. */
  priority?: boolean;
  className?: string;
}

/**
 * A picture someone uploaded or linked. From a host Plura knows, it is sent
 * at the size it is shown and in a modern format, which is most of what a
 * slow connection saves. From anywhere else it is shown as it is.
 */
export function RemoteImage({
  src,
  alt,
  width,
  height,
  sizes,
  priority = false,
  className,
}: RemoteImageProps) {
  if (canResize(src)) {
    return (
      <Image
        src={src}
        alt={alt}
        width={width}
        height={height}
        sizes={sizes}
        preload={priority}
        fetchPriority={priority ? "high" : undefined}
        className={className}
      />
    );
  }
  return (
    // eslint-disable-next-line @next/next/no-img-element -- from a host the optimiser does not fetch from
    <img
      src={src}
      alt={alt}
      width={width}
      height={height}
      loading={priority ? "eager" : "lazy"}
      decoding="async"
      referrerPolicy="no-referrer"
      className={className}
    />
  );
}
