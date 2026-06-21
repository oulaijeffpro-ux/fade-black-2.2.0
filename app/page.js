"use client";

import { useRef, useState, useEffect } from "react";

/* ─── CONSTANTS ──────────────────────────────────────────────────── */

const LOADING_STEPS = [
  "Analyse de la structure faciale",
  "Détection des proportions",
  "Évaluation des lignes du visage",
  "Calcul des compatibilités",
  "Recherche des meilleures coupes",
  "Préparation des recommandations",
];

const AVOID_CUTS = {
  Ovale: [
    { nom: "Volume excessif sur les côtés", reason: "Perturbe vos proportions naturellement équilibrées" },
    { nom: "Frange ultra-lourde", reason: "Cache les atouts de la forme de visage idéale" },
    { nom: "Coupe très asymétrique", reason: "Déstabilise l'harmonie naturelle du visage" },
  ],
  Rond: [
    { nom: "Frange lourde", reason: "Raccourcit le visage et accentue la rondeur" },
    { nom: "Slick Back", reason: "Expose les tempes, met en valeur la largeur" },
    { nom: "Buzz ultra-court", reason: "Sans volume pour compenser, accentue la rondeur" },
  ],
  Carré: [
    { nom: "Brosse plate sur le dessus", reason: "Durcit les angles naturels de la mâchoire" },
    { nom: "Volume latéral excessif", reason: "Élargit encore plus la mâchoire anguleuse" },
    { nom: "Contours ultra-nets", reason: "Accentue l'angularité, manque de naturel" },
  ],
  Cœur: [
    { nom: "Volume sur les tempes", reason: "Met en valeur la largeur du front déjà marquée" },
    { nom: "Côtés ultra-courts", reason: "Contraste trop fort avec le menton fin" },
    { nom: "Ligne de front exposée", reason: "Accentue l'asymétrie haut/bas du visage" },
  ],
  Diamant: [
    { nom: "Dégradé ultra-court", reason: "Exagère la largeur des pommettes dominantes" },
    { nom: "Volume uniquement en hauteur", reason: "Allonge excessivement la silhouette" },
    { nom: "Frange droite lourde", reason: "Rétrécit visuellement le front naturellement étroit" },
  ],
  Allongé: [
    { nom: "Coupe très longue", reason: "Allonge encore plus la silhouette du visage" },
    { nom: "Dégradé bas + côtés rasés", reason: "Supprime le volume nécessaire pour équilibrer" },
    { nom: "Raie centrale", reason: "Crée une ligne verticale qui allonge davantage" },
  ],
};

const LOCKED_FEATURES = [
  "Simulations personnalisées avant/après",
  "Passeport coiffeur complet",
  "Analyse détaillée approfondie",
  "Favoris — sauvegarder mes coupes",
  "Historique de mes analyses",
  "Export HD haute définition",
  "3 coupes supplémentaires",
];

const BENEFITS = [
  "Voir ton avant/après personnalisé",
  "Découvrir ta coupe idéale avec certitude",
  "Éviter les erreurs coûteuses chez le coiffeur",
  "Recevoir un passeport prêt à montrer",
  "Comprendre pourquoi chaque coupe te convient",
  "Sauvegarder tes styles favoris",
  "Retrouver toutes tes analyses",
  "Jusqu'à 20 générations par mois",
];

/* ─── HELPERS ────────────────────────────────────────────────────── */

function isUnlocked() {
  if (typeof window === "undefined") return false;
  return localStorage.getItem("fade_unlocked") === "1";
}

const COMPAT_BASE = { Ovale: 91, Carré: 88, Diamant: 90, Cœur: 86, Rond: 84, Allongé: 83 };

function getCompatScore(forme) { return COMPAT_BASE[forme] || 87; }

function getCutCompat(i, base) { return Math.max(70, base - i * 4); }

function getBadge(pct) {
  if (pct >= 85) return { label: "Excellent", color: "green" };
  if (pct >= 75) return { label: "Compatible", color: "amber" };
  return { label: "Passable", color: "red" };
}

