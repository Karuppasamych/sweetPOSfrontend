type Dimension = 'weight' | 'volume';

interface UnitDefinition {
  dimension: Dimension;
  /** Size of one unit expressed in the dimension's base unit (grams / millilitres). */
  factor: number;
}

const UNITS: Record<string, UnitDefinition> = {
  g: { dimension: 'weight', factor: 1 },
  kg: { dimension: 'weight', factor: 1000 },
  oz: { dimension: 'weight', factor: 28.3495 },
  lb: { dimension: 'weight', factor: 453.592 },
  ml: { dimension: 'volume', factor: 1 },
  l: { dimension: 'volume', factor: 1000 },
  cup: { dimension: 'volume', factor: 236.588 },
  tbsp: { dimension: 'volume', factor: 14.7868 },
  tsp: { dimension: 'volume', factor: 4.92892 },
};

const lookup = (unit: string | null | undefined): UnitDefinition | undefined =>
  UNITS[String(unit ?? '').trim().toLowerCase()];

/**
 * Converts a quantity between units of the same dimension (weight or volume).
 * Returns the quantity unchanged when either unit is unknown or the units are
 * not convertible into each other (e.g. `pieces` -> `kg`).
 */
export function convertQuantity(
  quantity: number,
  fromUnit: string | null | undefined,
  toUnit: string | null | undefined
): number {
  const from = lookup(fromUnit);
  const to = lookup(toUnit);

  if (!from || !to || from.dimension !== to.dimension) return quantity;

  return (quantity * from.factor) / to.factor;
}

/** Units a quantity in `unit` can be converted to, including `unit` itself. */
export function convertibleUnits(unit: string | null | undefined): string[] {
  const definition = lookup(unit);
  if (!definition) return [];
  return Object.keys(UNITS).filter((name) => UNITS[name].dimension === definition.dimension);
}
