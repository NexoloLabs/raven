export type WithId = { id: string };

export function availableCollection<T extends WithId>(actual: readonly T[], examples: readonly T[], capacity: number): readonly T[] {
  const count = Math.max(0, Math.trunc(capacity));
  const seen = new Set<string>();
  const verified = actual.filter((value) => {
    if (seen.has(value.id)) return false;
    seen.add(value.id);
    return true;
  });
  const result = [...verified];
  for (const example of examples) {
    if (result.length >= count) break;
    if (!seen.has(example.id)) {
      seen.add(example.id);
      result.push(example);
    }
  }
  return result;
}

export function validPage(page: number, records: number, capacity: number) {
  const size = capacity > 0 ? Math.max(1, Math.trunc(capacity)) : 1;
  const pages = Math.max(1, Math.ceil(Math.max(records, 0) / size));
  return Math.min(pages - 1, Math.max(Math.trunc(page), 0));
}

export function pageWindow<T>(records: readonly T[], page: number, capacity: number) {
  const size = capacity > 0 ? Math.max(1, Math.trunc(capacity)) : 1;
  const current = validPage(page, records.length, size);
  return { current, pages: Math.max(1, Math.ceil(records.length / size)), items: records.slice(current * size, (current + 1) * size) };
}
