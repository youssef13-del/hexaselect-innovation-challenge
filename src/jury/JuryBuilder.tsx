import { useState, useMemo, useRef, useEffect } from "react";
import { juryEligible } from "../domain";
import {
  ListChecks,
  Sparkles,
  ArrowRight,
  Check,
  Plus,
  Search,
  ChevronRight,
  LoaderCircle,
  ArrowDown,
} from "lucide-react";
import { review, clean, money, sum, type State, type Idea } from "../domain";
import {
  checkedPicks,
  prioritiesJury,
  shortlist,
  simulate,
  type Priority,
} from "./jury";
import "./jury.css";
declare const __LIVE__: boolean;
type Mode = "manual" | "ai";
type Pick = { id: string; reason: string };
type Preview = { key: string; picks: Pick[]; cached: boolean };

export function JuryBuilder({
  items,
  state,
  toggle,
  open,
  accept,
  live = __LIVE__,
}: {
  items: Idea[];
  state: State;
  toggle: (r: Idea) => void;
  open: (id: string) => void;
  accept: (
    picks: Pick[],
    origin: "ai" | "simulation",
    priority: string,
  ) => void;
  live?: boolean;
}) {
  const [mode, select] = useState<Mode>();
  const [q, search] = useState("");
  const [theme, filter] = useState("");

  const [priority, prioritize] = useState<Priority>("Équilibre");
  const [preview, show] = useState<Preview>();
  const [error, alert] = useState("");
  const [busy, wait] = useState(false);
  const [seconds, tick] = useState(0);
  const [checked, choose] = useState<string[]>([]);
  const controller = useRef<AbortController | null>(null);
  useEffect(() => () => controller.current?.abort(), []);
  useEffect(() => {
    if (seconds <= 0) return;
    const timer = setTimeout(() => tick((s) => s - 1), 1000);
    return () => clearTimeout(timer);
  }, [seconds]);
  const list = state.jury;
  const selected = new Set(list);
  const candidates = items.filter((r) => juryEligible(r, state));
  const rows = candidates
    .filter(
      (r) =>
        (!theme || r.theme === theme) &&
        clean(r.id + " " + r.titre + " " + r.description).includes(
          clean(q.trim()),
        ),
    )
    .sort((a, b) => sum(review(b, state)) - sum(review(a, state)));
  const { pool, input, count } = useMemo(
    () => shortlist(items, state, priority),
    [items, state.edits, state.decisions, priority],
  );
  const key = JSON.stringify([pool.map((r) => r.id), input]);
  const result = preview?.key === key ? preview : undefined;
  const toList = () =>
    document.getElementById("juryList")?.scrollIntoView?.({ block: "start" });
  const chosen = result?.picks.filter((p) => checked.includes(p.id)) ?? [];
  const changes = chosen.filter((p) => !selected.has(p.id)).length;
  const removed = list.filter((id) => !checked.includes(id)).length;
  async function generate() {
    wait(true);
    alert("");
    try {
      let suggestion = simulate(input),
        cached = false;
      if (live) {
        controller.current = new AbortController();
        const res = await fetch("/api/groq/jury", {
          method: "POST",
          redirect: "error",
          signal: controller.current.signal,
          headers: { "Content-Type": "application/json", "x-hexaselect": "1" },
          body: JSON.stringify(input),
        });
        const data = await res.json();
        if (!res.ok) {
          if (data.error === "limit")
            return alert(
              "Limite de la session atteinte. Vous pouvez continuer manuellement.",
            );
          if (["wait", "rate", "client_limit"].includes(data.error)) {
            tick(data.wait || 20);
            return alert(
              "Une pause est nécessaire avant la prochaine demande.",
            );
          }
          throw Error();
        }
        suggestion = checkedPicks(data.review, pool.length);
        cached = !!data.cached;
      }
      const picks = suggestion.picks.map((p) => ({
        id: pool[p.index].id,
        reason: p.reason,
      }));
      choose(picks.map((p) => p.id));
      show({ key, picks, cached });
    } catch {
      alert(
        "L’avis de l’IA est indisponible ou incomplet. Votre liste reste intacte. Réessayez ou passez en sélection manuelle.",
      );
    } finally {
      wait(false);
    }
  }
  function switchMode(m: Mode) {
    select(mode === m ? undefined : m);
    alert("");
  }
  const target = Math.min(8, pool.length);
  return (
    <div className="juryBuilder">
      <div className="juryHeading">
        <h2>Comment composer votre liste ?</h2>
        <button onClick={toList}>
          Ma liste ({list.length}) <ArrowDown />
        </button>
      </div>
      <div className="methods">
        <button
          aria-pressed={mode === "manual"}
          aria-expanded={mode === "manual"}
          aria-label="Choisir manuellement"
          onClick={() => switchMode("manual")}
        >
          <span>
            <ListChecks />
          </span>
          <div>
            <strong>Choisir manuellement</strong>
            <p>Vous ajoutez vous-même les idées validées à la liste.</p>
          </div>
          {mode === "manual" ? <Check /> : <ChevronRight />}
        </button>
        <button
          aria-pressed={mode === "ai"}
          aria-expanded={mode === "ai"}
          aria-label="Sélection avec l’IA"
          onClick={() => switchMode("ai")}
        >
          <span>
            <Sparkles />
          </span>
          <div>
            <strong>Sélection avec l’IA {!live && <em>Simulation</em>}</strong>
            <p>L’IA propose une liste. Vous choisissez les idées à garder.</p>
          </div>
          {mode === "ai" ? <Check /> : <ChevronRight />}
        </button>
      </div>
      {mode === "manual" && (
        <div className="card pad workspace">
          <h3>
            Choix manuel <em>{rows.length} idées</em>
          </h3>
          <p>
            Ajoutez ou retirez une idée en un clic. Votre liste est mise à jour
            immédiatement. Cliquez sur le titre pour lire la fiche.
          </p>
          <div className="picker">
            <label>
              <Search />
              <input
                type="search"
                aria-label="Rechercher une idée pour le jury"
                placeholder="Titre, référence, mot-clé…"
                value={q}
                onChange={(ev) => search(ev.target.value)}
              />
            </label>
            <select
              aria-label="Thème du jury"
              value={theme}
              onChange={(ev) => filter(ev.target.value)}
            >
              <option value="">Tous les thèmes</option>
              {[...new Set(candidates.map((t) => t.theme))].sort().map((t) => (
                <option key={t}>{t}</option>
              ))}
            </select>
          </div>
          <div className="pickRows">
            {!rows.length && (
              <p>
                Aucune idée ne correspond à ces critères.{" "}
                <button
                  onClick={() => {
                    filter("");
                    search("");
                  }}
                >
                  Tout afficher
                </button>
              </p>
            )}
            {rows.map((r) => {
              const e = review(r, state),
                active = selected.has(r.id);
              return (
                <div key={r.id} className={active ? "pick picked" : "pick"}>
                  <button className="title" onClick={() => open(r.id)}>
                    {r.titre}
                    <small>
                      {r.id} · {r.theme} · {money(r.cost)} · Validée
                    </small>
                  </button>
                  <b>
                    {e.scores.every((n) => n > 0) ? sum(e) + "/20" : "À noter"}
                  </b>
                  <button
                    aria-pressed={active}
                    aria-label={
                      (active ? "Retirer du jury " : "Ajouter au jury ") + r.id
                    }
                    onClick={() => toggle(r)}
                  >
                    {active ? (
                      <>
                        <Check />
                        Retirer
                      </>
                    ) : (
                      <>
                        <Plus />
                        Ajouter
                      </>
                    )}
                  </button>
                </div>
              );
            })}
          </div>
          <div className="pickFooter">
            <span>
              {list.length}{" "}
              {list.length === 1 ? "idée retenue" : "idées retenues"}
            </span>
            <button
              className="primary"
              onClick={() => {
                select(undefined);
                requestAnimationFrame(toList);
              }}
            >
              Voir ma liste <ArrowRight />
            </button>
          </div>
        </div>
      )}
      {mode === "ai" && (
        <div className="card pad workspace">
          <h3>{live ? "Avis de l’IA" : "Simulation de la sélection IA"}</h3>
          <p>
            {live
              ? "L’IA compare les candidatures et motive chaque choix. Elle ne modifie aucune note."
              : "Démo sans appel externe. Le classement utilise la somme des quatre notes. La priorité choisie compte double, sauf en mode équilibré."}
          </p>
          <div className="axes">
            <div>
              {prioritiesJury.map((p) => (
                <button
                  key={p}
                  disabled={busy}
                  aria-pressed={priority === p}
                  onClick={() => {
                    prioritize(p);
                    alert("");
                  }}
                >
                  {p}
                </button>
              ))}
            </div>
          </div>
          <p>
            {count > pool.length &&
              "Les 20 idées validées les mieux notées selon votre priorité seront comparées."}
          </p>
          {target > 0 && !result && (
            <>
              {live && (
                <p>
                  Un clic envoie les titres, thèmes, extraits, budgets et notes
                  de {pool.length} idées au service d’IA. Une requête maximum,
                  hors cache.
                </p>
              )}
              <button
                className="primary"
                disabled={busy || seconds > 0}
                onClick={generate}
              >
                {busy ? (
                  <>
                    <LoaderCircle className="spin" />
                    Analyse en cours…
                  </>
                ) : seconds ? (
                  "Réessayer dans " + seconds + " s"
                ) : (
                  <>
                    <Sparkles />
                    {live
                      ? "Demander une proposition"
                      : "Simuler la proposition"}{" "}
                    ({target})
                  </>
                )}
              </button>
            </>
          )}
          {error && <p role="alert">{error}</p>}
          {result && (
            <>
              <h3>
                Proposition à vérifier {result.cached && <em>En cache</em>}
              </h3>
              <p>
                Décochez les idées à écarter. Votre liste actuelle reste intacte
                jusqu’à confirmation.
              </p>
              {result.picks.map(({ id, reason }, i) => {
                const item = pool.find((r) => r.id === id)!;
                return (
                  <label className="suggestion" key={id}>
                    <input
                      type="checkbox"
                      checked={checked.includes(id)}
                      onChange={(ev) =>
                        choose(
                          ev.target.checked
                            ? [...checked, id]
                            : checked.filter((k) => k !== id),
                        )
                      }
                    />
                    <span>
                      <b>
                        {i + 1}. {item.titre}
                      </b>
                      {selected.has(id) && <em>Déjà retenue</em>}
                      <small>{reason}</small>
                    </span>
                    <strong>{sum(review(item, state))}/20</strong>
                  </label>
                );
              })}
              <div className="pickFooter">
                <span>
                  {chosen.length} retenue(s) · {changes} ajout(s) · {removed}{" "}
                  retrait(s)
                </span>
                <button
                  disabled={!chosen.length}
                  className="primary"
                  onClick={() => {
                    accept(chosen, live ? "ai" : "simulation", priority);
                    select(undefined);
                    requestAnimationFrame(toList);
                  }}
                >
                  <Check />
                  {list.length
                    ? "Remplacer ma liste"
                    : "Adopter la sélection"}{" "}
                  ({chosen.length})
                </button>
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}
