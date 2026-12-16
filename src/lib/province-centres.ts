import { type ProvinceKey } from "@/lib/provinces";

/**
 * Roughly the middle of each province, as latitude and longitude. They place
 * a province's projects on the map and its name under them: approximate by
 * design, never the address of a project.
 */
export const provinceCentres: Record<ProvinceKey, readonly [number, number]> = {
  bengo: [-8.3, 13.9],
  benguela: [-12.8, 14.0],
  bie: [-12.5, 17.5],
  cabinda: [-5.05, 12.35],
  cuando: [-16.0, 21.5],
  "cuanza-norte": [-9.0, 14.9],
  "cuanza-sul": [-10.9, 14.8],
  cubango: [-15.5, 18.0],
  cunene: [-16.5, 15.5],
  huambo: [-12.6, 15.7],
  huila: [-14.6, 14.7],
  "icolo-e-bengo": [-9.35, 13.85],
  luanda: [-8.9, 13.25],
  "lunda-norte": [-8.4, 19.6],
  "lunda-sul": [-10.2, 20.6],
  malanje: [-9.2, 17.0],
  moxico: [-12.6, 20.2],
  "moxico-leste": [-12.0, 22.8],
  namibe: [-15.6, 12.6],
  uige: [-7.2, 15.3],
  zaire: [-6.6, 13.6],
};

/** The corners of Angola, south-west then north-east, as latitude and longitude. */
export const angolaBounds: readonly [readonly [number, number], readonly [number, number]] = [
  [-18.1, 11.6],
  [-4.3, 24.1],
];
