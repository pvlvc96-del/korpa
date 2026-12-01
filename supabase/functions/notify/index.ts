// Supabase Edge Function: "notify"
// Šalje push obaveštenje svim OSTALIM članovima liste (ili i sebi, ako je include_self = true – za probu).
//
// Potrebni Secrets (Edge Functions → Secrets):
//   VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY, VAPID_SUBJECT (npr. mailto:tvoj@email.com)
// SUPABASE_URL i SUPABASE_SERVICE_ROLE_KEY Supabase dodaje sam.

import { createClient } from "npm:@supabase/supabase-js@2";
import webpush from "npm:web-push@3.6.7";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (obj: unknown, status = 200) =>
  new Response(JSON.stringify(obj), { status, headers: { ...cors, "Content-Type": "application/json" } });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });

  try {
    const token = (req.headers.get("Authorization") ?? "").replace(/^Bearer\s+/i, "");
    if (!token) return json({ error: "Nema tokena" }, 401);

    const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
      auth: { persistSession: false },
    });

    // Ko šalje?
    const { data: userData, error: userErr } = await admin.auth.getUser(token);
    const user = userData?.user;
    if (userErr || !user) return json({ error: "Neispravna prijava" }, 401);

    const { list_id, title, body, include_self } = await req.json();
    if (!list_id || !title) return json({ error: "Nedostaju podaci" }, 400);

    // Da li je pošiljalac član liste?
    const { data: me } = await admin.from("members").select("user_id")
      .eq("list_id", list_id).eq("user_id", user.id).maybeSingle();
    if (!me) return json({ error: "Niste član liste" }, 403);

    // Kome šaljemo
    const { data: mems } = await admin.from("members").select("user_id").eq("list_id", list_id);
    const ids = (mems ?? []).map((m) => m.user_id).filter((id) => include_self || id !== user.id);
    if (!ids.length) return json({ sent: 0 });

    const { data: subs } = await admin.from("push_subs").select("*").in("user_id", ids);
    if (!subs?.length) return json({ sent: 0, note: "Niko nema uključena obaveštenja" });

    webpush.setVapidDetails(
      Deno.env.get("VAPID_SUBJECT") ?? "mailto:admin@example.com",
      Deno.env.get("VAPID_PUBLIC_KEY")!,
      Deno.env.get("VAPID_PRIVATE_KEY")!,
    );

    const payload = JSON.stringify({ title, body: body ?? "", url: "./", list_id });
    let sent = 0;
    const dead: string[] = [];

    await Promise.all(subs.map(async (s) => {
      try {
        await webpush.sendNotification(
          { endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } },
          payload,
          { TTL: 60 * 60 * 6, urgency: "high" },
        );
        sent++;
      } catch (e) {
        const code = (e as { statusCode?: number }).statusCode;
        if (code === 404 || code === 410) dead.push(s.endpoint); // uređaj više ne postoji
        else console.error("push greška", code, (e as Error).message);
      }
    }));

    if (dead.length) await admin.from("push_subs").delete().in("endpoint", dead);
    return json({ sent, removed: dead.length });
  } catch (e) {
    console.error(e);
    return json({ error: (e as Error).message }, 500);
  }
});
