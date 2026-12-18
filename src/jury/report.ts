import Papa from "papaparse";
import {
  juryEligible,
  labels,
  review,
  proposalFor,
  sum,
  type Idea,
  type State,
} from "../domain";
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
    "Source de la proposition",
    "Proposition IA /20",
    ...labels.flatMap((l) => ["Avis IA · " + l, "Justification IA · " + l]),
  ];
  return (
    "\uFEFF" +
    Papa.unparse(
      [
        head,
        ...rows.map((r, i) => {
          const e = review(r, state);
          const ai = proposalFor(e);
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
            e.groq || e.suggestion ? "IA" : e.simulated ? "Simulation" : "",
            ai ? sum(ai) : "",
            ...labels.flatMap((_, j) =>
              ai ? [ai.scores[j], ai.reasons[j]] : ["", ""],
            ),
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
