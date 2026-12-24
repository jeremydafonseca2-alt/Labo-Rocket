/* Retour de la page d'accord de Nolio : on transmet le code au serveur, qui le range pour le coach */
(async () => {
  const $ = id => document.getElementById(id);
  const fin = (texte) => { $("etat").textContent = texte; $("actions").hidden = false; };
  const q = new URLSearchParams(location.search);
  const code = q.get("code"), state = q.get("state"), refus = q.get("error");
  history.replaceState(null, "", location.pathname); // le code ne reste pas dans l'adresse
  if (refus) return fin("Connexion annulée sur Nolio. Tu peux recommencer depuis l'Espace coach.");
  if (!code || !state) return fin("Il manque la réponse de Nolio. Recommence depuis « Connecter Nolio ».");
  let cfg = null;
  try { const r = await fetch("/api/config"); if (r.ok) cfg = await r.json(); } catch {}
  if (!cfg?.supabaseUrl || !window.supabase) return fin("Le site n'est pas encore prêt.");
  const sb = window.supabase.createClient(cfg.supabaseUrl, cfg.supabaseAnonKey, { auth: { flowType: "implicit", persistSession: true, autoRefreshToken: true } });
  const { data: { session } } = await sb.auth.getSession();
  if (!session) return fin("Connecte-toi d'abord sur le labo avec ton adresse de coach, puis recommence.");
  try {
    const r = await fetch("/api/nolio-echange", {
      method: "POST",
      headers: { "content-type": "application/json", authorization: "Bearer " + session.access_token },
      body: JSON.stringify({ code, state })
    });
    const j = await r.json().catch(() => null);
    if (!r.ok) return fin(j?.error || "La connexion n'a pas abouti. Recommence depuis l'Espace coach.");
    const lit = j?.nolio?.mcp?.ok || j?.nolio?.api?.ok;
    fin(lit ? "Nolio est relié. Retour à l'Espace coach…" : "Nolio est relié, mais ne répond pas encore. Retourne à l'Espace coach et réessaie dans un instant.");
    if (lit) setTimeout(() => location.replace("/#coach"), 1500);
  } catch {
    fin("La connexion n'a pas abouti. Recommence depuis l'Espace coach.");
  }
})();
