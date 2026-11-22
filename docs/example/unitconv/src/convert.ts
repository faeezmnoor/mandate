// Length conversion. Each factor is metres per unit, exact under the international yard of 0.9144 m.
const METRES = { m: 1, km: 1000, mi: 1609.344, ft: 0.3048 } as const;

export type Unit = keyof typeof METRES;
export const UNITS = Object.keys(METRES) as Unit[];

const factor = (u: string): number => {
  if (!Object.hasOwn(METRES, u)) throw new Error(`unknown unit: ${u} (use m, km, mi or ft)`);
  return METRES[u as Unit];
};

export function convert(value: number, from: string, to: string): number {
  const f = factor(from), t = factor(to);
  return f === t ? value : (value * f) / t;
}
