import { useState, useRef, useEffect } from "react";
import {
  excerptOf,
  mapResults,
  scanBatch,
  simulateScan,
  type Opinions,
} from "./analysis";
import type { Idea } from "../domain";
import "./duplicates.css";
const deadlineKey = "hexaselect-duplicate-retry";
function secondsLeft() {
  try {
    return (
      Math.max(
        0,
        Math.ceil(
          (Number(localStorage.getItem(deadlineKey) || 0) - Date.now()) / 1000,
        ),
      ) || 0
    );
  } catch {
    return 0;
  }
}
export function DuplicatePanel({
  items,
  index,
  live,
  save,
  add,
}: {
  items: Idea[];
  index: number;
  live: boolean;
  save: (opinions: Opinions, batch: Idea[], next: number) => void;
  add: (a: number, b: number) => void;
}) {
  const current = scanBatch(items, index);
  const finished = current.total > 0 && index >= current.total;
  const { batch, total } = finished ? scanBatch(items, 0) : current;
  const [left, chooseLeft] = useState(0),
    [right, chooseRight] = useState(1);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [wait, setWait] = useState(() => (live ? secondsLeft() : 0));
  function cooldown(seconds: number) {
    const delay = Math.ceil(Math.max(0, seconds));
    setWait(delay);
    try {
      localStorage.setItem(deadlineKey, String(Date.now() + delay * 1000));
    } catch {
      /* Le minuteur fonctionne aussi sans stockage. */
    }
  }
  const active = useRef<AbortController | null>(null);
  useEffect(() => () => active.current?.abort(), []);
  useEffect(() => {
    if (!wait) return;
    const timer = setTimeout(() => setWait((t) => Math.max(0, t - 1)), 1000);
    return () => clearTimeout(timer);
  }, [wait]);
  async function analyze() {
    if (active.current || !batch.length || wait) return;
    if (live && secondsLeft()) {
      setWait(secondsLeft());
      return;
    }
    const controller = new AbortController();
    active.current = controller;

    setBusy(true);
    setMessage("");
    const timer = setTimeout(() => controller.abort("timeout"), 35000);
    try {
      let results;
      if (live) {
        cooldown(20);
        const response = await fetch("/api/groq/duplicates", {
          method: "POST",
          signal: controller.signal,
          redirect: "error",
          headers: { "Content-Type": "application/json", "x-hexaselect": "1" },
          body: JSON.stringify(batch.map(excerptOf)),
        });
        const data = await response.json();
        if (controller.signal.aborted) return;
        if (Number.isFinite(data.wait)) cooldown(data.wait);
        if (response.status === 429) {
          setMessage(
            data.error === "wait"
              ? "Une autre demande est en cours ou trop récente. La comparaison manuelle reste disponible."
              : "Quota atteint. Vous pouvez continuer à comparer les fiches manuellement.",
          );
          return;
        }
        if (!response.ok || !Array.isArray(data.review)) throw Error();
        results = mapResults({ results: data.review }, batch);
      } else results = simulateScan(batch);
      save(results, batch, finished ? 1 : index + 1);
      setMessage("Analyse enregistrée. Vous gardez la décision finale.");
    } catch {
      if (!controller.signal.aborted || controller.signal.reason === "timeout")
        setMessage(
          "Analyse indisponible ou incomplète. Vos choix sont conservés. Vous pouvez comparer les fiches manuellement.",
        );
    } finally {
      clearTimeout(timer);
      active.current = null;
      setBusy(false);
    }
  }
  if (items.length < 2)
    return <p>Importez au moins deux idées pour les comparer.</p>;
  return (
    <section className="card pad duplicatePanel">
      <div>
        <h2>Recherche de doublons {live ? "" : "· Simulation"}</h2>
        <p>
          {finished &&
            "Analyse terminée. Les décisions enregistrées seront conservées. "}
          {live
            ? "Un clic envoie les titres et extraits de " +
              batch.length +
              " idées en une requête."
            : "La démo simule les résultats sans appel externe."}
          {total > 1 && " Lots analysés : " + index + " / " + total + "."}
        </p>
        <p>
          Le pourcentage estime la ressemblance des projets. Il ne garantit pas
          qu’il s’agit du même projet.
        </p>
        <div role="status">{message}</div>
      </div>
      {!!batch.length && (
        <button
          className="primary"
          disabled={busy || wait > 0}
          onClick={analyze}
        >
          {busy
            ? "Analyse en cours…"
            : wait
              ? "Disponible dans " + wait + " s"
              : finished
                ? "Relancer la détection"
                : index
                  ? "Analyser le lot suivant"
                  : "Analyser les " +
                    batch.length +
                    " idées " +
                    (live ? "avec l’IA" : "(simulation)")}
        </button>
      )}
      <details>
        <summary>Comparer deux idées manuellement</summary>
        {[left, right].map((value, i) => (
          <select
            key={i}
            aria-label={"Idée " + (i + 1)}
            value={value}
            onChange={(e) =>
              (i ? chooseRight : chooseLeft)(Number(e.target.value))
            }
          >
            {items.map((item, j) => (
              <option value={j} key={item.id}>
                {item.id} · {item.titre}
              </option>
            ))}
          </select>
        ))}
        <button disabled={left === right} onClick={() => add(left, right)}>
          Comparer les deux fiches
        </button>
      </details>
    </section>
  );
}
