import {
  empty,
  normalizeJury,
  signature,
  review,
  duplicates,
  type State,
  type Idea,
  type Edit,
} from "../domain";

export type Campaign = { name: string; items: Idea[]; state: State };
export type Book = { active: number; campaigns: Campaign[] };
const standaloneDemo = import.meta.env.MODE === "simulation";
export const storageKey = standaloneDemo
  ? "hexaselect-demo-v2"
  : "hexaselect-campaigns-v2";
export function loadBook(items: Idea[], legacy: string): Book {
  const demo = { name: "Hexavia", items, state: empty };
  try {
    const saved = window.localStorage.getItem(storageKey);
    if (saved) return JSON.parse(saved);
    const previous = !standaloneDemo && window.localStorage.getItem(legacy);
    if (previous) demo.state = JSON.parse(previous);
  } catch {}
  return { active: 0, campaigns: [demo] };
}

export function merge(campaign: Campaign, incoming: Idea[]) {
  const { items, state } = campaign;
  const old = new Map(items.map((r) => [r.id, r]));
  const merged = new Map(old);
  const edits = { ...state.edits };
  const changed = new Set<string>();
  let added = 0,
    unchanged = 0,
    kept = 0;
  for (const r of incoming) {
    const prior = old.get(r.id);
    merged.set(r.id, r);
    if (!prior) {
      added++;
      continue;
    }
    if (signature(prior) === signature(r)) {
      merged.set(r.id, { ...r, seed: prior.seed });
      unchanged++;
      if (edits[r.id]?.valid) kept++;
      continue;
    }
    changed.add(r.id);
    const last = review(prior, state);
    edits[r.id] = {
      ...review(r, empty),
      changed: true,
      previous: last.scores.some(Boolean)
        ? { scores: last.scores, reasons: last.reasons }
        : last.previous,
    };
  }
  const decisions = { ...state.decisions };
  if (changed.size)
    for (const { a, b, key } of duplicates(items)) {
      if (changed.has(a.id) || changed.has(b.id)) delete decisions[key];
    }
  const origins = { ...state.origins };
  for (const id of changed) delete origins[id];
  const updated = {
    ...campaign,
    items: [...merged.values()],
    state: normalizeJury([...merged.values()], {
      ...state,
      edits,
      decisions,
      origins,
    }),
  };
  return { updated, added, unchanged, kept, changed: [...changed] };
}

export function aiHistory(items: Idea[], edits: Record<string, Edit>) {
  const cache = new Map<string, NonNullable<Edit["groq"]>>();
  for (const r of items) {
    const v = edits[r.id];
    const response = v?.suggestion ?? v?.groq;
    if (response) cache.set(signature(r), response);
  }
  return cache;
}
