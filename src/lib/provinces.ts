/**
 * The 21 provinces of Angola, as set by the 2024 administrative division
 * (Law 14/24), in alphabetical order. `code` is Plura's own three-letter
 * abbreviation, used in compact tags; it is not an official code.
 */
export const provinces = [
  { key: "bengo", name: "Bengo", code: "BGO" },
  { key: "benguela", name: "Benguela", code: "BGU" },
  { key: "bie", name: "Bié", code: "BIE" },
  { key: "cabinda", name: "Cabinda", code: "CAB" },
  { key: "cuando", name: "Cuando", code: "CND" },
  { key: "cuanza-norte", name: "Cuanza Norte", code: "CNO" },
  { key: "cuanza-sul", name: "Cuanza Sul", code: "CSU" },
  { key: "cubango", name: "Cubango", code: "CUB" },
  { key: "cunene", name: "Cunene", code: "CNN" },
  { key: "huambo", name: "Huambo", code: "HUA" },
  { key: "huila", name: "Huíla", code: "HUI" },
  { key: "icolo-e-bengo", name: "Icolo e Bengo", code: "ICB" },
  { key: "luanda", name: "Luanda", code: "LUA" },
  { key: "lunda-norte", name: "Lunda Norte", code: "LNO" },
  { key: "lunda-sul", name: "Lunda Sul", code: "LSU" },
  { key: "malanje", name: "Malanje", code: "MAL" },
  { key: "moxico", name: "Moxico", code: "MOX" },
  { key: "moxico-leste", name: "Moxico Leste", code: "MXL" },
  { key: "namibe", name: "Namibe", code: "NAM" },
  { key: "uige", name: "Uíge", code: "UIG" },
  { key: "zaire", name: "Zaire", code: "ZAI" },
] as const;

export type ProvinceKey = (typeof provinces)[number]["key"];
