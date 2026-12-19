import { DuplicatePanel } from "./duplicates/DuplicatePanel";
import { proposedPairs } from "./duplicates/analysis";
import { useMemo } from "react";
import { Importer } from "./campaign/Importer";
import {
  storageKey,
  loadBook,
  aiHistory,
  type Book,
} from "./campaign/campaign";
import { ScoreGrid } from "./evaluation/ScoreGrid";
import { JuryReport } from "./jury/JuryReport";
import { total, signature } from "./domain";
import "./campaign/campaign.css";
import { JuryBuilder } from "./jury/JuryBuilder";
import { Explore, JuryInsights } from "./components/Explore";
import { GroqPanel } from "./evaluation/GroqPanel";
import "./styles/features.css";
import { useNotice, Progress, RankedRow } from "./components/Feedback";
import {
  ChevronLeft,
  Bookmark,
  Copy,
  ChevronRight,
  CircleCheck,
  ListFilter,
  SearchX,
  CloudOff,
  HardDrive,
} from "lucide-react";
import { download, canPublish } from "./jury/report";
import { useEffect, useState, useRef } from "react";
import {
  Search,
  ArrowRight,
  X,
  Printer,
  Check,
  ArrowUp,
  ArrowDown,
  Download,
} from "lucide-react";
import {
  schema,
  sum,
  labels,
  priorities,
  parse,
  review,
  pairKey,
  empty,
  clean,
  money,
  type State,
  type Idea,
  type Edit,
} from "./domain";
import csv from "./data/ideas.csv?raw";
import "@fontsource-variable/dm-sans";
import { Identity, CampaignArt } from "./components/Identity";
import "./styles/style.css";
import { juryEligible, normalizeJury } from "./domain";
declare const __LIVE__: boolean;
const demo = parse(csv);
const key =
  "hexa-v1-" +
  Array.from(csv).reduce((a, b) => (Math.imul(a, 31) + b.charCodeAt(0)) | 0, 0);
