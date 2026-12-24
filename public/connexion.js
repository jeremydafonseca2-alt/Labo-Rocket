/* Connexion par e-mail, accord sur les données, puis branchement du labo sur la base.
   Le labo (index.html) attend window.claude : on lui donne la base, le compte et Nolio (coach seulement). */
(() => {
  if (window.claude) return; // la mise à jour de nuit a déjà tout branché

  const app = document.getElementById("app");
  const $ = id => document.getElementById(id);
  const esc = v => String(v ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const titre = (t, s) => { $("title").textContent = t; $("sub").textContent = s || ""; };
  const VERSION_ACCORD = "accord-1+cgu-1"; // accord sur les données v1 et conditions d'utilisation v1

  async function demarrer() {
    let cfg = null;
    try { const r = await fetch("/api/config"); if (r.ok) cfg = await r.json(); } catch {}
    pied(null, "", false);
    if (!cfg?.supabaseUrl || !window.supabase) {
      titre("Labo Rocket", "Bientôt ouvert");
      app.innerHTML = '<div class="state">Le site n\'est pas encore prêt. Reviens un peu plus tard.</div>';
      return;
    }
    const sb = window.supabase.createClient(cfg.supabaseUrl, cfg.supabaseAnonKey, {
      auth: { flowType: "implicit", persistSession: true, autoRefreshToken: true, detectSessionInUrl: true }
    });
    // Lien expiré ou déjà utilisé : Supabase le dit dans l'adresse
    const h = new URLSearchParams(location.hash.slice(1));
    const erreurLien = h.get("error_description") || h.get("error") || "";
    if (erreurLien) history.replaceState(null, "", location.pathname);

    const { data: { session } } = await sb.auth.getSession();
    if (!session) return ecranConnexion(sb, erreurLien ? "Ce lien ne marche plus (il sert une seule fois et expire au bout d'une heure). Demande-en un nouveau." : "");

    const email = String(session.user.email || "").toLowerCase();
    const { data: coach } = await sb.rpc("est_coach");
    pied(sb, email, !!coach);
    if (!coach) {
      const { data: accord, error } = await sb.from("consentements").select("email").eq("email", email).maybeSingle();
      if (error) { titre("Ton labo", ""); app.innerHTML = '<div class="state"><p>Ton labo n\'a pas pu être chargé.</p><button class="btn" onclick="location.reload()">Réessayer</button></div>'; return; }
      if (!accord) await ecranAccord(sb, email);
    }
    brancher(sb, email, !!coach);
  }

  /* ---------- écran de connexion ---------- */
  function ecranConnexion(sb, alerte) {
    titre("Ton labo running & Hyrox", "Réservé aux athlètes de Rocket Riviera");
    app.innerHTML = `<section class="accueil connexion">
      <h2>Connecte-toi</h2>
      <p class="lead">Tape ton adresse e-mail, celle que ton coach connaît. Tu reçois un lien : touche-le et ton labo s'ouvre. Pas de mot de passe.</p>
      ${alerte ? `<p class="alerte" role="alert">${esc(alerte)}</p>` : ""}
      <form id="f-mail" class="formulaire" novalidate>
        <label for="mail">Ton adresse e-mail</label>
        <input id="mail" type="email" inputmode="email" autocomplete="email" autocapitalize="off" spellcheck="false" required>
        <button class="btn" id="envoyer">Recevoir mon lien</button>
        <p class="note" id="m-msg" role="status"></p>
      </form>
      <div id="etape2" hidden>
        <div class="card"><h3>Regarde tes e-mails</h3><p id="envoye"></p>
        <p class="note">Rien reçu après une minute ? Regarde dans les courriers indésirables. Toujours rien : vérifie avec ton coach qu'il a bien relié cette adresse.</p></div>
        <details class="code-mail"><summary>Ton e-mail contient un code à chiffres ?</summary>
          <form id="f-code" class="formulaire" novalidate>
            <label for="code">Code reçu</label>
            <input id="code" inputmode="numeric" autocomplete="one-time-code" maxlength="10">
            <button class="btn">Valider</button>
            <p class="note" id="c-msg" role="status"></p>
          </form>
        </details>
        <button class="btn ghost" id="autre">Changer d'adresse</button>
      </div>
    </section>
    <section class="accueil"><h2>Qui voit tes données</h2><p>Toi et ton coach, personne d'autre. <a href="/confidentialite.html">Tout savoir sur tes données</a>.</p></section>`;
    let adresse = "";
    $("f-mail").addEventListener("submit", async e => {
      e.preventDefault();
      adresse = $("mail").value.trim().toLowerCase();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(adresse)) { $("m-msg").textContent = "Vérifie ton adresse e-mail."; $("mail").focus(); return; }
      $("envoyer").disabled = true; $("m-msg").textContent = "Envoi…";
      const { error } = await sb.auth.signInWithOtp({ email: adresse, options: { emailRedirectTo: location.origin + "/", shouldCreateUser: true } });
      $("envoyer").disabled = false;
      // Adresse non inscrite : on répond comme pour une adresse inscrite, pour ne pas révéler qui l'est
      const refusee = error && (error.status === 403 || /non inscrite/i.test(error.message || ""));
      if (error && !refusee) {
        $("m-msg").textContent = error.status === 429 ? "Trop de demandes d'un coup. Attends une minute puis réessaie." : "L'envoi n'a pas marché. Réessaie dans un instant.";
        return;
      }
      $("f-mail").hidden = true; $("etape2").hidden = false;
      $("envoye").textContent = "Si ton coach a relié " + adresse + ", un lien de connexion vient d'y partir. Ouvre-le sur cet appareil.";
    });
    $("autre").addEventListener("click", () => { $("etape2").hidden = true; $("f-mail").hidden = false; $("m-msg").textContent = ""; $("mail").focus(); });
    $("f-code").addEventListener("submit", async e => {
      e.preventDefault();
      const token = $("code").value.replace(/\s/g, "");
      if (!/^\d{6,10}$/.test(token)) { $("c-msg").textContent = "Le code fait 6 chiffres ou plus."; return; }
      $("c-msg").textContent = "Vérification…";
      const { error } = await sb.auth.verifyOtp({ email: adresse, token, type: "email" });
      if (error) { $("c-msg").textContent = "Ce code ne marche pas ou a expiré. Redemande un lien."; return; }
      location.replace("/");
    });
  }

  /* ---------- accord sur les données ---------- */
  function ecranAccord(sb, email) {
    titre("Avant d'ouvrir ton labo", email);
    app.innerHTML = `<section class="accueil accord">
      <h2>Ton accord</h2>
      <p>Ton labo affiche tes données d'entraînement venues de Nolio : séances, allures, fréquence cardiaque, variabilité cardiaque (VFC), records et résultats de course.</p>
      <p>La fréquence cardiaque et la VFC sont des données de santé : il nous faut ton accord pour les afficher. Seuls toi et ton coach voyez ton labo.</p>
      <p>Tu peux retirer ton accord quand tu veux, depuis la page « Tes données » : ton labo est alors effacé.</p>
      <label class="case"><input type="checkbox" id="ok-accord"> <span>J'accepte que mes données d'entraînement, y compris ma fréquence cardiaque et ma VFC, soient affichées dans mon labo, pour moi et mon coach. (<a href="/confidentialite.html">Tout savoir sur tes données</a>)</span></label>
      <label class="case"><input type="checkbox" id="ok-cgu"> <span>J'ai lu et j'accepte les <a href="/cgu.html">conditions d'utilisation</a> du site.</span></label>
      <button class="btn" id="ouvrir" disabled>Ouvrir mon labo</button>
      <p class="note" id="a-msg" role="status"></p>
    </section>`;
    const verifierCases = () => { $("ouvrir").disabled = !($("ok-accord").checked && $("ok-cgu").checked); };
    $("ok-accord").addEventListener("change", verifierCases);
    $("ok-cgu").addEventListener("change", verifierCases);
    return new Promise(fini => {
      $("ouvrir").addEventListener("click", async () => {
        $("ouvrir").disabled = true; $("a-msg").textContent = "Enregistrement…";
        const { error } = await sb.from("consentements").upsert({ email, version: VERSION_ACCORD });
        if (error) { $("ouvrir").disabled = false; $("a-msg").textContent = "Ça n'a pas marché. Réessaie."; return; }
        app.innerHTML = '<div class="state">Chargement…</div>';
        fini();
      });
    });
  }

  /* ---------- pied de page : liens légaux, puis compte une fois connecté ---------- */
  function pied(sb, email, coach) {
    let f = document.querySelector("footer.pied");
    if (!f) {
      f = document.createElement("footer");
      f.className = "pied";
      document.body.appendChild(f);
    }
    const compte = email ? `<span>Connecté : ${esc(email)}${coach ? " (coach)" : ""}</span>` : "";
    f.innerHTML = `<div class="wrap">${compte}
      <a href="/confidentialite.html">Tes données</a>
      <a href="/mentions-legales.html">Mentions légales</a>
      <a href="/cgu.html">Conditions d'utilisation</a>
      ${email ? '<button class="lien" id="sortir">Se déconnecter</button>' : ""}</div>`;
    if (email) $("sortir").addEventListener("click", async () => { await sb.auth.signOut(); location.replace("/"); });
  }

  /* ---------- branchement du labo ---------- */
  function brancher(sb, email, coach) {
    const LABOS = new Set(["labs", "labrun", "labhx"]);
    const coupe = chemin => {
      const i = chemin.indexOf("/");
      if (i < 1 || chemin.indexOf("/", i + 1) !== -1) throw new Error("Chemin invalide : " + chemin);
      return [chemin.slice(0, i), chemin.slice(i + 1)];
    };
    const verifier = ({ error }) => { if (error) throw new Error(error.message || "Base indisponible"); };
    const db = {
      doc(chemin) {
        const [collection, id] = coupe(chemin);
        return {
          id,
          async get() {
            const r = await sb.from("docs").select("data").eq("collection", collection).eq("id", id).maybeSingle();
            verifier(r);
            return { exists: !!r.data, id, data: () => r.data?.data };
          },
          async set(data) {
            verifier(await sb.from("docs").upsert({ collection, id, data, updated_at: new Date().toISOString() }));
          },
          async delete() {
            verifier(await sb.from("docs").delete().eq("collection", collection).eq("id", id));
          }
        };
      },
      collection(collection) {
        return {
          async get() {
            if (collection === "consentements") {
              const r = await sb.from("consentements").select("email,accepte_le"); verifier(r);
              return { docs: (r.data || []).map(x => ({ id: x.email, data: () => ({ accepte_le: x.accepte_le }) })) };
            }
            // Un athlète ne lit que son labo : la base le garantit, la page ne demande rien d'autre
            if (!coach && !LABOS.has(collection) && collection !== "ref") return { docs: [] };
            const r = await sb.from("docs").select("id,data").eq("collection", collection); verifier(r);
            return { docs: (r.data || []).map(x => ({ id: x.id, data: () => x.data })) };
          }
        };
      }
    };
    const user = { id: async () => email, isOwner: async () => coach, canEdit: async () => coach };
    const mcp = {
      async callTool(_serveur, tool, input) {
        const { data: { session } } = await sb.auth.getSession();
        try {
          const r = await fetch("/api/nolio", {
            method: "POST",
            headers: { "content-type": "application/json", authorization: "Bearer " + (session?.access_token || "") },
            body: JSON.stringify({ tool, input })
          });
          const j = await r.json().catch(() => null);
          return j?.payload ? j : { payload: { ok: false, status: r.status } };
        } catch { return { payload: { ok: false, status: 503 } }; }
      }
    };
    // Appels au serveur du site avec la connexion du coach (connexion Nolio, état)
    if (coach) window.laboAPI = async (chemin, corps) => {
      const { data: { session } } = await sb.auth.getSession();
      const r = await fetch(chemin, {
        method: corps ? "POST" : "GET",
        headers: { authorization: "Bearer " + (session?.access_token || ""), ...(corps ? { "content-type": "application/json" } : {}) },
        body: corps ? JSON.stringify(corps) : undefined
      });
      const j = await r.json().catch(() => null);
      return j || { error: "Réponse illisible (" + r.status + ")" };
    };
    window.claude = { use: async quoi => quoi === "db" ? db : quoi === "user" ? user : quoi === "mcp" ? (coach ? mcp : null) : null };
    dispatchEvent(new Event("labo:pret"));
  }

  demarrer().catch(err => {
    console.error(err);
    titre("Labo Rocket", "");
    app.innerHTML = '<div class="state"><p>Le site n\'a pas pu démarrer.</p><button class="btn" onclick="location.reload()">Réessayer</button></div>';
  });
})();
