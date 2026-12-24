# Plura: brand files

The original Plura identity files are SVGs. The exported PNGs are in
`public/brand/` and are available for download on the `/brand` page.
Logos and symbols have transparent backgrounds and measure 1,600 pixels
on their longest side. The app icon exports measure 512 × 512 pixels.

| File                       | Use                                              |
| -------------------------- | ------------------------------------------------ |
| `plura-symbol*.svg`        | The symbol alone ("Elo"): two modules and a link |
| `plura-logo.svg`           | Horizontal logo, positive                        |
| `plura-logo-negative.svg`  | Horizontal logo for dark backgrounds             |
| `plura-logo-vertical*.svg` | Symbol above the name, for square formats        |
| `plura-logo-mono*.svg`     | One colour; the link is cut out                  |
| `plura-app-icon*.svg`      | App icon, and a full-bleed version for Android   |

Colours: Midnight Blue `#17243A`, Soft Ivory `#F4F1EA`, Electric Lime
`#B9E769`, Coral `#FF795F`. The geometry lives in
`src/components/brand/logo.tsx`; change it there and here together.

The Plura name is still pending trademark and domain validation.

The AGPL that covers the code does not cover these files or the PLURA name.
