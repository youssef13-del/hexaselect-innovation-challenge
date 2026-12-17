import Papa from "papaparse";
import {
  juryEligible,
  labels,
  review,
  sum,
  type Idea,
  type State,
} from "./domain";
export function canPublish(rows: Idea[], state: State, conflict: boolean) {
  return (
    rows.length > 0 && !conflict && rows.every((r) => juryEligible(r, state))
  );
}
export function exportText(rows: Idea[], state: State) {
  const head = [
    "Rang",
    "Identifiant",
    "Idée",
    "Direction",
    "Thème",
    "Description",
    "Bénéfices attendus",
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
            r.theme,
            r.description,
            r.benefices_attendus,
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
export function download(rows: Idea[], state: State, name = "Hexavia") {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(
    new Blob([exportText(rows, state)], { type: "text/csv;charset=utf-8" }),
  );
  a.download = name.replace(/[^a-z0-9_-]+/gi, "-") + "-selection-jury.csv";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
