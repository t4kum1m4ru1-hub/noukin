import * as mac01 from './mac01_leg_press.mjs';
import * as mac11 from './mac11_chest_press.mjs';
import * as mac16 from './mac16_lat_pulldown.mjs';
import * as mac24 from './mac24_bicep_curl.mjs';
import * as mac27 from './mac27_abdominal_crunch.mjs';
import { batchAExercises } from './batch_a.mjs';
import { batchBExercises } from './batch_b.mjs';
import { batchCExercises } from './batch_c.mjs';

export const EXERCISES = [
  mac01,
  mac11,
  mac16,
  mac24,
  mac27,
  ...batchAExercises,
  ...batchBExercises,
  ...batchCExercises,
];

export function findExercise(key) {
  const k = key.toLowerCase();
  return EXERCISES.find(
    (ex) =>
      ex.meta.id.toLowerCase() === k ||
      ex.meta.slug.toLowerCase() === k ||
      ex.meta.slug.toLowerCase().startsWith(`${k}_`),
  );
}
