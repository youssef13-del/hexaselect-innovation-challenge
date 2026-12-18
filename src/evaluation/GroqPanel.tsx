import { useState, useEffect, useRef } from "react";
import { Sparkles, LoaderCircle, Check } from "lucide-react";
import {
  evaluationInput,
  type Idea,
  labels,
  schema,
  sum,
  type Review,
  type Edit,
} from "../domain";
type Status = {
  configured: boolean;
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
  client_limit: "Limite horaire atteinte. Vous pouvez noter manuellement.",
  rate: "Quota de l’IA atteint. Vous pouvez noter manuellement.",
  wait: "Une demande est déjà en cours ou trop récente.",
  key: "Service d’IA indisponible. Vous pouvez noter manuellement.",
  missing: "Avis indisponible pour cette idée.",
  limit: "Limite locale atteinte pour cette session.",
  unavailable: "Avis indisponible. Vos modifications sont conservées.",
};
export function GroqPanel({
  live = true,
  idea,
  cached,
  remember,
  current,
  busy,
  setBusy,
  apply,
}: {
  live?: boolean;
  idea: Idea;
  cached?: Review;
  remember: (v: Review) => void;
  current: Edit;
  busy: boolean;
  setBusy: (v: boolean) => void;
  apply: (review: Edit) => void;
}) {
  const statusCheck = useRef<AbortController | null>(null);
  const [status, setStatus] = useState<Status>();
  const [error, setError] = useState("");
  const [proposal, setProposal] = useState<Review | undefined>(
    current.groq ??
      current.suggestion ??
      cached ??
      (!live ? current.simulated : undefined),
  );
  const [prior, setPrior] = useState<Edit>();
  const [wait, setWait] = useState(0);
  useEffect(() => {
    if (!wait) return;
    const timer = setTimeout(() => setWait((t) => Math.max(0, t - 1)), 1000);
    return () => clearTimeout(timer);
  }, [wait]);
  async function request(action: "status" | "evaluate", signal?: AbortSignal) {
    if (action === "evaluate") {
      statusCheck.current?.abort();
      setBusy(true);
    }
    setError("");
    try {
      const res = await fetch("/api/groq/" + action, {
        method: "POST",
        signal: signal ?? AbortSignal.timeout(35000),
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
      setWait(data.wait ?? 0);
      if (!res.ok || data.error)
        setError(errors[data.error || "unavailable"] || errors.unavailable);
      else if (action === "evaluate") {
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
    statusCheck.current = controller;
    if (live && !proposal) void request("status", controller.signal);
    return () => controller.abort();
  }, [idea.id, live]);
  const simulation = !live && !current.groq && !current.suggestion && !cached;
  const applied =
    proposal &&
    proposal.scores.every(
      (n, i) =>
        current.scores[i] === n && current.reasons[i] === proposal.reasons[i],
    ) &&
    (simulation ? current.simulated : current.groq);

  return (
    <div className="aiPanel">
      <div className="aiTop">
        <Sparkles />
        Avis de l’IA {simulation && <small>Simulation</small>}
      </div>
      {!proposal && (
        <>
          <p>
            {simulation
              ? "Proposition simulée pour cette fiche de démonstration."
              : "Le clic transmet le titre, le texte, le thème, le budget et les bénéfices au service IA."}
          </p>
          <button
            className="primary"
            disabled={
              busy ||
              wait > 0 ||
              (live && !!status && status.used >= status.limit)
            }
            onClick={() => {
              if (simulation && idea.seed) setProposal(idea.seed);
              else if (live) void request("evaluate");
            }}
          >
            {busy ? (
              <>
                <LoaderCircle className="spin" /> Analyse…
              </>
            ) : wait ? (
              "Disponible dans " + wait + " s"
            ) : (
              "Générer une évaluation IA"
            )}
          </button>
          {live &&
            !error &&
            status &&
            (!status.configured || status.used >= status.limit) && (
              <p>Service indisponible. Vous pouvez noter manuellement.</p>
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
                {l} · {current.scores[i] || "–"} → {proposal.scores[i]}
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
                    ...(simulation
                      ? { simulated: proposal }
                      : { groq: proposal }),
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
