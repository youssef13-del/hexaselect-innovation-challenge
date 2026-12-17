import { download, canPublish } from "./report";
import { useEffect, useState, useRef } from "react";
import {
  Lightbulb,
  Layers,
  Bookmark,
  CheckCheck,
  Copy,
  Search,
  ArrowRight,
  X,
  ArrowUpDown,
  Printer,
  Sparkles,
  RotateCcw,
  ChevronRight,
  Check,
  ArrowUp,
  ArrowDown,
  Hexagon,
  Download,
} from "lucide-react";
import {
  schema,
  sum,
  labels,
  priorities,
  parse,
  review,
  rank,
  duplicates,
  empty,
  clean,
  money,
  type State,
  type Idea,
  type Edit,
} from "./domain";
import csv from "./ideas.csv?raw";
import "./style.css";
declare const __LIVE__: boolean;
const items = parse(csv),
  pairs = duplicates(items).sort((a, b) => +b.exact - +a.exact);
const key =
  "hexa-v1-" +
  Array.from(csv).reduce((a, b) => (Math.imul(a, 31) + b.charCodeAt(0)) | 0, 0);
const find = (id: string) => items.find((r) => r.id === id)!;
const choices = (k: "theme" | "direction" | "site") =>
  [...new Set(items.map((r) => r[k]))].sort();
