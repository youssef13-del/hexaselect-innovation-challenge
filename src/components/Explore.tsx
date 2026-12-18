import { useState } from "react";
import { ChartColumn, ChevronDown, Scale } from "lucide-react";
import { money, labels, sum, type Edit, type Idea } from "../domain";
const dimensions = ["direction", "theme", "site"] as const;
export function Explore({
  items,
  filters,
  choose,
  get,
}: {
  items: Idea[];
  filters: string[];
  choose: (index: number, value: string) => void;
  get: (r: Idea) => Edit;
}) {
  const [axis, setAxis] = useState(1);
  const [metric, setMetric] = useState(0);
  const field = dimensions[axis];
  const groups = Array.from(new Set(items.map((r) => r[field])))
    .map((name) => {
      const members = items.filter(
        (r) =>
          r[field] === name && (!metric || get(r).scores.every((n) => n > 0)),
      );
      const value = metric
        ? members.reduce((n, r) => n + sum(get(r)), 0) /
          Math.max(1, members.length)
        : members.length;
      return { name, value, missing: !members.length };
    })
    .sort((a, b) => b.value - a.value);
  const max = metric ? 20 : Math.max(...groups.map((g) => g.value));
  return (
    <details className="explore">
      <summary>
        <ChartColumn />
        Explorer les {items.length} idées <ChevronDown />
      </summary>
      <div className="axes">
        <div>
          {["Direction", "Thème", "Site"].map((l, i) => (
            <button
              key={l}
              aria-pressed={axis === i}
              onClick={() => setAxis(i)}
            >
              {l}
            </button>
          ))}
        </div>
        <div>
          {["Nombre d’idées", "Note moyenne"].map((l, i) => (
            <button
              key={l}
              aria-pressed={metric === i}
              onClick={() => setMetric(i)}
            >
              {l}
            </button>
          ))}
        </div>
      </div>
      <p>
        Cliquez sur une barre pour filtrer la liste. Le graphique porte sur
        toutes les propositions. Les moyennes excluent les fiches sans note
        complète.
      </p>
      <div className="bars">
        {groups.map((g) => (
          <button
            key={g.name}
            aria-pressed={filters[axis] === g.name}
            onClick={() => choose(axis, filters[axis] === g.name ? "" : g.name)}
          >
            <span>{g.name}</span>
            <span className="rail">
              <span style={{ width: (100 * g.value) / max + "%" }} />
            </span>
            <b>
              {g.missing
                ? "—"
                : metric
                  ? g.value.toLocaleString("fr-FR", {
                      maximumFractionDigits: 1,
                    }) + "/20"
                  : g.value}
            </b>
          </button>
        ))}
      </div>
    </details>
  );
}
export function JuryInsights({
  selected,
  get,
}: {
  selected: Idea[];
  get: (r: Idea) => Edit;
}) {
  const [budget, setBudget] = useState("");
  const [criterion, compare] = useState(0);
  const cost = selected.reduce((v, r) => v + (r.cost ?? 0), 0);
  const unknown = selected.filter((r) => r.cost === null).length;
  const diff = Number(budget) - cost;
  const top = [...selected].sort(
    (a, b) => get(b).scores[criterion] - get(a).scores[criterion],
  );
  return (
    <details className="explore juryStats">
      <summary>
        <Scale />
        Comparer les notes et simuler un budget
        <ChevronDown />
      </summary>
      <label>
        Enveloppe indicative (€){" "}
        <input
          type="number"
          min={0}
          value={budget}
          placeholder="Ex. 250000"
          onChange={(e) => setBudget(e.target.value)}
        />
      </label>
      {budget !== "" && (
        <p role="status">
          {Number(budget) < 0 ? (
            "Saisissez un montant positif."
          ) : (
            <>
              {diff < 0
                ? "Dépassement de " + money(-diff)
                : "Solde disponible de " + money(diff)}
              {unknown ? " hors " + unknown + " montant(s) à préciser." : "."}
            </>
          )}
        </p>
      )}
      <div className="axes">
        <div>
          {labels.map((l, i) => (
            <button
              key={l}
              aria-pressed={i === criterion}
              onClick={() => compare(i)}
            >
              {l}
            </button>
          ))}
        </div>
      </div>
      <p>Comparaison par critère · l’ordre du jury reste inchangé.</p>
      <div className="bars">
        {top.map((r) => (
          <div key={r.id}>
            <span>{r.titre}</span>
            <span className="rail">
              <span style={{ width: get(r).scores[criterion] * 20 + "%" }} />
            </span>
            <b>{get(r).scores[criterion]}/5</b>
          </div>
        ))}
      </div>
    </details>
  );
}