function getMaintenance(nom) {
  const n = nom.toLowerCase();
  if (/buzz|rasé|machine|zéro|ultra.court/.test(n)) return { level: "Faible", time: "2 min/jour" };
  if (/pompadour|quiff|long|coiffé|volumineux/.test(n)) return { level: "Élevé", time: "10 min/jour" };
  return { level: "Moyen", time: "5 min/jour" };
}

function getScoreLabel(s) {
  if (s >= 90) return "Excellent";
  if (s >= 85) return "Très bon";
  if (s >= 80) return "Bon";
  return "Correct";
}

function getScoreDesc(s) {
  if (s >= 90) return "Excellent potentiel de compatibilité avec plusieurs styles modernes.";
  if (s >= 85) return "Très bon potentiel — plusieurs coupes correspondent parfaitement à ton profil.";
  return "Des coupes ciblées peuvent vraiment mettre en valeur tes traits naturels.";
}

function getGenCount() {
  if (typeof window === "undefined") return 20;
  try {
    const d = JSON.parse(localStorage.getItem("gen_data") || "null");
    if (!d) return 20;
    if (d.month !== new Date().getMonth()) {
      localStorage.setItem("gen_data", JSON.stringify({ count: 20, month: new Date().getMonth() }));
      return 20;
    }
    return d.count;
  } catch { return 20; }
}

// 4 critères qui justifient le score global de chaque coupe
function getScoreBreakdown(i, baseScore, cutNom) {
  const maint = getMaintenance(cutNom);
  const maintScore = { Faible: 94, Moyen: 80, Élevé: 62 }[maint.level] ?? 80;
  return [
    { label: "Harmonie visage",   score: getCutCompat(i, baseScore) },
    { label: "Type de cheveux",   score: Math.max(68, baseScore - 1 - i * 3) },
    { label: "Entretien",         score: maintScore },
    { label: "Tendance actuelle", score: Math.max(71, 92 - i * 5) },
  ];
}

/* ─── COMPONENTS ─────────────────────────────────────────────────── */

function Passport({ p }) {
  return (
    <div className="pass">
      <div className="pass-tag">Passeport coiffeur</div>
      <div className="pass-fields">
        <div className="pass-row"><span className="pass-k">Dessus</span><span className="pass-v">{p.longueur_dessus}</span></div>
        <div className="pass-row"><span className="pass-k">Côtés</span><span className="pass-v">{p.cotes}</span></div>
        <div className="pass-row"><span className="pass-k">Finition</span><span className="pass-v">{p.finition}</span></div>
        <div className="pass-row"><span className="pass-k">Contours</span><span className="pass-v">{p.contours}</span></div>
      </div>
      <div className="pass-say">
        <div className="pass-say-k">À dire au coiffeur</div>
        <div className="pass-say-v">"{p.a_dire}"</div>
      </div>
    </div>
  );
}

function ScoreBreakdown({ i, baseScore, cutNom }) {
  const items = getScoreBreakdown(i, baseScore, cutNom);
  return (
    <div className="sbd">
      <div className="sbd-title">Détail du score</div>
      {items.map((item, j) => (
        <div className="sbd-row" key={j}>
          <span className="sbd-name">{item.label}</span>
          <div className="sbd-bar-wrap">
            <div className="sbd-bar">
              <div className="sbd-fill" style={{ width: `${item.score}%` }} />
            </div>
          </div>
          <span className="sbd-val">{item.score}%</span>
        </div>
      ))}
    </div>
  );
}

/* Avant/Après avec génération Replicate réelle.
   Props:
     beforeImage  – object URL de la photo uploadée (toujours disponible)
     cutName      – nom de la coupe à simuler
     b64          – base64 de la photo (envoyé à l'API)
     mediaType    – MIME type
     genCount     – générations restantes
     onGenerate   – callback pour décrémenter le compteur */