const pages = ["Idées", "Doublons", "Sélection jury"];
const blank = ["", "", "", ""];
export function App() {
  const [book, setBook] = useState(() => loadBook(demo, key));
  const [revision, refresh] = useState(0);
  return (
    <CampaignView
      key={revision}
      book={book}
      switchTo={(value) => {
        setBook(value);
        refresh((n) => n + 1);
      }}
    />
  );
}
function CampaignView({
  book,
  switchTo,
}: {
  book: Book;
  switchTo: (b: Book) => void;
}) {
  const campaign = book.campaigns[book.active];
  const items = campaign.items;
  const [s, setState] = useState<State>(() =>
    normalizeJury(items, campaign.state),
  );
  function set(update: State | ((old: State) => State)) {
    setState((old) =>
      normalizeJury(items, typeof update === "function" ? update(old) : update),
    );
  }
  const [campaignRevision, resetCampaignView] = useState(0);
  const [limit, more] = useState(50);
  const pairs = proposedPairs(items, s);
  const byId = useMemo(() => new Map(items.map((r) => [r.id, r])), [items]);
  const find = (id: string) => byId.get(id)!;
  const groups = useMemo(
    () =>
      Object.fromEntries(
        ["theme", "direction", "site"].map((k) => [
          k,
          [
            ...new Set(
              items.map((r) => r[k as "theme" | "direction" | "site"]),
            ),
          ].sort(),
        ]),
      ),
    [items],
  );
  const choices = (k: string) => groups[k];
  const currentBook = useMemo(
    () => ({
      ...book,
      campaigns: book.campaigns.map((c, i) =>
        i === book.active ? { ...c, state: s } : c,
      ),
    }),
    [book, s],
  );
  const history = useMemo(() => aiHistory(items, s.edits), [items, s.edits]);
  function activate(value: Book) {
    try {
      window.localStorage.setItem(storageKey, JSON.stringify(value));
      switchTo(value);
      return true;
    } catch {
      fail(true);
      return false;
    }
  }
  const [failed, fail] = useState(false),
    [page, go] = useState(0),
    [id, open] = useState(""),
    [q, search] = useState(""),
    [filters, filter] = useState(blank),
    [sort, order] = useState("Dépôt"),
    [pair, focus] = useState(""),
    [busy, wait] = useState(false);
  const { feedback, notify, dismiss } = useNotice();
  const searchBox = useRef<HTMLInputElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    try {
      window.localStorage.setItem(storageKey, JSON.stringify(currentBook));
      fail(false);
    } catch {
      fail(true);
    }
  }, [currentBook]);
  useEffect(() => {
    if (id) {
      if (!dialog.current?.open) dialog.current?.showModal();
      if (dialog.current) dialog.current.scrollTop = 0;
      heading.current?.focus({ preventScroll: true });
    } else if (dialog.current?.open) dialog.current.close();
  }, [id]);
  useEffect(() => {
    function shortcut(ev: KeyboardEvent) {
      if (
        id ||
        page ||
        ev.ctrlKey ||
        ev.metaKey ||
        ev.altKey ||
        ev.key !== "/" ||
        ev.target instanceof HTMLInputElement ||
        ev.target instanceof HTMLSelectElement
      )
        return;
      ev.preventDefault();
      searchBox.current?.focus();
    }
    window.addEventListener("keydown", shortcut);
    return () => window.removeEventListener("keydown", shortcut);
  }, [id, page]);
  const get = (r: Idea) => review(r, s),
    pending = pairs.filter((p) => !s.decisions[p.key]),
    selected = s.jury.map(find);
  const excludedIds = new Set(Object.values(s.decisions));
  const excluded = (r: Idea) => excludedIds.has(r.id);
  const status = (r: Idea) =>
    excluded(r)
      ? "Doublon"
      : get(r).rejected
        ? "Non validée"
        : get(r).valid
          ? "Validée"
          : "À évaluer";
  const needsReview = (r: Idea) => status(r) === "À évaluer";
  const conflictingPair = pending.find(
      (p) => selected.includes(p.a) && selected.includes(p.b),
    ),
    conflict = !!conflictingPair,
    ready = canPublish(selected, s, conflict);
  const rows = items
    .filter(
      (r) =>
        r.id === id ||
        (clean([r.titre, r.description, r.id].join(" ")).includes(
          clean(q.trim()),
        ) &&
          [r.direction, r.theme, r.site, status(r)].every(
            (v, i) => !filters[i] || filters[i] === v,
          )),
    )
    .sort((a, b) =>
      sort === "Note"
        ? (total(get(b)) ?? -1) - (total(get(a)) ?? -1)
        : sort === "Budget"
          ? (b.cost ?? -1) - (a.cost ?? -1)
          : a.date.localeCompare(b.date),
    );
  const nav = (i: number, k = "") => {
    open("");
    dismiss();
    go(i);
    focus(k);
    window.scrollTo(0, 0);
  };
  function apply(message: string, patch: Partial<State>) {
    const prior = s;
    set({ ...s, ...patch });
    notify(message, () =>
      set((current) => ({
        ...current,
        ...Object.fromEntries(
          Object.keys(patch).map((k) => [k, prior[k as keyof State]]),
        ),
      })),
    );
  }
  const filtered = filters.some(Boolean) || !!q.trim();
  function resetCampaign() {
    if (
      !window.confirm(
        "Réinitialiser la campagne « " +
          campaign.name +
          " » ?\n\nLes notes, les avis IA, les décisions sur les doublons et la sélection du jury seront effacés. Toutes les idées repasseront à « À évaluer ».\n\nLes fiches importées et les autres campagnes seront conservées.",
      )
    )
      return;
    const previous = s;
    nav(0);
    clearFilters();
    order("Dépôt");
    more(50);
    resetCampaignView((n) => n + 1);
    set(empty);
    notify("Campagne réinitialisée", () => set(previous));
  }
  const resetButton = (
    <button type="button" className="resetCampaign" onClick={resetCampaign}>
      Réinitialiser la campagne
    </button>
  );
  function clearFilters() {
    search("");
    filter(blank);
  }
  function showList() {
    clearFilters();
    list.current?.scrollIntoView?.({ block: "start" });
    searchBox.current?.focus({ preventScroll: true });
  }
  const source = (ids: string[]) =>
    Object.fromEntries(
      ids.map((k) => [k, s.origins?.[k] ?? { type: "manual" as const }]),
    );
  const jury = (ids: string[]) => {
    dismiss();
    set({ ...s, jury: ids });
  };
  function toggle(r: Idea) {
    if (!juryEligible(r, s)) return;
    const remove = selected.includes(r);
    if (remove && id && page === 2) open("");
    apply(
      r.id + (remove ? " retirée de la sélection" : " ajoutée à la sélection"),
      {
        jury: remove ? s.jury.filter((x) => x !== r.id) : s.jury.concat(r.id),
        origins: source(
          remove ? s.jury.filter((x) => x !== r.id) : s.jury.concat(r.id),
        ),
      },
    );
  }
  const save = (i: string, e: Edit) =>
    set((old) => ({ ...old, edits: { ...old.edits, [i]: e } }));
  const r = find(id),
    e = r && get(r);
  const change = (patch: Partial<Edit>) => {
    dismiss();
    save(id, { ...e, ...patch, valid: false, rejected: false });
  };
  const visible = page === 2 ? selected : rows;
  const pool = id && !visible.includes(r) ? [r] : visible;
  const idx = pool.indexOf(r);
  const validInput = e && schema.safeParse(e).success;
  const nextReview = [
    ...pool.slice(idx + 1),
    ...pool.slice(0, Math.max(0, idx)),
  ].find((t) => t !== r && needsReview(t));
  function decide(valid: boolean) {
    if (busy || excluded(r) || (valid && !validInput)) return;
    save(id, {
      ...e,
      valid,
      rejected: !valid,
      changed: false,
      checkedAt: new Date().toISOString(),
    });
    notify(
      id +
        (valid ? " validée" : " non validée") +
        (completed + 1 === eligible.length ? " · Revue terminée" : ""),
    );
    open(nextReview?.id || "");
  }
  function mark(t: Idea) {
    if (!juryEligible(t, s)) return null;
    return (
      <button
        className="bookmark juryAction"
        aria-pressed={selected.includes(t)}
        title={
          selected.includes(t)
            ? "Retirer de la sélection"
            : "Ajouter à la sélection du jury"
        }
        aria-label={
          (selected.includes(t) ? "Retirer du jury " : "Ajouter au jury ") +
          t.id
        }
        disabled={busy}
        onClick={() => toggle(t)}
      >
        {selected.includes(t) ? "Retirer du jury" : "Ajouter au jury"}
      </button>
    );
  }
  function entry(t: Idea) {
    const a = get(t);
    return (
      <tr
        key={t.id}
        className={selected.includes(t) ? "picked" : ""}
        onClick={(ev) => {
          if (
            !(ev.target as Element).closest("button") &&
            !window.getSelection()?.toString()
          )
            open(t.id);
        }}
      >
        <td>
          <button
            className="title"
            aria-label={"Ouvrir " + t.id + " · " + t.titre}
            onClick={() => open(t.id)}
          >
            <strong>{t.titre}</strong>
            <small>
              {t.id} <i /> {t.site} <i />{" "}
              {t.date
                ? t.date.split("-").reverse().join("/")
                : "Date non précisée"}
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
          <b>{total(a) ?? "—"}</b>
          <small> /20</small>
        </td>
        <td>
          <span
            title={
              a.checkedAt
                ? "Validation du " +
                  new Date(a.checkedAt).toLocaleString("fr-FR")
                : undefined
            }
            className={
              "status " +
              (excluded(t)
                ? "gray"
                : a.rejected
                  ? "rejected"
                  : a.valid
                    ? "done"
                    : "")
            }
          >
            {status(t)}
          </span>
        </td>
        <td>{mark(t)}</td>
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
  const next = rows.find(needsReview);
  const eligible = items.filter((t) => !excluded(t));
  const validated = eligible.filter((t) => juryEligible(t, s));
  const reviewed = validated.length;
  const completed = eligible.filter((t) => !needsReview(t)).length;
  const remaining = items.find(needsReview);
  function continueReview() {
    if (!remaining) return;
    clearFilters();
    nav(0);
    open(remaining.id);
  }
  const clearInstead = filtered && !next && completed < eligible.length;
  return (
    <>
      <header>
        <div className="wrap bar">
          <Identity />
          <nav aria-label="Navigation principale">
            {pages.map((label, i) => (
              <button
                key={i}
                aria-current={page === i ? "page" : undefined}
                className={page === i ? "active" : ""}
                onClick={() => nav(i)}
              >
                {label}
                {i > 0 && <em>{i === 1 ? pending.length : selected.length}</em>}
              </button>
            ))}
          </nav>
        </div>
      </header>
      {!id && feedback}
      <main className="wrap" key={page + "-" + campaignRevision}>
        <div className={page === 2 ? "hero juryHero" : "hero"}>
          <CampaignArt />
          <div>
            <small>
              {campaign.name} <i /> Campagne
            </small>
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
                  "Notez chaque idée ou demandez un avis IA. Seules les idées validées peuvent être présentées au jury.",
                  "Comparez les propositions proches et choisissez les fiches à conserver.",
                  "Validez les idées dans l’onglet Idées, puis choisissez celles à présenter au jury.",
                ][page]
              }
            </p>
          </div>
          {!page ? (
            <button
              onClick={() =>
                clearInstead ? showList() : next ? open(next.id) : nav(2)
              }
            >
              {next
                ? (completed ? "Continuer" : "Commencer") + " l’évaluation"
                : clearInstead
                  ? "Afficher toutes les idées"
                  : "Voir la sélection"}
              <ArrowRight />
            </button>
          ) : null}
          {(page !== 2 || reviewed > 0) && (page !== 1 || pairs.length > 0) && (
            <Progress
              label={
                page === 0
                  ? "Idées examinées"
                  : page === 1
                    ? "Paires examinées"
                    : "Idées retenues"
              }
              count={
                page === 0
                  ? completed
                  : page === 1
                    ? pairs.length - pending.length
                    : selected.length
              }
              total={
                page === 0
                  ? eligible.length
                  : page === 1
                    ? pairs.length
                    : Math.max(selected.length, Math.min(8, reviewed))
              }
            />
          )}
        </div>
        {failed && (
          <p role="alert">Sauvegarde indisponible sur cet appareil.</p>
        )}
        {!page && (
          <>
            <Importer book={currentBook} switchTo={activate}>
              {resetButton}
            </Importer>
            <Explore
              items={items}
              get={get}
              filters={filters}
              choose={(i, v) =>
                filter(filters.map((f, j) => (i === j ? v : f)))
              }
            />
            <div className="card ideaList" ref={list}>
              <div className="heading">
                <h2>
                  Les idées{" "}
                  <em aria-live="polite">
                    {rows.length}
                    {filtered ? " / " + items.length : ""}
                  </em>
                </h2>
                <div className="ideaControls">
                  <label className="sort">
                    Trier par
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
              </div>
              <div className="filters">
                <label>
                  <Search />
                  <input
                    type="search"
                    aria-label="Rechercher une idée"
                    aria-keyshortcuts="/"
                    ref={searchBox}
                    placeholder="Rechercher une idée…"
                    value={q}
                    onChange={(ev) => search(ev.target.value)}
                  />
                  {!q && <kbd aria-hidden="true">/</kbd>}
                </label>
                {[
                  choices("direction"),
                  choices("theme"),
                  choices("site"),
                  ["À évaluer", "Validée", "Non validée", "Doublon"],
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
              </div>
              {filtered && rows.length > 0 && (
                <div className="chips">
                  <ListFilter />
                  {filters.map(
                    (v, i) =>
                      v && (
                        <button
                          key={i}
                          onClick={() =>
                            filter(filters.map((f, j) => (j === i ? "" : f)))
                          }
                        >
                          {v}
                          <X />
                        </button>
                      ),
                  )}
                  <button className="clear" onClick={clearFilters}>
                    Tout effacer
                  </button>
                </div>
              )}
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
                        "Jury",
                      ].map((h, i) => (
                        <th key={i}>{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>{rows.slice(0, limit).map(entry)}</tbody>
                </table>
              </div>
              {rows.length > limit && (
                <button
                  className="moreRows"
                  onClick={() => more((n) => n + 50)}
                >
                  Afficher la suite ({rows.length - limit} restantes)
                </button>
              )}
              {!rows.length && (
                <div className="empty">
                  <SearchX />
                  <h3>Aucune idée trouvée</h3>
                  <p>Essayez un autre mot ou retirez un filtre.</p>
                  <button onClick={clearFilters}>Effacer les filtres</button>
                </div>
              )}
            </div>
          </>
        )}
        {page === 1 && selected.length > 0 && (
          <button className="backJury" onClick={() => nav(2)}>
            Retour à ma sélection <ArrowRight />
          </button>
        )}
        {page === 1 && (
          <DuplicatePanel
            live={__LIVE__}
            items={items}
            index={s.scanIndex ?? 0}
            add={(a, b) => {
              const key = pairKey(
                items[Math.min(a, b)].id,
                items[Math.max(a, b)].id,
              );
              focus(key);
              set((old) => ({
                ...old,
                decisions: {
                  ...old.decisions,
                  [key]: old.decisions[key] ?? "",
                },
              }));
            }}
            save={(opinions) =>
              set((old) => ({
                ...old,
                scanIndex: (old.scanIndex ?? 0) + 1,
                scanOpinions: { ...opinions, ...old.scanOpinions },
              }))
            }
          />
        )}
        {page === 1 && !pairs.length && !!s.scanIndex && (
          <p className="card pad">
            Aucun rapprochement proposé pour les fiches analysées.
          </p>
        )}
        {page === 1 &&
          [...pairs]
            .sort(
              (a, b) =>
                Number(b.key === pair) - Number(a.key === pair) ||
                (s.scanOpinions?.[b.key]?.score ?? 0) -
                  (s.scanOpinions?.[a.key]?.score ?? 0),
            )
            .map(({ a, b, key: k }) => {
              const decision = s.decisions[k];
              const opinion = s.scanOpinions?.[k];
              return (
                <article className="card pad" key={k}>
                  <h2>
                    {a.id} et {b.id}{" "}
                    <em>{decision ? "Décision enregistrée" : "À examiner"}</em>
                  </h2>
                  {opinion && (
                    <div
                      className={
                        "pairOpinion " +
                        (opinion.score >= 85 ? "probable" : "similar")
                      }
                    >
                      <strong>
                        {opinion.score} % de similarité ·{" "}
                        {__LIVE__ ? "Estimation IA" : "Simulation"}
                      </strong>
                      <meter
                        aria-label="Similarité estimée"
                        min={0}
                        max={100}
                        value={opinion.score}
                      />
                      {opinion.reason}
                    </div>
                  )}
                  <div className="grid">
                    {panel(a)}
                    {panel(b)}
                  </div>
                  <div className="actions">
                    {[b.id, a.id, "both", ""].map((v, i) => (
                      <button
                        className={decision === v ? "primary" : ""}
                        key={i}
                        aria-pressed={decision === v}
                        disabled={!v && !decision}
                        onClick={() =>
                          apply(
                            v === "both"
                              ? "Les deux idées sont conservées"
                              : v
                                ? v + " écartée du classement"
                                : "Paire à réexaminer",
                            {
                              decisions: { ...s.decisions, [k]: v },
                              jury: s.jury.filter((x) => x !== v),
                              origins: source(s.jury.filter((x) => x !== v)),
                            },
                          )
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
          <>
            <section className="card pad juryStart">
              <div>
                <h2>
                  {reviewed === 0
                    ? "Aucune idée validée pour le moment"
                    : reviewed === 1
                      ? "1 idée validée disponible"
                      : reviewed + " idées validées disponibles"}
                </h2>
                <p>
                  {!reviewed
                    ? "Ouvrez une fiche, vérifiez les quatre notes et leurs justifications, puis appuyez sur « Valider »."
                    : reviewed < 8
                      ? "Vous pouvez déjà préparer le dossier avec " +
                        (reviewed === 1
                          ? "cette idée."
                          : "ces idées. Inutile d’attendre d’en avoir huit.")
                      : "Visez huit idées. Vous pouvez en présenter moins."}
                </p>
              </div>
              {remaining && (
                <button
                  className={reviewed ? "" : "primary"}
                  onClick={continueReview}
                >
                  {reviewed
                    ? "Évaluer d’autres idées"
                    : "Commencer l’évaluation"}
                  <ArrowRight />
                </button>
              )}
            </section>
            {reviewed > 0 && (
              <>
                <JuryBuilder
                  items={validated}
                  state={s}
                  toggle={toggle}
                  open={open}
                  accept={(picks, type, priority) =>
                    apply("Liste mise à jour · " + picks.length + " idées", {
                      jury: picks.map((p) => p.id),
                      origins: Object.fromEntries(
                        picks.map((p) => [
                          p.id,
                          { type, priority, reason: p.reason },
                        ]),
                      ),
                    })
                  }
                />
                <div className="card pad" id="juryList">
                  <div className="juryHeading">
                    <h2>
                      Ma sélection <em>{selected.length}</em>
                    </h2>
                    {selected.length > 0 && (
                      <button
                        onClick={() =>
                          apply("Liste vidée", { jury: [], origins: {} })
                        }
                      >
                        Vider la liste
                      </button>
                    )}
                  </div>
                  {selected.length > 0 && (
                    <>
                      <p>
                        Budget connu{" "}
                        {money(selected.reduce((a, t) => a + (t.cost ?? 0), 0))}{" "}
                        · {selected.filter((t) => t.cost === null).length}{" "}
                        montant(s) à préciser
                      </p>
                      <p className="tip">
                        Ouvrez un titre pour vérifier la fiche. Utilisez les
                        flèches pour changer l’ordre de présentation.
                      </p>
                    </>
                  )}
                  <div
                    className={"guide " + (ready ? "success" : "")}
                    role="status"
                  >
                    {ready ? <CircleCheck /> : <Bookmark />}
                    {!selected.length
                      ? "Choisissez une méthode ci-dessus pour préparer votre sélection."
                      : ready
                        ? "Dossier prêt. Vous pouvez imprimer ou télécharger la sélection."
                        : "Deux idées retenues se ressemblent. Comparez-les avant l’export."}
                  </div>
                  {selected.length > 0 && (
                    <JuryInsights selected={selected} get={get} />
                  )}
                  {selected.map((t, i) => (
                    <RankedRow position={i} key={t.id}>
                      <b>{i + 1}</b>
                      <button className="title" onClick={() => open(t.id)}>
                        {t.titre}
                        <small>
                          {status(t)} · {money(t.cost)} ·{" "}
                          {s.origins?.[t.id]?.type === "ai"
                            ? "Proposée par l’IA"
                            : s.origins?.[t.id]?.type === "simulation"
                              ? "Simulation"
                              : "Choix manuel"}
                        </small>
                      </button>
                      <b>{sum(get(t)) ? sum(get(t)) + "/20" : "À noter"}</b>
                      {[-1, 1].map((d) => (
                        <button
                          className="icon"
                          key={d}
                          aria-label={(d < 0 ? "Monter " : "Descendre ") + t.id}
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
                      <button
                        className="icon"
                        title="Retirer de ma liste"
                        aria-label={"Retirer de ma liste " + t.id}
                        onClick={() => toggle(t)}
                      >
                        <X />
                      </button>
                    </RankedRow>
                  ))}
                  {selected.some((t) => s.origins?.[t.id]?.reason) && (
                    <details>
                      <summary>
                        Pourquoi ces idées ont-elles été proposées ?
                      </summary>
                      {selected.map((t) => {
                        const source = s.origins?.[t.id];
                        return (
                          source?.reason && (
                            <p key={t.id}>
                              <b>{t.titre}</b> · {source.priority} —{" "}
                              {source.reason}
                            </p>
                          )
                        );
                      })}
                    </details>
                  )}
                  {conflict && (
                    <p>
                      <button onClick={() => nav(1, conflictingPair?.key)}>
                        Résoudre les doublons de la sélection
                      </button>
                    </p>
                  )}
                  {!!selected.length && <h3>Finaliser le dossier</h3>}
                  {!!selected.length && (
                    <div className="actions">
                      <button
                        className="primary"
                        disabled={!ready}
                        onClick={() => window.print()}
                      >
                        <Printer />
                        Imprimer / Enregistrer en PDF
                      </button>
                      <button
                        disabled={!ready}
                        onClick={() => download(selected, s, campaign.name)}
                      >
                        <Download />
                        Télécharger le CSV
                      </button>
                    </div>
                  )}
                </div>
              </>
            )}
          </>
        )}
        <footer>
          <span>
            {failed ? <CloudOff /> : <HardDrive />}{" "}
            {failed
              ? "Sauvegarde indisponible"
              : "Sauvegarde automatique sur cet appareil"}
          </span>
          {page !== 0 && resetButton}
        </footer>
      </main>
      <dialog
        ref={dialog}
        aria-labelledby="review-title"
        onCancel={(ev) => {
          if (busy) ev.preventDefault();
          else open("");
        }}
      >
        {r && (
          <>
            {feedback}
            <div className="heading">
              <h2 id="review-title" tabIndex={-1} ref={heading}>
                {id} · {r.theme}
              </h2>
              <div className="actions">
                <button
                  className="icon"
                  aria-label="Fiche précédente"
                  disabled={busy || idx <= 0}
                  onClick={() => open(pool[idx - 1].id)}
                >
                  <ChevronLeft />
                </button>
                <small>
                  {idx + 1} / {pool.length}
                </small>
                <button
                  className="icon"
                  aria-label="Fiche suivante"
                  disabled={busy || idx < 0 || idx + 1 >= pool.length}
                  onClick={() => open(pool[idx + 1].id)}
                >
                  <ChevronRight />
                </button>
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
            <div className="grid pad" key={id}>
              <div>
                {panel(r)}
                {e.checkedAt && (
                  <p className="tip">
                    {e.rejected
                      ? "Non validée le"
                      : e.valid
                        ? "Validée le"
                        : "Dernière décision le"}{" "}
                    {new Date(e.checkedAt).toLocaleString("fr-FR")}
                  </p>
                )}
                {e.previous && (
                  <details>
                    <summary>Version précédente · {sum(e.previous)}/20</summary>
                    {labels.map((l, i) => (
                      <p key={l}>
                        {l} · {e.previous!.scores[i]}/5 —{" "}
                        {e.previous!.reasons[i]}
                      </p>
                    ))}
                  </details>
                )}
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
                {needsReview(r) &&
                  (__LIVE__ || r.seed || e.suggestion || e.groq) && (
                    <GroqPanel
                      live={__LIVE__}
                      idea={r}
                      cached={history.get(signature(r))}
                      remember={(suggestion) =>
                        save(id, {
                          ...e,
                          suggestion,
                          suggestedAt: new Date().toISOString(),
                        })
                      }
                      current={e}
                      busy={busy}
                      setBusy={wait}
                      apply={(value) => {
                        dismiss();
                        save(id, value);
                      }}
                    />
                  )}
              </div>
              <ScoreGrid
                e={e}
                busy={busy}
                editable={needsReview(r)}
                excluded={excluded(r)}
                change={change}
              />
            </div>
            <div className="bottom">
              <span role="status">
                {failed
                  ? "Sauvegarde indisponible"
                  : excluded(r)
                    ? "Doublon écarté"
                    : e.rejected
                      ? "Non validée"
                      : e.valid
                        ? "Validée"
                        : !validInput
                          ? "Quatre notes et justifications pour valider."
                          : "À évaluer"}
              </span>
              {excluded(r) ? (
                <button onClick={() => nav(1)}>Revoir les doublons</button>
              ) : e.valid || e.rejected ? (
                <button
                  onClick={() => {
                    if (
                      selected.includes(r) &&
                      !window.confirm(
                        "Modifier cette évaluation retirera l’idée du jury. Après validation, vous pourrez l’ajouter à nouveau. Continuer ?",
                      )
                    )
                      return;
                    change({});
                  }}
                >
                  {e.rejected
                    ? "Modifier la décision"
                    : "Modifier l’évaluation"}
                </button>
              ) : (
                <div className="decisionActions">
                  <button
                    className="rejectIdea"
                    disabled={busy}
                    onClick={() => decide(false)}
                  >
                    Non validée
                  </button>
                  <button
                    className="primary"
                    disabled={busy || !validInput}
                    onClick={() => decide(true)}
                  >
                    <Check />
                    {nextReview
                      ? "Valider et continuer"
                      : "Valider et terminer"}
                  </button>
                </div>
              )}
            </div>
          </>
        )}
      </dialog>
      {page === 2 && ready && (
        <JuryReport
          name={campaign.name}
          count={items.length}
          selected={selected}
          get={get}
        />
      )}
    </>
  );
}
