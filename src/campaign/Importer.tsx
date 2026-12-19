import { useState, useRef, type ChangeEvent, useMemo } from "react";
import { FileUp, Upload, X, Download } from "lucide-react";
import { parse, empty, type Idea } from "../domain";
import { merge, type Book } from "./campaign";

export function Importer({
  book,
  switchTo,
  children,
}: {
  children: React.ReactNode;
  book: Book;
  switchTo: (book: Book) => boolean;
}) {
  const current = book.campaigns[book.active];
  const ref = useRef<HTMLDialogElement>(null);
  const [file, setFile] = useState<Idea[]>([]);
  const [error, setError] = useState("");
  const [name, setName] = useState("");
  const [update, setUpdate] = useState(true);
  const [loading, setLoading] = useState(false);
  const preview = useMemo(() => merge(current, file), [current, file]);
  async function read(ev: ChangeEvent<HTMLInputElement>) {
    const selected = ev.target.files?.[0];
    if (!selected) return;
    ev.target.value = "";
    setLoading(true);
    setError("");
    setFile([]);
    try {
      const buffer = await selected.arrayBuffer();
      let text: string;
      try {
        text = new TextDecoder("utf-8", { fatal: true }).decode(buffer);
      } catch {
        text = new TextDecoder("windows-1252").decode(buffer);
      }
      const rows = parse(text).map((row) => ({ ...row, seed: undefined }));
      setName(selected.name.replace(/\.csv$/i, ""));
      setFile(rows);
    } catch (e) {
      setError(
        e instanceof Error ? e.message : "Impossible de lire le fichier.",
      );
    } finally {
      setLoading(false);
    }
  }
  function commit() {
    const campaigns = [...book.campaigns];
    let active = book.active;
    if (update) campaigns[active] = preview.updated;
    else {
      if (
        !name.trim() ||
        campaigns.some(
          (c) => c.name.toLowerCase() === name.trim().toLowerCase(),
        )
      )
        return setError("Choisissez un nom de campagne différent.");
      active = campaigns.length;
      campaigns.push({ name: name.trim(), items: file, state: empty });
    }
    if (switchTo({ campaigns, active })) ref.current?.close();
    else
      setError(
        "Espace de stockage insuffisant. La campagne actuelle reste intacte.",
      );
  }
  return (
    <div className="campaignTools">
      {book.campaigns.length > 1 ? (
        <label>
          Campagne
          <select
            aria-label="Campagne active"
            value={book.active}
            onChange={(ev) =>
              switchTo({ ...book, active: Number(ev.target.value) })
            }
          >
            {book.campaigns.map((c, i) => (
              <option value={i} key={i}>
                {c.name} ({c.items.length})
              </option>
            ))}
          </select>
        </label>
      ) : (
        <strong>
          {current.items.length}{" "}
          {current.items.length === 1 ? "idée déposée" : "idées déposées"}
        </strong>
      )}
      <button
        onClick={() => {
          setFile([]);
          setError("");
          setUpdate(true);
          ref.current?.showModal();
        }}
      >
        <Upload />
        Importer un CSV
      </button>
      {children}
      <dialog className="importDialog" ref={ref} aria-labelledby="import-title">
        <div className="heading">
          <h2 id="import-title">Importer des idées</h2>
          <button
            aria-label="Fermer l’import"
            className="icon"
            onClick={() => ref.current?.close()}
          >
            <X />
          </button>
        </div>
        <div className="pad">
          <p>
            Colonnes obligatoires : <b>id, titre, description</b>. Séparateurs
            acceptés : point-virgule, virgule et tabulation. Les colonnes de
            noms et prénoms sont ignorées.
          </p>
          <a
            href={
              "data:text/csv;charset=utf-8," +
              encodeURIComponent(
                "\uFEFFid;titre;description;direction;site;theme;date_depot;benefices_attendus;budget_estime\r\n",
              )
            }
            download="modele-idees.csv"
          >
            <Download /> Télécharger le modèle
          </a>
          <label className="upload">
            <FileUp />
            {loading ? "Lecture en cours…" : "Choisir un fichier CSV"}
            <input
              aria-label="Fichier CSV"
              type="file"
              accept=".csv,text/csv"
              disabled={loading}
              onChange={read}
            />
          </label>
          {file.length > 0 && (
            <>
              <h3>{file.length} idées lues</h3>
              <label>
                <input
                  type="radio"
                  name="mode"
                  checked={update}
                  onChange={() => {
                    setError("");
                    setUpdate(true);
                  }}
                />{" "}
                Mettre à jour « {current.name} »
              </label>
              <label>
                <input
                  type="radio"
                  name="mode"
                  checked={!update}
                  onChange={() => {
                    setError("");
                    setUpdate(false);
                  }}
                />{" "}
                Créer une campagne indépendante
              </label>
              {update ? (
                <section>
                  <b>
                    {preview.added} nouvelles · {preview.unchanged} inchangées ·{" "}
                    {preview.changed.length} modifiées
                  </b>
                  <p>
                    {preview.kept} validations conservées parmi ces lignes. Les
                    fiches absentes du fichier restent dans la campagne.
                  </p>
                  {!!preview.changed.length && (
                    <p>
                      À revoir : {preview.changed.slice(0, 6).join(", ")}
                      {preview.changed.length > 6 ? "…" : ""}. Les anciennes
                      notes resteront visibles. Ces idées quitteront la
                      sélection du jury.
                    </p>
                  )}
                </section>
              ) : (
                <input
                  aria-label="Nom de la campagne"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              )}
              <p>
                Les données restent dans ce navigateur. L’import ne lance aucun
                appel à l’IA.
              </p>
            </>
          )}
          {error && <p role="alert">{error}</p>}
          <div className="actions">
            <button onClick={() => ref.current?.close()}>Annuler</button>
            <button
              className="primary"
              disabled={loading || !file.length}
              onClick={commit}
            >
              Confirmer l’import
            </button>
          </div>
        </div>
      </dialog>
    </div>
  );
}
