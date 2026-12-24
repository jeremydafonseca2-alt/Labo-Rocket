/* Page « Tes données » : voir et retirer son accord */
(async () => {
  const $ = id => document.getElementById(id);
  let cfg = null;
  try { const r = await fetch("/api/config"); if (r.ok) cfg = await r.json(); } catch {}
  if (!cfg?.supabaseUrl || !window.supabase) return;
  const sb = window.supabase.createClient(cfg.supabaseUrl, cfg.supabaseAnonKey, { auth: { flowType: "implicit", persistSession: true, autoRefreshToken: true } });
  const { data: { session } } = await sb.auth.getSession();
  if (!session) return;
  const email = String(session.user.email || "").toLowerCase();
  const { data: coach } = await sb.rpc("est_coach");
  if (coach) { $("etat").textContent = "Tu es connecté en tant que coach (" + email + ")."; return; }
  const { data: accord } = await sb.from("consentements").select("accepte_le").eq("email", email).maybeSingle();
  if (!accord) { $("etat").textContent = "Connecté : " + email + ". Tu n'as pas donné ton accord : ton labo n'est pas affiché."; return; }
  const le = new Date(accord.accepte_le).toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" });
  $("etat").textContent = "Connecté : " + email + ". Accord donné le " + le + ".";
  $("actions").hidden = false;
  $("retirer").addEventListener("click", () => { $("actions").hidden = true; $("confirmer").hidden = false; $("msg").textContent = "Ton labo sera effacé tout de suite. Tu pourras redonner ton accord plus tard."; });
  $("non").addEventListener("click", () => { $("confirmer").hidden = true; $("actions").hidden = false; $("msg").textContent = ""; });
  $("oui").addEventListener("click", async () => {
    $("oui").disabled = true; $("msg").textContent = "Effacement…";
    const { error } = await sb.from("consentements").delete().eq("email", email);
    if (error) { $("oui").disabled = false; $("msg").textContent = "Ça n'a pas marché. Réessaie ou écris à ton coach."; return; }
    $("confirmer").hidden = true;
    $("etat").textContent = "Accord retiré. Ton labo est effacé. Préviens ton coach si tu veux aussi qu'il ne te relie plus.";
    $("msg").textContent = "";
  });
})();
