import Papa from "papaparse";
import { schema, labels, review, sum, type Idea, type State } from "./domain";
export function canPublish(rows: Idea[], state: State, conflict: boolean) {
  return (
    rows.length > 0 &&
    !conflict &&
    rows.every(
      (r) =>
        review(r, state).valid && schema.safeParse(review(r, state)).success,
    )
  );
}
export function exportText(rows: Idea[], state: State) {
  const head = [
    "Rang",
    "Identifiant",
    "Idée",
    "Direction",
    "Budget (€)",
    "Total /20",
    ...labels.flatMap((l) => [l, "Justification · " + l]),
  ];
  return (
    "\uFEFF" +
    Papa.unparse(
      [
        head,
        ...rows.map((r, i) => {
          const e = review(r, state);
          return [
            i + 1,
            r.id,
            r.titre,
            r.direction,
            r.cost ?? "À préciser",
            sum(e),
            ...e.scores.flatMap((n, j) => [n, e.reasons[j]]),
          ];
        }),
      ],
      { delimiter: ";", escapeFormulae: true },
    )
  );
}
export function download(rows: Idea[], state: State) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(
    new Blob([exportText(rows, state)], { type: "text/csv;charset=utf-8" }),
  );
  a.download = "Hexavia-selection-jury-2026.csv";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
