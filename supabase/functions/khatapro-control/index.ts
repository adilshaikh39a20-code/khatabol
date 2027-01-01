import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";
import { constantTimeEqual, isValidInstallationId, parseJsonBody } from "./security.mjs";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Content-Type": "application/json",
};
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: cors });
const hex = (bytes: ArrayBuffer) => Array.from(new Uint8Array(bytes), b => b.toString(16).padStart(2, "0")).join("");
const sha256 = async (value: string) => hex(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value)));

const url = Deno.env.get("SUPABASE_URL")!;
const secretKeys = Deno.env.get("SUPABASE_SECRET_KEYS");
const secret = secretKeys ? (JSON.parse(secretKeys).default || Object.values(JSON.parse(secretKeys))[0]) : Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
if (!url || !secret) throw new Error("Supabase server credentials unavailable");
const db = createClient(url, secret, { auth: { persistSession: false, autoRefreshToken: false } });

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  const urlObj = new URL(req.url);
  const action = urlObj.searchParams.get("action") || "";
  try {
    if (req.method === "GET" && action === "config") {
      const { data, error } = await db.from("app_config").select("config,updated_at").eq("id", true).single();
      if (error) throw error;
      return json({ config: data.config, updatedAt: data.updated_at });
    }

    if (req.method === "POST" && action === "heartbeat") {
      const parsed = await parseJsonBody(req);
      if (!parsed.ok) return json({ error: parsed.error }, parsed.status);
      const body = parsed.value;
      const installId = String(body.installationId || "");
      const version = String(body.appVersion || "unknown").slice(0, 32);
      if (!isValidInstallationId(installId)) return json({ error: "invalid_installation_id" }, 400);
      const installHash = await sha256(installId);
      const { error } = await db.from("app_installs").upsert({
        install_hash: installHash,
        last_seen: new Date().toISOString(),
        app_version: version,
      }, { onConflict: "install_hash" });
      if (error) throw error;
      return json({ ok: true });
    }

    if (action === "owner") {
      const bearer = (req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "");
      if (bearer.length < 40) return json({ error: "unauthorized" }, 401);
      const suppliedHash = await sha256(bearer);
      const { data: access, error: accessError } = await db.from("owner_access").select("token_hash").eq("id", true).single();
      if (accessError || !access || !constantTimeEqual(suppliedHash, access.token_hash)) return json({ error: "unauthorized" }, 401);

      if (req.method === "GET") {
        const istDate = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
        const todayStart = new Date(istDate + "T00:00:00+05:30").toISOString();
        const [{ count: total, error: totalError }, { count: activeToday, error: todayError }, { count: active7d, error: activeError }, { data: versions, error: versionsError }, { data: configRow, error: configError }] = await Promise.all([
          db.from("app_installs").select("install_hash", { count: "exact", head: true }),
          db.from("app_installs").select("install_hash", { count: "exact", head: true }).gte("last_seen", todayStart),
          db.from("app_installs").select("install_hash", { count: "exact", head: true }).gte("last_seen", new Date(Date.now() - 7 * 86400000).toISOString()),
          db.from("app_installs").select("app_version"),
          db.from("app_config").select("config,updated_at").eq("id", true).single(),
        ]);
        if (totalError || todayError || activeError || versionsError || configError) throw totalError || todayError || activeError || versionsError || configError;
        const versionCounts = (versions || []).reduce((out: Record<string, number>, row: { app_version: string }) => { const v = row.app_version || "unknown"; out[v] = (out[v] || 0) + 1; return out; }, {});
        return json({ totalUsers: total || 0, activeUsersToday: activeToday || 0, activeUsers7d: active7d || 0, versionCounts, config: configRow.config, updatedAt: configRow.updated_at });
      }

      if (req.method === "POST") {
        const parsed = await parseJsonBody(req);
        if (!parsed.ok) return json({ error: parsed.error }, parsed.status);
        const body = parsed.value;
        if (body.action === "rotateToken") {
          const newToken = crypto.randomUUID() + crypto.randomUUID();
          const { error } = await db.from("owner_access").update({ token_hash: await sha256(newToken), created_at: new Date().toISOString() }).eq("id", true);
          if (error) throw error;
          return json({ ok: true, token: newToken });
        }
        const c = body.config || {};
        if (typeof c.upiId !== "string" || c.upiId.length > 120 ||
            typeof c.upiName !== "string" || c.upiName.length > 100 ||
            typeof c.adEnabled !== "boolean" ||
            (c.adImage !== undefined && (typeof c.adImage !== "string" || c.adImage.length > 1000)) ||
            (c.homeAdActive !== undefined && typeof c.homeAdActive !== "boolean") ||
            (c.homeAdText !== undefined && (typeof c.homeAdText !== "string" || c.homeAdText.length > 300)) ||
            (c.homeAdLink !== undefined && (typeof c.homeAdLink !== "string" || c.homeAdLink.length > 1000)) ||
            (c.homeAdImage !== undefined && (typeof c.homeAdImage !== "string" || c.homeAdImage.length > 1000)) ||
            !Array.isArray(c.deals) || c.deals.length > 30 || c.deals.some((d: unknown) => !d || typeof d !== "object" || Array.isArray(d)) ||
            typeof c.notice !== "string" || c.notice.length > 1000) {
          return json({ error: "invalid_config" }, 400);
        }
        const deals = c.deals.map((d: Record<string, unknown>) => ({
          id: String(d.id || crypto.randomUUID()).slice(0, 64),
          title: String(d.title || "").slice(0, 100),
          description: String(d.description || "").slice(0, 180),
          url: String(d.url || "").slice(0, 1000),
          icon: String(d.icon || "🛍️").slice(0, 8),
          price: String(d.price || "").slice(0, 60),
          image: String(d.image || "").slice(0, 1000),
          topPick: !!d.topPick,
          visible: d.visible !== false,
        })).filter((d: { title: string; url: string }) => d.title && /^https:\/\//i.test(d.url));
        const config = {
          upiId: c.upiId.trim(), upiName: c.upiName.trim(), tipLink: String(c.tipLink || "").slice(0, 1000),
          adEnabled: c.adEnabled, adText: String(c.adText || "").slice(0, 300), adLink: String(c.adLink || "").slice(0, 1000),
          adImage: String(c.adImage || "").trim().slice(0, 1000),
          homeAdActive: !!c.homeAdActive, homeAdText: String(c.homeAdText || "").trim().slice(0, 300),
          homeAdLink: String(c.homeAdLink || "").trim().slice(0, 1000), homeAdImage: String(c.homeAdImage || "").trim().slice(0, 1000),
          deals, notice: c.notice.trim(), noticeActive: !!c.noticeActive,
        };
        const { error } = await db.from("app_config").upsert({ id: true, config, updated_at: new Date().toISOString() }, { onConflict: "id" });
        if (error) throw error;
        return json({ ok: true, config });
      }
    }
    return json({ error: "not_found" }, 404);
  } catch (error) {
    console.error("khatapro-control error", error);
    return json({ error: "server_error" }, 500);
  }
});