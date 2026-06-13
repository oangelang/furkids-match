import { createClient } from "npm:@supabase/supabase-js@2";
import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors';

const supabase = createClient(
  Deno.env.get("SUPABASE_URL")!,
  Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
);

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  try {
    const { email, origin } = await req.json();
    const e = String(email ?? "").trim().toLowerCase();
    if (!e || !/.+@.+\..+/.test(e)) {
      return new Response(JSON.stringify({ error: "Valid email required" }), {
        status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Rate-limit: one link per email per 60s
    const { data: existing } = await supabase
      .from("adopter_profiles")
      .select("email, resume_token, last_link_sent_at")
      .eq("email", e)
      .maybeSingle();

    if (!existing) {
      return new Response(JSON.stringify({ ok: true }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (existing.last_link_sent_at) {
      const ageMs = Date.now() - new Date(existing.last_link_sent_at).getTime();
      if (ageMs < 60_000) {
        return new Response(JSON.stringify({ ok: true, throttled: true }), {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
    }

    const link = `${origin || ""}/resume?token=${existing.resume_token}`;

    // Send via Lovable transactional email
    const sendRes = await fetch(
      `${Deno.env.get("SUPABASE_URL")}/functions/v1/send-transactional-email`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")}`,
        },
        body: JSON.stringify({
          to: e,
          subject: "Your Pawmance profile — pick up where you left off",
          html: `
            <div style="font-family:system-ui,-apple-system,Arial,sans-serif;max-width:520px;margin:0 auto;padding:24px;">
              <h1 style="font-size:22px;margin:0 0 12px;">Welcome back 🐾</h1>
              <p style="color:#475569;line-height:1.5;">Tap the button to load your saved adopter profile on this device. The link expires the next time you request a new one.</p>
              <p style="text-align:center;margin:28px 0;">
                <a href="${link}" style="background:#0f172a;color:#fff;padding:14px 28px;border-radius:999px;text-decoration:none;font-weight:bold;display:inline-block;">Load my profile</a>
              </p>
              <p style="color:#94a3b8;font-size:12px;">If you didn't ask for this, you can ignore this email — your profile stays private.</p>
            </div>
          `,
        }),
      },
    );

    if (!sendRes.ok) {
      const t = await sendRes.text();
      console.error("send-transactional-email failed", t);
    }

    await supabase
      .from("adopter_profiles")
      .update({ last_link_sent_at: new Date().toISOString() })
      .eq("email", e);

    return new Response(JSON.stringify({ ok: true }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (err) {
    return new Response(JSON.stringify({ error: (err as Error).message }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});