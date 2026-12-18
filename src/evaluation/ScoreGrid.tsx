import { Sparkles, RotateCcw } from "lucide-react";
import { labels, sum, total, type Edit } from "../domain";
type Props = {
  e: Edit;
  busy: boolean;
  editable: boolean;
  excluded: boolean;
  change: (patch: Partial<Edit>) => void;
};
export function ScoreGrid({ e, busy, editable, excluded, change }: Props) {
  const base = e.groq ?? e.simulated;
  return (
    <fieldset disabled={busy || !editable}>
      <h2>
        <Sparkles />{" "}
        {e.groq
          ? "Avis de l’IA"
          : e.simulated
            ? "Avis de l’IA simulé"
            : "Saisie manuelle"}{" "}
        ·{" "}
        <span className="score" key={sum(e)} aria-live="polite">
          {total(e) === null ? "À compléter" : total(e) + "/20"}
        </span>
      </h2>
      <p className="tip">
        {excluded
          ? "Doublon écarté. Pour réexaminer cette idée, ouvrez l’onglet Doublons."
          : e.rejected
            ? "Idée non validée. Vous pouvez modifier votre décision."
            : e.valid
              ? "Évaluation enregistrée. Cliquez sur Modifier pour la rouvrir."
              : "Ajustez chaque note de 1 à 5 et modifiez le texte si besoin."}
      </p>
      {labels.map((l, i) => (
        <div key={l}>
          <div className="criterion">
            <b>
              {l}
              {base && base.scores[i] !== e.scores[i] && (
                <small> · avis {base.scores[i]}/5</small>
              )}
            </b>
            {[1, 2, 3, 4, 5].map((n) => (
              <button
                key={n}
                aria-label={l + " " + n}
                aria-pressed={e.scores[i] === n}
                className={e.scores[i] === n ? "primary" : ""}
                onClick={() =>
                  change({
                    scores: e.scores.map((v, j) => (j === i ? n : v)),
                  })
                }
              >
                {n}
              </button>
            ))}
          </div>
          <textarea
            placeholder="Justifiez cette note…"
            aria-label={"Justification " + l}
            value={e.reasons[i]}
            onChange={(ev) =>
              change({
                reasons: e.reasons.map((v, j) =>
                  j === i ? ev.target.value : v,
                ),
              })
            }
          />
        </div>
      ))}
      {base &&
        editable &&
        (base.scores.some((v, i) => v !== e.scores[i]) ||
          base.reasons.some((v, i) => v !== e.reasons[i])) && (
          <button
            onClick={() =>
              change({ scores: base.scores, reasons: base.reasons })
            }
          >
            <RotateCcw />
            Restaurer la proposition
          </button>
        )}
    </fieldset>
  );
}
