import { it, expect, vi } from "vitest";
import { quota } from "../server/groq";
import Groq from "groq-sdk";
const result = { scores: [3, 4, 5, 3], reasons: ["a", "b", "c", "d"] };
it("limite le débit, évite les appels concurrents et réutilise les textes identiques", async () => {
  let time = 0;
  const gate = quota(() => time);
  const call = vi.fn(async () => result);
  const first = gate.evaluate("a", call);
  expect(await gate.evaluate("b", call)).toEqual({ error: "wait" });
  await first;
  expect(await gate.evaluate("a", call)).toMatchObject({ cached: true });
  time = 19000;
  expect(await gate.evaluate("b", call)).toEqual({ error: "wait" });
  time = 20000;
  expect(await gate.evaluate("b", call)).toMatchObject({ cached: false });
  expect(call).toHaveBeenCalledTimes(2);
});
it("respecte retry-after sans relance automatique", async () => {
  const gate = quota(() => 0);
  const fail = vi.fn(async () => {
    throw new Groq.APIError(429, {}, "rate", { "retry-after": "87" });
  });
  expect(await gate.evaluate("test", fail)).toEqual({ error: "rate" });
  expect(gate.status().wait).toBe(87);
  expect(fail).toHaveBeenCalledTimes(1);
});
it("bloque la 81e requête et conserve les avis en cache", async () => {
  let time = 0;
  const gate = quota(() => time);
  const call = vi.fn(async () => result);
  for (let i = 0; i < 80; i++) {
    await gate.evaluate(String(i), call);
    time += 21000;
  }
  expect(await gate.evaluate("extra", call)).toEqual({ error: "limit" });
  expect(await gate.evaluate("1", call)).toMatchObject({ cached: true });
  expect(call).toHaveBeenCalledTimes(80);
  time = 3600000;
  expect(await gate.evaluate("extra", call)).toMatchObject({ cached: false });
});
it("écarte une réponse invalide", async () => {
  const gate = quota(() => 0);
  expect(
    await gate.evaluate("a", async () => ({ ...result, scores: [6] })),
  ).toEqual({ error: "unavailable" });
});

it("relance réellement la détection après le délai, sans reprendre un résultat en cache", async () => {
  let time = 0;
  const gate = quota(() => time);
  const call = vi.fn(async () => result);
  await gate.run("duplicates", call, false);
  expect(await gate.run("duplicates", call, false)).toEqual({ error: "wait" });
  time = 20000;
  expect(await gate.run("duplicates", call, false)).toMatchObject({
    cached: false,
  });
  expect(call).toHaveBeenCalledTimes(2);
});
