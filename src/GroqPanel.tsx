import { useState, useEffect } from "react";
import { Sparkles, LoaderCircle, Check } from "lucide-react";
import {
  evaluationInput,
  type Idea,
  labels,
  schema,
  sum,
  type Review,
  type Edit,
} from "./domain";
type Status = {
  configured: boolean;
  model: string;
  wait: number;
  used: number;
  limit: number;
  error?: string;
  review?: Review;
  cached?: boolean;
};
const errors: Record<string, string> = {
  tooLong:
    "Fiche trop longue pour un avis en ligne. La notation manuelle reste disponible.",
  rate: "Quota de l’IA atteint. La simulation reste disponible.",
  wait: "Une demande est déjà en cours ou trop récente.",
  key: "Service d’IA indisponible. La simulation reste disponible.",
  missing: "Avis indisponible pour cette idée.",
  limit: "Limite locale atteinte pour cette session.",
  unavailable: "Avis indisponible. Vos modifications sont conservées.",
};
export function GroqPanel({
  idea,
  cached,
  remember,
  current,
  busy,
  setBusy,
  apply,
}: {
  idea: Idea;
  cached?: Review;
  remember: (v: Review) => void;
  current: Edit;
  busy: boolean;
  setBusy: (v: boolean) => void;
  apply: (review: Edit) => void;
}) {
  const [status, setStatus] = useState<Status>();
  const [error, setError] = useState("");
  const [proposal, setProposal] = useState<Review | undefined>(
    current.groq ?? cached,
  );
  const [prior, setPrior] = useState<Edit>();
  const [wait, setWait] = useState(0);
  useEffect(() => {
    if (!wait) return;
    const timer = setTimeout(() => setWait((t) => Math.max(0, t - 1)), 1000);
    return () => clearTimeout(timer);
  }, [wait]);
  async function request(action: "status" | "evaluate", signal?: AbortSignal) {
    if (action !== "status") setBusy(true);
    setError("");
    try {
      if (!["127.0.0.1", "localhost"].includes(location.hostname))
        throw Error();
      const res = await fetch("/api/groq/" + action, {
        method: "POST",
        signal,
        redirect: "error",
        body:
          action === "evaluate"
            ? JSON.stringify(evaluationInput(idea))
            : undefined,
        headers: {
          "x-hexaselect": "1",
          "Content-Type": "application/json",
        },
      });
      const data: Status = await res.json();
      if (signal?.aborted) return;
      setStatus(data);
      setWait(data.wait);
      if (!res.ok || data.error)
        setError(errors[data.error || "unavailable"] || errors.unavailable);
      else if (data.review) {
        const result = schema.parse(data.review);
        setProposal(result);
        remember(result);
      }
    } catch {
      if (!signal?.aborted) setError(errors.unavailable);
    } finally {
      if (action !== "status") setBusy(false);
    }
  }
  useEffect(() => {
    const controller = new AbortController();
    if (!current.groq && !cached) void request("status", controller.signal);
    return () => controller.abort();
  }, [idea.id]);
  const applied = proposal && proposal === current.groq;
  return (
    <div className="aiPanel">
      <div className="aiTop">
        <Sparkles />
        Avis de l’IA{" "}
        {status && (
          <small title="Compteur du serveur local, indépendant du quota du compte">
            {status.used} / {status.limit} appels locaux
          </small>
        )}
      </div>
      {status?.configured && (
        <>
          {!proposal && (
            <>
              <p>
                Seuls le titre, le texte, le thème, le budget et les bénéfices
                seront transmis au service d’IA à votre demande.
              </p>
              <button
                disabled={busy || wait > 0 || status.used >= status.limit}
                onClick={() => request("evaluate")}
              >
                {busy ? (
                  <>
                    <LoaderCircle className="spin" />
                    Analyse…
                  </>
                ) : wait ? (
                  "Disponible dans " + wait + " s"
                ) : status.used >= status.limit ? (
                  "Plafond local atteint"
                ) : (
                  "Demander un avis de l’IA"
                )}
              </button>
            </>
          )}
        </>
      )}
      {error && <p role="alert">{error}</p>}
      {proposal && (
        <div className="comparison">
          <b>
            Avis de l’IA · {sum(proposal)}/20{" "}
            {status?.cached || cached ? " · en cache" : ""}
          </b>
          {labels.map((l, i) => (
            <details key={l}>
              <summary>
                {l} · {current.scores[i]} → {proposal.scores[i]}
              </summary>
              <p>{proposal.reasons[i]}</p>
            </details>
          ))}
          {!applied ? (
            <>
              <p>
                Comparez votre note à la suggestion. L’appliquer remplace les
                quatre notes et les justifications.
              </p>
              <button
                className="primary"
                onClick={() => {
                  setPrior(current);
                  apply({
                    ...current,
                    ...proposal,
                    groq: proposal,
                    valid: false,
                  });
                }}
              >
                Appliquer cet avis
              </button>
            </>
          ) : (
            <p>
              <Check /> Avis appliqué · modifiable
            </p>
          )}
          {prior && applied && (
            <button
              onClick={() => {
                apply(prior);
                setPrior(undefined);
              }}
            >
              Annuler le remplacement
            </button>
          )}
        </div>
      )}
    </div>
  );
}