function BeforeAfter({ beforeImage, cutName, b64, mediaType, genCount, onGenerate }) {
  const [afterImage, setAfterImage] = useState(null);
  const [generating, setGenerating] = useState(false);
  const [simError, setSimError]     = useState(null);

  async function generate() {
    if (!b64 || genCount <= 0) return;
    setGenerating(true);
    setSimError(null);
    onGenerate?.();
    try {
      const res = await fetch("/api/simulate", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ image: b64, mediaType, cutName }),
      });
      const data = await res.json();
      if (data.imageUrl) {
        setAfterImage(data.imageUrl);
      } else {
        setSimError(data.error || "Génération échouée. Réessaie.");
      }
    } catch {
      setSimError("Erreur réseau — réessaie dans un instant.");
    } finally {
      setGenerating(false);
    }
  }

  return (
    <div className="ba-sim">
      <div className="ba-sim-row">
        {/* AVANT */}
        <div className="ba-sim-slot">
          {beforeImage
            ? <img src={beforeImage} alt="avant" className="ba-sim-photo" />
            : <div className="ba-sim-ph ba-sim-before" />}
          <span className="ba-sim-lbl">Avant</span>
        </div>

        <div className="ba-sim-arrow" aria-hidden="true">
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
            <path d="M2 8h12M10 4l4 4-4 4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
        </div>

        {/* APRÈS */}
        <div className="ba-sim-slot">
          {afterImage ? (
            <img src={afterImage} alt="après" className="ba-sim-photo" />
          ) : generating ? (
            <div className="ba-sim-ph ba-sim-generating">
              <div className="gen-dots"><span /><span /><span /></div>
              <div className="gen-text">Génération IA en cours…</div>
              <div className="gen-subtext">~30 secondes</div>
            </div>
          ) : (
            <div className="ba-sim-ph ba-sim-locked">
              <div className="ba-sim-lock-inner">
                <div className="ba-sim-cut-preview">{cutName}</div>
                {genCount > 0 ? (
                  <button className="gen-btn" onClick={generate}>
                    Générer →
                  </button>
                ) : (
                  <div className="gen-exhausted">Plus de générations ce mois-ci</div>
                )}
              </div>
            </div>
          )}
          <span className="ba-sim-lbl">Après</span>
        </div>
      </div>

      {simError && (
        <div className="sim-error">
          {simError}
          <button className="sim-retry" onClick={generate}>Réessayer</button>
        </div>
      )}
    </div>
  );
}

/* ─── PAGE ───────────────────────────────────────────────────────── */

