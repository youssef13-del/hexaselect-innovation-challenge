// @vitest-environment jsdom
import { expect, it, vi } from "vitest";
import { render, fireEvent, screen, within } from "@testing-library/react";
import { App } from "./App";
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
  fireEvent.change(screen.getByLabelText("Direction"), {
    target: { value: "Maintenance" },
  });
  expect(screen.queryByLabelText("Ouvrir IDEA-002")).toBeNull();
  click("Ouvrir IDEA-001");
  click("Innovation 4");
  click("Valider et continuer");
  view.unmount();
  render(<App />);
  click("Ouvrir IDEA-001");
  expect(within(screen.getByRole("dialog")).getByText(/18\/20/)).toBeTruthy();
  click("Fermer");
  click(/Doublons/);
  click("Garder IDEA-002");
  click(/Sélection jury/);
  click(/Proposer 8/);
  expect(document.querySelectorAll(".line")).toHaveLength(8);
  click(/Valider les fiches/);
  for (let i = 0; i < 8 && document.querySelector("dialog[open]"); i++)
    click("Valider et continuer");
  click(/Imprimer/);
  expect(window.print).toHaveBeenCalled();
  expect(document.querySelectorAll(".report article")).toHaveLength(8);
}, 15000);
