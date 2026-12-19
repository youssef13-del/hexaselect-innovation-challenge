import type { IncomingMessage, ServerResponse } from "node:http";
import type { Connect } from "vite";
import { groqRoute } from "../../server/groq.js";

type ClientWindow = { startedAt: number; count: number };
const clientWindows = new Map<string, ClientWindow>();
const windowMs = 60 * 60 * 1000;
const clientLimit = 40;
let app: Connect.NextHandleFunction | undefined;
let appKey = "";
let appOrigin = "";

function configuredOrigin() {
  const value =
    process.env.APP_ORIGIN ||
    (process.env.VERCEL_PROJECT_PRODUCTION_URL
      ? "https://" + process.env.VERCEL_PROJECT_PRODUCTION_URL
      : "");
  try {
    return new URL(value).origin;
  } catch {
    return "";
  }
}
function json(res: ServerResponse, status: number, body: object) {
  res.statusCode = status;
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.end(JSON.stringify(body));
}
function ipOf(req: IncomingMessage) {
  const real = req.headers["x-real-ip"];
  if (typeof real === "string" && real.trim()) return real.trim();
  const forwarded = req.headers["x-forwarded-for"];
  return (
    (Array.isArray(forwarded) ? forwarded[0] : forwarded)
      ?.split(",")[0]
      ?.trim() || "unknown"
  );
}
function takeSlot(ip: string) {
  const now = Date.now();
  for (const [key, value] of clientWindows)
    if (now - value.startedAt >= windowMs) clientWindows.delete(key);
  let value = clientWindows.get(ip);
  if (!value || now - value.startedAt >= windowMs) {
    value = { startedAt: now, count: 0 };
    clientWindows.set(ip, value);
  }
  if (value.count >= clientLimit)
    return Math.ceil((windowMs - (now - value.startedAt)) / 1000);
  value.count++;
  return 0;
}

export default async function handler(
  req: IncomingMessage,
  res: ServerResponse,
) {
  const key = process.env.GROQ_API_KEY?.trim() || "";
  const origin = configuredOrigin();
  if (!key || !origin) return json(res, 503, { error: "unavailable" });
  let path: URL;
  try {
    path = new URL(req.url || "/", origin);
  } catch {
    return json(res, 400, { error: "missing" });
  }
  if (
    req.headers.origin !== origin ||
    req.headers.host !== new URL(origin).host
  )
    return json(res, 403, { error: "unavailable" });
  const action = path.pathname.slice("/api/groq/".length);
  if (
    action !== "status" &&
    action !== "evaluate" &&
    action !== "jury" &&
    action !== "duplicates"
  )
    return json(res, 404, { error: "missing" });
  if (action !== "status") {
    const wait = takeSlot(ipOf(req));
    if (wait) return json(res, 429, { error: "client_limit", wait });
  }
  if (!app || appKey !== key || appOrigin !== origin) {
    app = groqRoute(key, process.env.GROQ_MODEL || undefined, {
      allowedOrigin: origin,
    });
    appKey = key;
    appOrigin = origin;
  }
  req.url = "/" + action;
  try {
    await app(req, res, () => {
      if (!res.writableEnded) json(res, 500, { error: "unavailable" });
    });
  } catch {
    if (!res.writableEnded) json(res, 500, { error: "unavailable" });
  }
}
