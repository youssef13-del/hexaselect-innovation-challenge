// @vitest-environment jsdom
import { expect, it, vi } from "vitest";
import { render, fireEvent, screen, within } from "@testing-library/react";
import { App } from "../src/App";
it("filtre, édite, recharge, arbitre et prépare le dossier du jury", () => {
  const store = new Map<string, string>();
  Object.defineProperty(window, "localStorage", {
    configurable: true,
    value: {
      getItem: (k: string) => store.get(k),
      setItem: (k: string, v: string) => store.set(k, v),
    },
  });
  window.scrollTo = vi.fn();
  window.print = vi.fn();
  HTMLDialogElement.prototype.showModal = function () {
    this.open = true;
  };
  HTMLDialogElement.prototype.close = function () {
    this.open = false;
  };
  const view = render(<App />);
  const click = (s: string | RegExp) =>
    fireEvent.click(screen.getByRole("button", { name: s }));
  expect(screen.queryByLabelText("Ajouter au jury IDEA-001")).toBeNull();
  click(/Sélection jury/);
  expect(screen.getByText("Aucune idée validée pour le moment")).toBeTruthy();
  expect(screen.queryByText("Choisir manuellement")).toBeNull();
  click("Commencer l’évaluation");
  click("Fermer");
  const input = screen.getByRole("searchbox");
  fireEvent.keyDown(window, { key: "/" });
  expect(document.activeElement).toBe(input);
  fireEvent.change(input, { target: { value: "IDEA-039" } });
  click("Commencer l’évaluation");
  expect(screen.getByRole("dialog").textContent).toContain("IDEA-039");
  click("Générer une évaluation IA");
  click("Appliquer cet avis");
  click("Valider et terminer");
  expect(screen.queryByRole("dialog")).toBeNull();
  click("Afficher toutes les idées");
  fireEvent.change(screen.getByLabelText("Direction"), {
    target: { value: "Maintenance" },
  });
  expect(screen.queryByLabelText(/Ouvrir IDEA-002/)).toBeNull();
  click(/Ouvrir IDEA-001/);
  click("Fiche suivante");
  click("Fiche précédente");
  click("Générer une évaluation IA");
  click("Appliquer cet avis");
  click("Innovation 4");
  click("Valider et continuer");
  view.unmount();
  render(<App />);
  click(/Ouvrir IDEA-001/);
  expect(within(screen.getByRole("dialog")).getByText(/18\/20/)).toBeTruthy();
  expect(
    screen
      .getByRole("button", { name: "Innovation 4" })
      .hasAttribute("disabled") || document.querySelector("fieldset")?.disabled,
  ).toBeTruthy();
  expect(screen.getByText("Modifier l’évaluation")).toBeTruthy();
  click("Fermer");
  click(/Doublons/);
  click(/Analyser les 40 idées/);
  expect(screen.getByText(/100 % de similarité/)).toBeTruthy();
  click("Garder IDEA-002");
  expect(screen.queryByText(/100 % de similarité/)).toBeNull();
  fireEvent.click(
    screen.getAllByRole("button", { name: "Conserver les deux" })[0],
  );
  expect(document.querySelectorAll(".pairOpinion")).toHaveLength(2);
  click("Relancer la détection");
  expect(screen.queryByText(/100 % de similarité/)).toBeNull();
  expect(document.querySelectorAll(".pairOpinion")).toHaveLength(2);
  click("Idées");
  click(/Ouvrir IDEA-014/);
  expect(
    within(screen.getByRole("dialog")).queryByText(/Valider et/),
  ).toBeNull();
  click("Revoir les doublons");
  click(/Sélection jury/);
  click("Sélection avec l’IA");
  click(/Simuler la proposition/);
  expect(document.querySelectorAll(".line")).toHaveLength(0);
  click(/Adopter la sélection/);
  expect(document.querySelectorAll(".line")).toHaveLength(2);
  click(/Imprimer/);
  expect(window.print).toHaveBeenCalled();
  expect(document.querySelectorAll(".report article")).toHaveLength(2);
  fireEvent.click(document.querySelector("#juryList .title")!);
  const confirm = vi
    .spyOn(window, "confirm")
    .mockReturnValueOnce(false)
    .mockReturnValueOnce(true);
  click("Modifier l’évaluation");
  expect(document.querySelectorAll(".line")).toHaveLength(2);
  click("Modifier l’évaluation");
  expect(document.querySelectorAll(".line")).toHaveLength(1);
  click("Valider et terminer");
  expect(document.querySelectorAll(".line")).toHaveLength(1);
  confirm.mockRestore();
}, 15000);

it("distingue une décision négative des fiches en attente après rechargement", () => {
  const store = new Map<string, string>();
  Object.defineProperty(window, "localStorage", {
    configurable: true,
    value: {
      getItem: (k: string) => store.get(k),
      setItem: (k: string, v: string) => store.set(k, v),
    },
  });
  const view = render(<App />);
  const click = (name: string | RegExp) =>
    fireEvent.click(screen.getByRole("button", { name }));
  click(/Ouvrir IDEA-001/);
  click("Non validée");
  expect(document.querySelector("#review-title")?.textContent).toContain(
    "IDEA-002",
  );
  view.unmount();
  render(<App />);
  const filter = screen.getByLabelText("Statut") as HTMLSelectElement;
  expect(filter.options.length).toBe(5);
  fireEvent.change(filter, { target: { value: "Non validée" } });
  expect(document.querySelectorAll("tbody tr")).toHaveLength(1);
  expect(document.querySelector(".status.rejected")?.textContent).toBe(
    "Non validée",
  );
  expect(screen.queryByLabelText("Ajouter au jury IDEA-001")).toBeNull();
  click(/Ouvrir IDEA-001/);
  click("Modifier la décision");
  click("Fermer");
  expect(document.querySelectorAll("tbody tr")).toHaveLength(0);
}, 15000);
