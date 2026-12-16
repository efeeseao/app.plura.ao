export interface Device {
  /** Such as "Chrome em macOS", or "Dispositivo desconhecido". */
  label: string;
  mobile: boolean;
}

// The order matters: Edge and Opera also say "Chrome", and Chrome also says "Safari".
const browsers: [RegExp, string][] = [
  [/Edg(?:e|A|iOS)?\//, "Edge"],
  [/OPR\/|Opera/, "Opera"],
  [/Firefox\/|FxiOS\//, "Firefox"],
  [/Chrome\/|CriOS\//, "Chrome"],
  [/Safari\//, "Safari"],
];

const systems: [RegExp, string][] = [
  [/iPhone|iPad|iPod/, "iOS"],
  [/Android/, "Android"],
  [/Windows/, "Windows"],
  [/Mac OS X|Macintosh/, "macOS"],
  [/Linux/, "Linux"],
];

/** A short description of the browser behind a session, from its user agent. */
export function describeDevice(userAgent: string | null | undefined): Device {
  if (!userAgent) {
    return { label: "Dispositivo desconhecido", mobile: false };
  }
  const browser = browsers.find(([pattern]) => pattern.test(userAgent))?.[1];
  const system = systems.find(([pattern]) => pattern.test(userAgent))?.[1];
  const label =
    browser && system
      ? `${browser} em ${system}`
      : (browser ?? system ?? "Dispositivo desconhecido");
  return { label, mobile: /Mobi|Android|iPhone|iPod/.test(userAgent) };
}