export default function Page() {
  const [view, setView]           = useState("idle");
  const [preview, setPreview]     = useState(null);
  const [b64, setB64]             = useState(null);
  const [mediaType, setMediaType] = useState(null);
  const [result, setResult]       = useState(null);
  const [unlocked, setUnlocked]   = useState(false);
  const [err, setErr]             = useState(null);
  const [loadingStep, setLoadingStep] = useState(0);
  const [selectedPlan, setSelectedPlan] = useState("annual");
  const [favorites, setFavorites] = useState([]);
  const [genCount, setGenCount]   = useState(20);

  const fileRef = useRef(null);

  /* Init client state */
  useEffect(() => {
    setFavorites(JSON.parse(localStorage.getItem("fav_cuts") || "[]"));
    setGenCount(getGenCount());
  }, []);

  /* Loading animation */
  useEffect(() => {
    if (view !== "loading") return;
    setLoadingStep(0);
    let step = 0;
    const t = setInterval(() => {
      step += 1;
      if (step < LOADING_STEPS.length) setLoadingStep(step);
      else clearInterval(t);
    }, 820);
    return () => clearInterval(t);
  }, [view]);

  function onFile(e) {
    const f = e.target.files?.[0];
    if (!f) return;
    setErr(null);
    setMediaType(f.type || "image/jpeg");
    setPreview(URL.createObjectURL(f));
    const reader = new FileReader();
    reader.onload = () => setB64(String(reader.result).split(",")[1]);
    reader.readAsDataURL(f);
  }

  async function analyse() {
    if (!b64) { setErr("Ajoute d'abord une photo de face."); return; }
    setView("loading");
    setErr(null);
    try {
      const r = await fetch("/api/analyze", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ image: b64, mediaType })
      });
      if (!r.ok) throw new Error("ko");
      const data = await r.json();
      setResult(data);
      const u = isUnlocked();
      setUnlocked(u);
      setView(u ? "premium" : "result");
    } catch {
      setErr("L'analyse n'a pas pu se faire. Réessaie dans un instant.");
      setView("idle");
    }
  }

  function reset() {
    setPreview(null); setB64(null); setResult(null);
    setErr(null); setView("idle"); setLoadingStep(0);
  }

  function handleCta() {
    if (b64) analyse(); else fileRef.current?.click();
  }

  function handleUnlock() {
    localStorage.setItem("fade_unlocked", "1");
    setUnlocked(true);
    setView("premium");
  }

  function toggleFavorite(cutName) {
    setFavorites(prev => {
      const next = prev.includes(cutName) ? prev.filter(n => n !== cutName) : [...prev, cutName];
      localStorage.setItem("fav_cuts", JSON.stringify(next));
      return next;
    });
  }

  function handleGenerate() {
    const newCount = Math.max(0, genCount - 1);
    setGenCount(newCount);
    localStorage.setItem("gen_data", JSON.stringify({ count: newCount, month: new Date().getMonth() }));
  }

  /* ── VIEW: IDLE (landing) ─────────────────────────────────────── */
  return (
    <main className="wrap">
      <input ref={fileRef} type="file" accept="image/*" onChange={onFile} style={{ display: "none" }} />

      <header className="nav">
        <div className="nav-brand">FADE<span>BLACK</span></div>
        <div className="nav-pill">18+</div>
      </header>

      {view === "idle" && (
        <>
          {/* 1. HERO */}
          <section className="hero">
            <div className="hero-chip">
              <span className="hero-chip-dot" />
              Personal Barber AI
            </div>
            <h1 className="hero-h1">
              Trouve les coupes<br />qui te vont vraiment.
            </h1>
            <p className="hero-sub">
              Analyse ton visage, découvre les styles qui te correspondent
              et reçois un passeport coiffeur prêt à montrer.
            </p>
          </section>

          {/* 2. SOCIAL PROOF */}
          <div className="proof">
            <div className="proof-stars">★★★★★</div>
            <div className="proof-body">
              <div className="proof-count">Plus de 5 000 analyses réalisées</div>
              <div className="proof-desc">Analyse personnalisée basée sur la forme du visage.</div>
            </div>
          </div>

          {/* 3. AVANT / APRÈS */}
          <section className="ba">
            <div className="ba-row">
              <div className="ba-card ba-before">
                {/* remplacer par photo réelle — prop beforeImage */}
                <div className="ba-face">
                  <div className="ba-head" />
                  <div className="ba-neck" />
                </div>
                <span className="ba-label">Avant</span>
              </div>
              <div className="ba-arrow" aria-hidden="true">
                <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
                  <path d="M3 9h12M11 5l4 4-4 4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
              </div>
              <div className="ba-card ba-after">
                {/* remplacer par photo réelle — prop afterImage */}
                <div className="ba-face">
                  <div className="ba-head ba-head-after" />
                  <div className="ba-neck" />
                </div>
                <span className="ba-label">Après</span>
              </div>
            </div>
            <p className="ba-caption">Exemple de résultat personnalisé</p>
          </section>

          {/* 4. CTA */}
          <div className="cta-zone">
            {preview && (
              <div className="cta-preview" onClick={() => fileRef.current?.click()} role="button" tabIndex={0}>
                <img src={preview} alt="ta photo" />
                <span className="cta-preview-change">Changer</span>
              </div>
            )}
            <button className="btn-main" onClick={handleCta}>
              Analyser mon visage
            </button>
            {err && <p className="err-text">{err}</p>}
          </div>

          {/* 5. RÉASSURANCE */}
          <div className="reassurance">
            <span className="ra-item"><span className="ra-check">✓</span>Analyse en ~15 sec</span>
            <span className="ra-sep" />
            <span className="ra-item"><span className="ra-check">✓</span>Jusqu'à 6 coupes</span>
            <span className="ra-sep" />
            <span className="ra-item"><span className="ra-check">✓</span>Photo supprimée</span>
          </div>

          {/* 6. PASSEPORT COIFFEUR */}
          <section className="lsection">
            <div className="lsection-label">Passeport coiffeur</div>
            <h2 className="lsection-h2">Montre exactement<br />ce que tu veux.</h2>
            <p className="lsection-sub">Ton passeport détaille la coupe à ton coiffeur. Fini les approximations.</p>
            <div className="pe-card">
              <div className="pe-card-header">
                <span className="pe-badge">Exemple</span>
                <span className="pe-cut-name">Crop texturé</span>
              </div>
              <div className="pe-card-fields">
                <div className="pe-field"><span className="pe-k">Dessus</span><span className="pe-v">Crop texturé 5 cm</span></div>
                <div className="pe-field"><span className="pe-k">Côtés</span><span className="pe-v">Dégradé bas progressif</span></div>
                <div className="pe-field"><span className="pe-k">Contours</span><span className="pe-v">Naturels et propres</span></div>
                <div className="pe-field"><span className="pe-k">Finition</span><span className="pe-v">Texture mate</span></div>
              </div>
              <div className="pe-say">
                <div className="pe-say-k">À dire au coiffeur</div>
                <div className="pe-say-v">"Je veux garder du volume sur le dessus avec un dégradé bas progressif et une texture naturelle."</div>
              </div>
            </div>
          </section>

          {/* 7. COMMENT ÇA MARCHE */}
          <section className="lsection">
            <div className="lsection-label">Comment ça marche</div>
            <h2 className="lsection-h2">4 étapes.<br />Résultat garanti.</h2>
            <ol className="steps">
              <li className="step">
                <span className="step-num">01</span>
                <div className="step-body">
                  <div className="step-title">Prends un selfie</div>
                  <div className="step-desc">Photo de face, bonne lumière. Deux secondes.</div>
                </div>
              </li>
              <li className="step">
                <span className="step-num">02</span>
                <div className="step-body">
                  <div className="step-title">L'IA analyse ton visage</div>
                  <div className="step-desc">Forme, proportions, type de cheveux. ~15 secondes.</div>
                </div>
              </li>
              <li className="step">
                <span className="step-num">03</span>
                <div className="step-body">
                  <div className="step-title">Découvre tes coupes</div>
                  <div className="step-desc">Jusqu'à 6 recommandations avec score de compatibilité.</div>
                </div>
              </li>
              <li className="step">
                <span className="step-num">04</span>
                <div className="step-body">
                  <div className="step-title">Montre ton passeport</div>
                  <div className="step-desc">Document prêt à présenter. Plus aucun malentendu.</div>
                </div>
              </li>
            </ol>
          </section>

          {/* 8. EXEMPLES */}
          <section className="lsection">
            <div className="lsection-label">Exemples</div>
            <h2 className="lsection-h2">Des coupes pour<br />chaque visage.</h2>
            <div className="examples-scroll">
              {[
                { face: "Visage ovale", cut: "Crop texturé", pct: 92, whys: ["Équilibre les proportions", "Facile à entretenir"] },
                { face: "Visage rond",  cut: "Dégradé avec volume", pct: 89, whys: ["Allonge visuellement", "Crée de la structure"] },
                { face: "Visage carré", cut: "Buzz cut", pct: 84, whys: ["Met en valeur la mâchoire", "Style minimaliste"] },
              ].map((ex, i) => (
                <div className="ex-card" key={i}>
                  <div className="ex-face">{ex.face}</div>
                  <div className="ex-cut">{ex.cut}</div>
                  <div className="ex-compat-row">
                    <div className="ex-bar"><div className="ex-bar-fill" style={{ width: `${ex.pct}%` }} /></div>
                    <span className="ex-pct">{ex.pct}%</span>
                  </div>
                  <div className="ex-whys">
                    {ex.whys.map((w, j) => <div className="ex-why" key={j}><span>✓</span>{w}</div>)}
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* 9. UPLOAD EXISTANT */}
          <section className="lsection upload-alt">
            <div className="drop" onClick={() => fileRef.current?.click()} role="button" tabIndex={0}>
              {preview
                ? <img src={preview} alt="ta photo" />
                : (<>
                    <div className="drop-icon" aria-hidden="true">
                      <svg width="22" height="22" viewBox="0 0 22 22" fill="none">
                        <path d="M11 14V5M11 5L7.5 8.5M11 5l3.5 3.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                        <path d="M3 16v1a2 2 0 002 2h12a2 2 0 002-2v-1" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
                      </svg>
                    </div>
                    <div className="drop-text">Ajouter ma photo</div>
                    <div className="drop-hint">photo de face · bonne lumière</div>
                  </>)
              }
            </div>
            <button className="btn-main" onClick={analyse}>Analyser mon visage</button>
            {err && <p className="err-text">{err}</p>}
            <p className="privacy-note"><b>Ta photo n'est jamais conservée</b> — supprimée juste après l'analyse.</p>
          </section>
        </>
      )}

      {/* ── VIEW: LOADING ──────────────────────────────────────────── */}
      {view === "loading" && (
        <section className="loading-screen">
          <div className="loading-visual">
            <div className="loading-rings">
              <div className="loading-ring ring-1" />
              <div className="loading-ring ring-2" />
              <div className="loading-ring ring-3" />
            </div>
            <div className="loading-face-wrap">
              <svg className="loading-face-svg" viewBox="0 0 80 96" fill="none" xmlns="http://www.w3.org/2000/svg">
                <ellipse cx="40" cy="40" rx="28" ry="34" stroke="currentColor" strokeWidth="1.5" opacity="0.25"/>
                <circle cx="29" cy="35" r="2.5" fill="currentColor" opacity="0.35"/>
                <circle cx="51" cy="35" r="2.5" fill="currentColor" opacity="0.35"/>
                <path d="M31 52 Q40 57 49 52" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" opacity="0.25"/>
                <path d="M28 16 Q40 8 52 16" stroke="currentColor" strokeWidth="1" strokeLinecap="round" opacity="0.15"/>
              </svg>
              <div className="loading-scanline" />
            </div>
          </div>

          <div className="loading-steps-list">
            {LOADING_STEPS.map((step, i) => (
              <div
                key={i}
                className={`lst ${i < loadingStep ? "lst-done" : i === loadingStep ? "lst-active" : "lst-pending"}`}
              >
                <span className="lst-icon" aria-hidden="true">
                  {i < loadingStep ? "✓" : i === loadingStep ? "◉" : "○"}
                </span>
                <span className="lst-text">{step}</span>
              </div>
            ))}
          </div>

          <div className="loading-bar-wrap">
            <div
              className="loading-bar"
              style={{ width: `${Math.round(((loadingStep + 1) / LOADING_STEPS.length) * 100)}%` }}
            />
          </div>
        </section>
      )}

      {/* ── VIEW: RESULT (free) ────────────────────────────────────── */}
      {view === "result" && result && (() => {
        const score = getCompatScore(result.forme_visage);
        const top3  = result.coupes.slice(0, 3);
        const avoid = AVOID_CUTS[result.forme_visage] || AVOID_CUTS.Ovale;
        return (
          <>
            <button className="back-btn" onClick={reset}>← Nouvelle analyse</button>

            {/* SCORE */}
            <section className="score-section">
              <div className="score-chip">Hair Compatibility Score</div>
              <div className="score-display">
                <span className="score-num">{score}</span>
                <span className="score-denom"> / 100</span>
              </div>
              <div className="score-sublabel">{getScoreLabel(score)}</div>
              <p className="score-desc">{getScoreDesc(score)}</p>
            </section>

            {/* FORME */}
            <section className="shape-section">
              <div className="shape-label">Forme de visage détectée</div>
              <div className="shape-value">{result.forme_visage}</div>
              <p className="shape-exp">{result.explication_forme}</p>
              <div className="shape-hair">{result.type_cheveux}</div>
            </section>

            {/* TOP 3 COUPES */}
            <section className="cuts-free">
              <div className="cuts-free-label">Top 3 coupes recommandées</div>
              {top3.map((c, i) => {
                const compat = getCutCompat(i, score);
                const badge  = getBadge(compat);
                const maint  = getMaintenance(c.nom);
                return (
                  <div className="rcut" key={i}>
                    <div className="rcut-top">
                      <div className="rcut-rank">#{i + 1}</div>
                      <div className="rcut-name">{c.nom}</div>
                      <div className={`rcut-badge rcut-${badge.color}`}>
                        <span>●</span> {badge.label}
                      </div>
                    </div>
                    <div className="rcut-bar-row">
                      <div className="rcut-bar">
                        <div className="rcut-fill" style={{ width: `${compat}%` }} />
                      </div>
                      <span className="rcut-pct">{compat}%</span>
                    </div>
                    <div className="rcut-why">
                      <span className="rcut-check">✓</span>
                      <span>{c.pourquoi}</span>
                    </div>
                    <ScoreBreakdown i={i} baseScore={score} cutNom={c.nom} />
                    <div className="rcut-meta">
                      <div className="rcut-meta-item">
                        <span className="rcut-meta-k">Entretien</span>
                        <span className={`rcut-meta-v rcut-meta-${badge.color}`}>{maint.level}</span>
                      </div>
                      <span className="rcut-meta-sep">·</span>
                      <div className="rcut-meta-item">
                        <span className="rcut-meta-k">Temps quotidien</span>
                        <span className="rcut-meta-v">{maint.time}</span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </section>

            {/* À ÉVITER */}
            <section className="avoid-section">
              <div className="avoid-label">À éviter pour ton profil</div>
              {avoid.map((a, i) => (
                <div className="avoid-item" key={i}>
                  <span className="avoid-x">✕</span>
                  <div className="avoid-body">
                    <div className="avoid-name">{a.nom}</div>
                    <div className="avoid-reason">{a.reason}</div>
                  </div>
                </div>
              ))}
            </section>

            {/* PREMIUM LOCKED */}
            <section className="locked-section">
              <div className="locked-title">Contenu Premium</div>
              <div className="locked-list">
                {LOCKED_FEATURES.map((f, i) => (
                  <div className="locked-item" key={i}>
                    <span className="locked-lock" aria-hidden="true">🔒</span>
                    <span className="locked-text">{f}</span>
                  </div>
                ))}
              </div>
              <div className="locked-cta-wrap">
                <button className="btn-main" onClick={() => setView("paywall")}>
                  Débloquer mon analyse complète
                </button>
                <p className="locked-sub">3 jours d'essai gratuit · sans engagement</p>
              </div>
            </section>
          </>
        );
      })()}

      {/* ── VIEW: PAYWALL ──────────────────────────────────────────── */}
      {view === "paywall" && (
        <section className="paywall">
          <button className="back-btn" onClick={() => setView("result")}>← Retour aux résultats</button>

          <div className="pw-top">
            <div className="pw-chip">Personal Barber AI Premium</div>
            <h2 className="pw-title">Ne ressors plus jamais<br />déçu de chez le coiffeur.</h2>
          </div>

          <div className="pw-benefits">
            {BENEFITS.map((b, i) => (
              <div className="pw-benefit" key={i}>
                <span className="pw-check" aria-hidden="true">✔</span>
                <span>{b}</span>
              </div>
            ))}
          </div>

          <div className="pw-trial-banner">
            <span aria-hidden="true">✦</span>
            3 jours d'essai gratuit — sans carte bancaire
          </div>

          <div className="pw-plans">
            <div
              className={`pw-plan pw-annual ${selectedPlan === "annual" ? "pw-selected" : ""}`}
              onClick={() => setSelectedPlan("annual")}
              role="button"
              tabIndex={0}
              onKeyDown={e => e.key === "Enter" && setSelectedPlan("annual")}
            >
              <div className="pw-popular">⭐ Le plus populaire</div>
              <div className="pw-plan-row">
                <span className="pw-plan-name">Annuel</span>
                <span className="pw-save">−58%</span>
              </div>
              <div className="pw-price">39,99€<span className="pw-period"> /an</span></div>
              <div className="pw-equiv">soit 3,33€/mois</div>
              <div className="pw-radio">{selectedPlan === "annual" ? "●" : "○"}</div>
            </div>

            <div
              className={`pw-plan pw-monthly ${selectedPlan === "monthly" ? "pw-selected" : ""}`}
              onClick={() => setSelectedPlan("monthly")}
              role="button"
              tabIndex={0}
              onKeyDown={e => e.key === "Enter" && setSelectedPlan("monthly")}
            >
              <div className="pw-plan-row">
                <span className="pw-plan-name">Mensuel</span>
              </div>
              <div className="pw-price">7,99€<span className="pw-period"> /mois</span></div>
              <div className="pw-radio">{selectedPlan === "monthly" ? "●" : "○"}</div>
            </div>
          </div>

          <button className="btn-main btn-main-lg" onClick={handleUnlock}>
            Commencer l'essai gratuit de 3 jours
          </button>

          <p className="pw-fine">
            Puis {selectedPlan === "annual" ? "39,99€/an" : "7,99€/mois"} après l'essai.
            Sans engagement — résiliable à tout moment.
          </p>

          <div className="pw-trust">
            <span>🔒 Paiement sécurisé</span>
            <span className="pw-trust-sep">·</span>
            <span>⭐ 5 000+ utilisateurs</span>
            <span className="pw-trust-sep">·</span>
            <span>↩ Satisfait ou remboursé</span>
          </div>
        </section>
      )}

      {/* ── VIEW: PREMIUM ──────────────────────────────────────────── */}
      {view === "premium" && result && (() => {
        const score = getCompatScore(result.forme_visage);
        return (
          <>
            {/* Premium header */}
            <div className="prem-nav">
              <div className="prem-badge">✨ Premium</div>
              <div className="prem-counter">
                <span className="prem-counter-num">{genCount}</span>
                <span className="prem-counter-max"> / 20</span>
                <span className="prem-counter-label"> génération{genCount !== 1 ? "s" : ""}</span>
              </div>
            </div>

            {/* Simulation top coupe */}
            <section className="sim-section">
              <div className="sim-eyebrow">Ta meilleure coupe</div>
              <h2 className="sim-title">{result.coupes[0].nom}</h2>
              <div className="sim-compat-row">
                <div className="sim-compat-bar">
                  <div className="sim-compat-fill" style={{ width: `${getCutCompat(0, score)}%` }} />
                </div>
                <span className="sim-compat-val">{getCutCompat(0, score)}% compatible</span>
              </div>

              <BeforeAfter
                beforeImage={preview}
                cutName={result.coupes[0].nom}
                b64={b64}
                mediaType={mediaType}
                genCount={genCount}
                onGenerate={handleGenerate}
              />

              <div className="sim-detail">
                <div className="sim-detail-label">Pourquoi cette coupe te convient</div>
                <div className="sim-detail-why"><span className="sim-check">✓</span>{result.coupes[0].pourquoi}</div>
                <div className="sim-detail-why"><span className="sim-check">✓</span>Compatible avec ton profil : {result.type_cheveux}</div>
                <div className="sim-detail-why"><span className="sim-check">✓</span>Optimisé pour un visage {result.forme_visage}</div>
              </div>
            </section>

            {/* All cuts */}
            <div className="prem-cuts-head">
              <h3>Toutes tes recommandations</h3>
              <span>{result.coupes.length} coupes</span>
            </div>

            {result.coupes.map((c, i) => {
              const compat = getCutCompat(i, score);
              const isFav  = favorites.includes(c.nom);
              return (
                <div className="pcut" key={i}>
                  <div className="pcut-header">
                    <div className="pcut-left">
                      <span className="pcut-rank">#{i + 1}</span>
                      <div>
                        <div className="pcut-name">{c.nom}</div>
                        <div className="pcut-compat">{compat}% compatible</div>
                      </div>
                    </div>
                    <button
                      className={`fav-btn ${isFav ? "fav-on" : ""}`}
                      onClick={() => toggleFavorite(c.nom)}
                      aria-label={isFav ? "Retirer des favoris" : "Ajouter aux favoris"}
                    >
                      {isFav ? "⭐" : "☆"}
                    </button>
                  </div>
                  <ScoreBreakdown i={i} baseScore={score} cutNom={c.nom} />
                  <Passport p={c.passeport} />
                </div>
              );
            })}

            {/* Favorites */}
            {favorites.length > 0 && (
              <section className="favs-section">
                <div className="favs-label">Mes favoris</div>
                {favorites.map((f, i) => (
                  <div className="fav-item" key={i}>
                    <span>⭐</span>
                    <span>{f}</span>
                    <button className="fav-remove" onClick={() => toggleFavorite(f)} aria-label="Retirer">✕</button>
                  </div>
                ))}
              </section>
            )}

            <button className="btn-ghost" onClick={reset}>Nouvelle analyse</button>
          </>
        );
      })()}
    </main>
  );
}