const pages = ["Idées", "Doublons", "Sélection jury"];
const blank = ["", "", "", ""];
function Wave() {
  return (
    <svg
      viewBox="0 0 600 170"
      preserveAspectRatio="none"
      className="wave"
      aria-hidden="true"
    >
      {Array.from({ length: 42 }, (_, i) => (
        <path
          key={i}
          fill="none"
          stroke="currentColor"
          strokeWidth=".8"
          d={
            "M0 " +
            (190 + i * 2) +
            " C150 " +
            (130 - i * 6) +
            " 270 " +
            (310 - i * 3) +
            " 412 " +
            (70 + i * 2) +
            " S650 " +
            (130 - i * 2) +
            " 700 100"
          }
        />
      ))}
    </svg>
  );
}
export function App() {
  const [s, set] = useState<State>(() => {
    try {
      return JSON.parse(window.localStorage.getItem(key) || "null") || empty;
    } catch {
      return empty;
    }
  });
  const [failed, fail] = useState(false),
    [page, go] = useState(0),
    [id, open] = useState(""),
    [q, search] = useState(""),
    [filters, filter] = useState(blank),
    [sort, order] = useState("Dépôt"),
    [pair, focus] = useState(""),
    [msg, note] = useState(""),
    [busy, wait] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    try {
      window.localStorage.setItem(key, JSON.stringify(s));
    } catch {
      fail(true);
    }
  }, [s]);
  useEffect(() => {
    note("");
    if (id) {
      if (!dialog.current?.open) dialog.current?.showModal();
      if (dialog.current) dialog.current.scrollTop = 0;
    } else if (dialog.current?.open) dialog.current.close();
  }, [id]);
  const get = (r: Idea) => review(r, s),
    valid = items.filter((r) => get(r).valid).length,
    pending = pairs.filter((p) => !s.decisions[p.key]),
    selected = s.jury.map(find),
    left = selected.filter((r) => !get(r).valid);
  const excluded = (r: Idea) => Object.values(s.decisions).includes(r.id);
  const status = (r: Idea) =>
    excluded(r) ? "Doublon" : get(r).valid ? "Validée" : "À valider";
  const conflict = pending.some(
      (p) => selected.includes(p.a) && selected.includes(p.b),
    ),
    ready = canPublish(selected, s, conflict);
  const rows = items
    .filter(
      (r) =>
        clean([r.titre, r.description, r.id].join(" ")).includes(clean(q)) &&
        [r.direction, r.theme, r.site, status(r)].every(
          (v, i) => !filters[i] || filters[i] === v,
        ),
    )
    .sort((a, b) =>
      sort === "Note"
        ? sum(get(b)) - sum(get(a))
        : sort === "Budget"
          ? (b.cost ?? -1) - (a.cost ?? -1)
          : a.date.localeCompare(b.date),
    );
  const nav = (i: number, k = "") => {
    open("");
    go(i);
    focus(k);
    window.scrollTo(0, 0);
  };
  const jury = (ids: string[]) => set({ ...s, jury: ids });
  function toggle(r: Idea) {
    jury(
      selected.includes(r)
        ? s.jury.filter((x) => x !== r.id)
        : s.jury.concat(r.id),
    );
  }
  const save = (i: string, e: Edit) =>
    set((old) => ({ ...old, edits: { ...old.edits, [i]: e } }));
  const r = find(id),
    e = r && get(r),
    base = e?.groq || r?.seed;
  const change = (patch: Partial<Edit>) =>
    save(id, { ...e, ...patch, valid: false });
  function validate() {
    save(id, { ...e, valid: true });
    const pool =
        page === 2
          ? selected
          : page === 0
            ? rows.includes(r)
              ? rows
              : items
            : [],
      idx = pool.indexOf(r);
    open(
      [...pool.slice(idx + 1), ...pool.slice(0, idx)].find(
        (t) => t !== r && !get(t).valid && !excluded(t),
      )?.id || "",
    );
  }
  async function groq() {
    if (
      !confirm(
        "Envoyer le texte de cette idée à Groq pour remplacer la proposition et les modifications en cours ?",
      )
    )
      return;
    wait(true);
    try {
      const res = await fetch("/api/evaluate", {
        method: "POST",
        headers: { "x-idea": id },
      });
      const data = schema.parse(await res.json());
      change({ ...data, groq: data });
    } catch {
      note("Groq indisponible. Votre évaluation reste inchangée.");
    } finally {
      wait(false);
    }
  }
  function mark(t: Idea) {
    return (
      <button
        className="icon"
        aria-label={
          (selected.includes(t) ? "Retirer " : "Sélectionner ") + t.id
        }
        disabled={excluded(t) || busy}
        onClick={() => toggle(t)}
      >
        <Bookmark
          fill={selected.includes(t) ? "#0b8272" : "none"}
          color={selected.includes(t) ? "#0b8272" : undefined}
        />
      </button>
    );
  }
  function entry(t: Idea) {
    const a = get(t);
    return (
      <tr key={t.id}>
        <td>
          <button className="title" onClick={() => open(t.id)}>
            <strong>{t.titre}</strong>
            <small>
              {t.id} <i /> {t.site} <i />{" "}
              {t.date.split("-").reverse().join("/")}
            </small>
          </button>
        </td>
        <td>{t.direction}</td>
        <td>
          <span className={"tag c" + choices("theme").indexOf(t.theme)}>
            {t.theme}
          </span>
        </td>
        <td title={t.budget_estime}>{money(t.cost)}</td>
        <td>
          <b>{sum(a) || "—"}</b>
          <small> /20</small>
        </td>
        <td>
          <span
            className={
              "status " + (excluded(t) ? "gray" : a.valid ? "done" : "")
            }
          >
            {status(t)}
          </span>
        </td>
        <td>{mark(t)}</td>
        <td>
          <button
            className="icon"
            aria-label={"Ouvrir " + t.id}
            onClick={() => open(t.id)}
          >
            <ChevronRight />
          </button>
        </td>
      </tr>
    );
  }
  function panel(t: Idea) {
    return (
      <section>
        <small>
          {t.id} · {t.direction} · {t.site}
        </small>
        <h3>{t.titre}</h3>
        <p>{t.description}</p>
        <b>Bénéfices attendus</b>
        <p>{t.benefices_attendus || "Non renseignés"}</p>
        <b>Budget estimé</b>
        <p>
          {t.budget_estime && t.cost !== null ? t.budget_estime : "À préciser"}
        </p>
      </section>
    );
  }
  const next =
    rows.find((t) => !get(t).valid && !excluded(t)) ??
    items.find((t) => !get(t).valid && !excluded(t));
  const stats = [
    ["Idées déposées", items.length, Lightbulb],
    ["Idées validées", valid, CheckCheck],
    ["Paires à examiner", pending.length, Copy],
    ["Sélection jury", selected.length, Bookmark],
  ] as const;
  return (
    <>
      <header>
        <div className="wrap bar">
          <div className="brand">
            <Hexagon />
            Hexa<span>Select</span>
          </div>
          <nav>
            {[Layers, Copy, Bookmark].map((Icon, i) => (
              <button
                key={i}
                className={page === i ? "active" : ""}
                onClick={() => nav(i)}
              >
                <Icon />
                {pages[i]}
                {i > 0 && <em>{i === 1 ? pending.length : selected.length}</em>}
              </button>
            ))}
          </nav>
          <div className="user">
            <b>C</b> Camille
          </div>
        </div>
      </header>
      <main className="wrap">
        <div className="hero">
          <Wave />
          <div>
            <small>HEXAVIA　 /　 CAMPAGNE 2026</small>
            <h1>
              {
                [
                  "Challenge innovation",
                  "Revue des doublons",
                  "Sélection du jury",
                ][page]
              }
            </h1>
            <p>
              {
                [
                  "Évaluez les propositions et préparez la sélection du jury.",
                  "Comparez les propositions proches et choisissez les fiches à conserver.",
                  "Vérifiez les évaluations avant de préparer votre dossier.",
                ][page]
              }
            </p>
          </div>
          {!page ? (
            <button onClick={() => (next ? open(next.id) : nav(2))}>
              {next
                ? (valid ? "Continuer" : "Commencer") + " l’évaluation"
                : "Voir la sélection"}
              <ArrowRight />
            </button>
          ) : page === 2 ? (
            <button
              onClick={() => {
                if (
                  !selected.length ||
                  confirm(
                    "Remplacer la sélection actuelle par les huit meilleures notes ?",
                  )
                )
                  jury(
                    rank(items, s)
                      .slice(0, 8)
                      .map((t) => t.id),
                  );
              }}
            >
              <Sparkles />
              Proposer 8 idées
            </button>
          ) : null}
        </div>
        {failed && (
          <p role="alert">Sauvegarde indisponible sur cet appareil.</p>
        )}
        {!page && (
          <>
            <div className="stats">
              {stats.map(([label, n, Icon], i) => (
                <div key={label}>
                  <span>
                    <Icon />
                  </span>
                  <div>
                    <b>
                      {n}
                      {i === 3 && <small> / 8</small>}
                    </b>
                    {label}
                  </div>
                </div>
              ))}
            </div>
            <div className="card">
              <div className="heading">
                <h2>
                  Les idées <em>{rows.length}</em>
                </h2>
                <label className="sort">
                  <ArrowUpDown /> Trier par
                  <select
                    aria-label="Trier par"
                    value={sort}
                    onChange={(v) => order(v.target.value)}
                  >
                    {["Dépôt", "Note", "Budget"].map((v) => (
                      <option key={v}>{v}</option>
                    ))}
                  </select>
                </label>
              </div>
              <div className="filters">
                <label>
                  <Search />
                  <input
                    type="search"
                    placeholder="Rechercher une idée…"
                    value={q}
                    onChange={(ev) => search(ev.target.value)}
                  />
                </label>
                {[
                  choices("direction"),
                  choices("theme"),
                  choices("site"),
                  ["Validée", "À valider", "Doublon"],
                ].map((opts, i) => (
                  <select
                    key={i}
                    aria-label={["Direction", "Thème", "Site", "Statut"][i]}
                    value={filters[i]}
                    onChange={(ev) =>
                      filter(
                        filters.map((f, j) => (i === j ? ev.target.value : f)),
                      )
                    }
                  >
                    <option value="">
                      {["Direction", "Thème", "Site", "Statut"][i]}
                    </option>
                    {opts.map((v) => (
                      <option key={v}>{v}</option>
                    ))}
                  </select>
                ))}
                <button
                  title="Effacer les filtres"
                  aria-label="Effacer les filtres"
                  onClick={() => {
                    filter(blank);
                    search("");
                  }}
                >
                  <RotateCcw />
                </button>
              </div>
              <div className="scroll">
                <table>
                  <thead>
                    <tr>
                      {[
                        "Proposition",
                        "Direction",
                        "Thème",
                        "Budget",
                        "Note",
                        "Statut",
                        "",
                        "",
                      ].map((h, i) => (
                        <th key={i}>{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>{rows.map(entry)}</tbody>
                </table>
              </div>
              {!rows.length && (
                <p className="pad">
                  Aucune idée trouvée.{" "}
                  <button
                    onClick={() => {
                      search("");
                      filter(blank);
                    }}
                  >
                    Effacer les filtres
                  </button>
                </p>
              )}
            </div>
          </>
        )}
        {page === 1 &&
          [...pairs]
            .sort((a, b) => Number(b.key === pair) - Number(a.key === pair))
            .map(({ a, b, key: k, exact, words }) => {
              const decision = s.decisions[k];
              return (
                <article className="card pad" key={k}>
                  <h2>
                    {exact ? "Textes identiques" : "Propositions proches"}{" "}
                    <em>{decision ? "Décision enregistrée" : "À examiner"}</em>
                  </h2>
                  {!exact && <p>Termes communs · {words.join(", ")}</p>}
                  <div className="grid">
                    {panel(a)}
                    {panel(b)}
                  </div>
                  <div className="actions">
                    {[b.id, a.id, "both", ""].map((v, i) => (
                      <button
                        className={decision === v ? "primary" : ""}
                        key={i}
                        onClick={() =>
                          set({
                            ...s,
                            decisions: { ...s.decisions, [k]: v },
                            jury: s.jury.filter((x) => x !== v),
                          })
                        }
                      >
                        {
                          [
                            "Garder " + a.id,
                            "Garder " + b.id,
                            "Conserver les deux",
                            "Réexaminer",
                          ][i]
                        }
                      </button>
                    ))}
                  </div>
                </article>
              );
            })}
        {page === 2 && (
          <div className="card pad">
            <h2>
              {selected.length} / 8 idées ·{" "}
              {money(selected.reduce((a, t) => a + (t.cost || 0), 0))}
            </h2>
            <p>
              Budget connu cumulé ·{" "}
              {selected.filter((t) => t.cost === null).length} montant(s) à
              préciser
            </p>
            {!selected.length && (
              <p>
                Utilisez les marque-pages dans la liste ou demandez une
                proposition de huit idées.
              </p>
            )}
            {selected.map((t, i) => (
              <div className="line" key={t.id}>
                <b>{i + 1}</b>
                <button className="title" onClick={() => open(t.id)}>
                  {t.titre}
                  <small>
                    {status(t)} · {money(t.cost)}
                  </small>
                </button>
                <b>{sum(get(t))}/20</b>
                {[-1, 1].map((d) => (
                  <button
                    className="icon"
                    key={d}
                    aria-label={d < 0 ? "Monter" : "Descendre"}
                    disabled={!selected[i + d]}
                    onClick={() => {
                      const ids = [...s.jury];
                      [ids[i], ids[i + d]] = [ids[i + d], ids[i]];
                      jury(ids);
                    }}
                  >
                    {d < 0 ? <ArrowUp /> : <ArrowDown />}
                  </button>
                ))}
                {mark(t)}
              </div>
            ))}
            {conflict && (
              <p>
                <button
                  onClick={() =>
                    nav(
                      1,
                      pending.find(
                        (p) => selected.includes(p.a) && selected.includes(p.b),
                      )?.key,
                    )
                  }
                >
                  Résoudre les doublons de la sélection
                </button>
              </p>
            )}
            <div className="actions">
              {!!left.length && (
                <button onClick={() => open(left[0].id)}>
                  Valider les fiches restantes ({left.length})
                </button>
              )}
              <button
                className="primary"
                disabled={!ready}
                onClick={() => window.print()}
              >
                <Printer />
                Imprimer / Enregistrer en PDF
              </button>
              <button disabled={!ready} onClick={() => download(selected, s)}>
                <Download />
                CSV
              </button>
            </div>
          </div>
        )}
        <footer>
          HexaSelect · Sauvegarde sur cet appareil uniquement{" "}
          <button
            onClick={() =>
              confirm(
                "Effacer les notes, arbitrages et la sélection de cet appareil ?",
              ) && set(empty)
            }
          >
            Réinitialiser
          </button>
        </footer>
      </main>
      <dialog
        ref={dialog}
        onCancel={(ev) => {
          if (busy) ev.preventDefault();
          else open("");
        }}
      >
        {r && (
          <>
            <div className="heading">
              <b>
                {id} · {r.theme}
              </b>
              <div className="actions">
                {mark(r)}
                <button
                  disabled={busy}
                  aria-label="Fermer"
                  className="icon"
                  onClick={() => open("")}
                >
                  <X />
                </button>
              </div>
            </div>
            <div className="grid pad">
              <div>
                {panel(r)}
                {pairs
                  .filter((p) => p.a === r || p.b === r)
                  .map((p) => (
                    <button
                      disabled={busy}
                      key={p.key}
                      onClick={() => nav(1, p.key)}
                    >
                      <Copy /> Comparer avec {(p.a === r ? p.b : p.a).id}
                    </button>
                  ))}
                <details>
                  <summary>Grille et priorités supposées</summary>
                  <p>
                    Quatre critères de même poids. 1 faible, 3 moyen, 5 fort.{" "}
                    {priorities}.
                  </p>
                </details>
                {__LIVE__ && (
                  <button disabled={busy} onClick={groq}>
                    {busy ? "Analyse…" : "Demander un avis Groq"}
                  </button>
                )}
                {msg && <p>{msg}</p>}
              </div>
              <fieldset disabled={busy}>
                <h2>
                  <Sparkles />{" "}
                  {e.groq
                    ? "Avis Groq"
                    : r.seed
                      ? "Proposition simulée"
                      : "Saisie manuelle"}{" "}
                  · {sum(e)}/20
                </h2>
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
                {base && (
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
            </div>
            <div className="bottom">
              <span>{e.valid ? "Évaluation validée" : "À valider"}</span>
              <button
                className="primary"
                disabled={busy || !schema.safeParse(e).success}
                onClick={validate}
              >
                <Check />
                Valider et continuer
              </button>
            </div>
          </>
        )}
      </dialog>
      {page === 2 && ready && (
        <div className="report">
          <h1>Hexavia · Sélection du jury 2026</h1>
          <p>
            {new Date().toLocaleDateString("fr-FR")} · {selected.length} idées
            sur {items.length} · Budget connu{" "}
            {money(selected.reduce((a, t) => a + (t.cost ?? 0), 0))} ·{" "}
            {selected.filter((t) => t.cost === null).length} budget(s) à
            préciser
          </p>
          <p>Quatre critères de même poids, chacun noté de 1 à 5.</p>
          {selected.map((t, i) => (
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
                    {l} {get(t).scores[j]}/5
                  </b>{" "}
                  — {get(t).reasons[j]}
                </p>
              ))}
            </article>
          ))}
        </div>
      )}
    </>
  );
}
