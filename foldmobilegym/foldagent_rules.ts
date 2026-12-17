/** JSON partial containment shared by success rules and commit inference.
 * Lists mean unordered membership, not equality, order, or multiplicity.
 * Exact counts/order must be expressed with separate task constraints.
 */
export function objectContains(actual: unknown, expected: unknown): boolean {
  if (Array.isArray(expected)) {
    return Array.isArray(actual)
      && expected.every(item => actual.some(candidate => objectContains(candidate, item)));
  }
  if (expected !== null && typeof expected === 'object') {
    return actual !== null && typeof actual === 'object' && !Array.isArray(actual)
      && Object.entries(expected).every(([key, value]) => Object.hasOwn(actual, key)
        && objectContains((actual as Record<string, unknown>)[key], value));
  }
  return actual === expected;
}

type RecordChange = {
  add?: Record<string, unknown>;
  remove?: string;
  within?: { id: string; field: string };
  patterns?: Record<string, string[]>;
  absent?: string[];
  lengths?: Record<string, number>;
};

export function matchesRecordChange(
  before: unknown, after: unknown, change: RecordChange,
  equal: (left: unknown, right: unknown) => boolean,
): boolean {
  if (change.within) {
    const { id, field } = change.within;
    if (!Array.isArray(before) || !Array.isArray(after)) return false;
    const original = before.find(item => item?.id === id);
    const current = after.find(item => item?.id === id);
    if (!original || !current) return false;
    const other = (items: any[]) => items.filter(item => item?.id !== id);
    if (!equal(other(before), other(after))) return false;
    before = original[field];
    after = current[field];
  }
  if (!before || !after || typeof before !== 'object' || typeof after !== 'object') return false;
  const byId = (items: object) => Object.fromEntries(
    Array.isArray(items) ? items.map(item => [item.id, item]) : Object.entries(items),
  );
  const original = byId(before);
  const current = byId(after);
  const sameRecords = () => Object.keys(original).length === Object.keys(current).length &&
    Object.entries(original).every(([id, record]) => Object.hasOwn(current, id) && equal(record, current[id]));
  if (Object.keys(original).length !== Object.values(before).length ||
      Object.keys(current).length !== Object.values(after).length) return false;
  if (change.remove !== undefined) {
    if (!Object.hasOwn(original, change.remove)) return false;
    delete original[change.remove];
    return sameRecords();
  }
  const ids = Object.keys(current).filter(id => !Object.hasOwn(original, id));
  if (ids.length !== 1 || !change.add) return false;
  const inserted = current[ids[0]];
  delete current[ids[0]];
  return sameRecords() && objectContains(inserted, change.add) &&
    (change.absent ?? []).every(key => !Object.hasOwn(inserted, key)) &&
    Object.entries(change.lengths ?? {}).every(([key, length]) =>
      Array.isArray(inserted[key]) && inserted[key].length === length,
    ) &&
    Object.entries(change.patterns ?? {}).every(([key, patterns]) =>
      typeof inserted[key] === 'string' && patterns.every(pattern => new RegExp(pattern, 'imu').test(inserted[key])),
    );
}

export function matchesAnswer(actual: unknown, expected: unknown): boolean {
  if (typeof expected === 'number') {
    return typeof actual === 'string' && /^[-+]?\d+(?:\.\d+)?$/.test(actual.trim()) &&
      Math.abs(Number(actual) - expected) < 1e-8;
  }
  if (Array.isArray(expected)) {
    return Array.isArray(actual) && actual.length === expected.length &&
      expected.every(value => actual.some(answer => matchesAnswer(answer, value)));
  }
  return typeof actual === 'string' && actual.trim() === expected;
}
