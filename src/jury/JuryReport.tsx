import { Identity } from "../components/Identity";
import {
  labels,
  money,
  sum,
  proposalFor,
  type Idea,
  type Edit,
} from "../domain";
type Props = {
  name: string;
  count: number;
  selected: Idea[];
  get: (item: Idea) => Edit;
};
export function JuryReport({ name, count, selected, get }: Props) {
  return (
    <div className="report">
      <Identity />
      <h1>{name} · Sélection du jury</h1>
      <p>
        {new Date().toLocaleDateString("fr-FR")} · {selected.length} idées sur{" "}
        {count} · Budget connu{" "}
        {money(selected.reduce((a, t) => a + (t.cost ?? 0), 0))} ·{" "}
        {selected.filter((t) => t.cost === null).length} budget(s) à préciser
      </p>
      <p>Quatre critères de même poids, chacun noté de 1 à 5.</p>
      {selected.map((t, i) => {
        const edit = get(t);
        const ai = proposalFor(edit);
        return (
          <article key={t.id}>
            <h2>
              {i + 1}. {t.titre} — {sum(get(t))}/20
            </h2>
            <b>
              {t.id} · {t.direction} · {money(t.cost)}
            </b>
            <p>{t.description}</p>
            <p>Bénéfices attendus · {t.benefices_attendus || "À préciser"}</p>
            {labels.map((l, j) => (
              <p key={j}>
                <b>
                  {l} {edit.scores[j]}/5
                </b>{" "}
                — {edit.reasons[j]}
              </p>
            ))}
            {ai && (
              <section className="aiReport">
                <h3>
                  {(edit.simulated && !edit.groq && !edit.suggestion
                    ? "Proposition IA simulée · "
                    : "Proposition de l’IA · ") +
                    sum(ai) +
                    "/20"}
                </h3>
                <p>
                  Suggestion IA conservée pour comparaison avec l’évaluation
                  validée.
                </p>
                {labels.map((label, j) => {
                  return (
                    <p key={label}>
                      <b>
                        {label} {ai.scores[j]}/5
                      </b>{" "}
                      — {ai.reasons[j]}
                    </p>
                  );
                })}
              </section>
            )}
          </article>
        );
      })}
    </div>
  );
}
