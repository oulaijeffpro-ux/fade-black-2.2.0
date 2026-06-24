"use client";

import { useRef, useState, useEffect } from "react";

/* ─── CONSTANTS ──────────────────────────────────────────────────── */

const QUIZ_QUESTIONS = [
  { id: "age",         question: "Quel âge as-tu ?",                  options: ["16–20 ans", "21–25 ans", "26–30 ans", "30+ ans"] },
  { id: "hair_type",   question: "Quel est ton type de cheveux ?",     options: ["Raides", "Ondulés", "Bouclés", "Crépus"] },
  { id: "goal",        question: "Ton objectif principal ?",           options: ["Meilleure coupe", "Plus de confiance", "Glow up", "Nouveau style"] },
  { id: "beard",       question: "As-tu une barbe ?",                  options: ["Oui", "Non"] },
  { id: "length",      question: "Longueur actuelle de tes cheveux ?", options: ["Courte", "Moyenne", "Longue"] },
  { id: "maintenance", question: "Entretien souhaité ?",               options: ["Minimal", "Modéré", "Je prends le temps"] },
];

const LOADING_STEPS = [
  "Analyse des proportions…",
  "Détection de la forme du visage…",
  "Analyse du potentiel coiffure…",
  "Analyse grooming…",
  "Préparation du plan personnalisé…",
];

const SHAPE_DISPLAY = { Allongé: "Rectangle" };
const displayShape = (s) => SHAPE_DISPLAY[s] || s;

const SHAPE_TIPS = {
  Ovale:   "La forme ovale est la plus polyvalente — presque toutes les coupes te conviennent.",
  Rond:    "Un visage rond gagne à allonger la silhouette avec du volume sur le dessus.",
  Carré:   "La mâchoire anguleuse demande des coupes qui adoucissent sans écraser.",
  Cœur:    "Le front large demande d'équilibrer le bas du visage avec du volume aux tempes.",
  Diamant: "Les pommettes dominantes sont mises en valeur par des coupes qui élargissent le front.",
  Allongé: "Un visage long bénéficie de volume sur les côtés pour créer de l'équilibre.",
};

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
  "Simulations avant/après IA personnalisées",
  "Passeport coiffeur complet",
  "Toutes les recommandations",
  "Comparateur de coupes A vs B",
  "Historique de mes analyses",
  "Favoris — sauvegarder mes coupes",
  "Export HD",
];

const BENEFITS = [
  "Simulations avant/après sur ta propre photo",
  "Passeport coiffeur complet à montrer",
  "Toutes les coupes recommandées",
  "Comparateur : coupe A vs coupe B",
  "Historique de toutes tes analyses",
  "Sauvegarder tes coupes favorites",
  "Export HD haute définition",
  "20 simulations IA / mois",
];

/* ─── HELPERS ────────────────────────────────────────────────────── */

function isUnlocked() {
  if (typeof window === "undefined") return false;
  return localStorage.getItem("glowcut_unlocked") === "1";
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

function getSubScores(forme, quizData, baseScore) {
  const maintBonus = { "Je prends le temps": 5, "Modéré": 0, "Minimal": -3 };
  const beardBonus = quizData?.beard === "Oui" ? 3 : 0;
  const hairPotential = Math.min(99, baseScore + 4);
  const groomingPotential = Math.min(97, Math.max(70, 80 + (maintBonus[quizData?.maintenance] ?? 0) + beardBonus));
  return { hairPotential, groomingPotential, stylePotential: baseScore };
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

function Comparateur({ coupes, baseScore }) {
  const [cutA, setCutA] = useState(0);
  const [cutB, setCutB] = useState(Math.min(1, coupes.length - 1));
  const a = coupes[cutA];
  const b = coupes[cutB];
  const aCompat = getCutCompat(cutA, baseScore);
  const bCompat = getCutCompat(cutB, baseScore);
  const aMaint  = getMaintenance(a.nom);
  const bMaint  = getMaintenance(b.nom);
  const winner  = aCompat >= bCompat ? a.nom : b.nom;
  return (
    <div className="comp">
      <div className="comp-title">Comparateur de coupes</div>
      <div className="comp-selectors">
        <select className="comp-select" value={cutA} onChange={e => setCutA(Number(e.target.value))}>
          {coupes.map((c, i) => <option key={i} value={i}>{c.nom}</option>)}
        </select>
        <span className="comp-vs">VS</span>
        <select className="comp-select" value={cutB} onChange={e => setCutB(Number(e.target.value))}>
          {coupes.map((c, i) => <option key={i} value={i}>{c.nom}</option>)}
        </select>
      </div>
      <div className="comp-grid">
        {[
          { label: "Compatibilité", valA: `${aCompat}%`, valB: `${bCompat}%` },
          { label: "Entretien",     valA: aMaint.level,  valB: bMaint.level  },
          { label: "Temps/jour",    valA: aMaint.time,   valB: bMaint.time   },
        ].map((row, i) => (
          <div className="comp-row" key={i}>
            <span className="comp-val-a">{row.valA}</span>
            <span className="comp-label">{row.label}</span>
            <span className="comp-val-b">{row.valB}</span>
          </div>
        ))}
      </div>
      <div className="comp-verdict">
        <span className="comp-verdict-k">Verdict</span>
        <span className="comp-verdict-v">{winner} est plus adaptée à ton profil.</span>
      </div>
    </div>
  );
}

function ShareCard({ forme, subScores, topCutName }) {
  return (
    <div className="share-card">
      <div className="share-brand">GLOWCUT</div>
      <div className="share-scores">
        <div className="share-score-item">
          <div className="share-score-val">{subScores.stylePotential}</div>
          <div className="share-score-label">Style</div>
        </div>
        <div className="share-divider" />
        <div className="share-score-item">
          <div className="share-score-val">{subScores.hairPotential}</div>
          <div className="share-score-label">Hair</div>
        </div>
        <div className="share-divider" />
        <div className="share-score-item">
          <div className="share-score-val">{subScores.groomingPotential}</div>
          <div className="share-score-label">Grooming</div>
        </div>
      </div>
      <div className="share-cut">
        <div className="share-cut-k">Meilleure coupe</div>
        <div className="share-cut-v">{topCutName}</div>
      </div>
      <div className="share-shape">Visage {displayShape(forme)}</div>
    </div>
  );
}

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
  const [view, setView]           = useState("idle"); // idle|quiz|upload|loading|result|paywall|premium
  const [quizStep, setQuizStep]   = useState(0);
  const [quizData, setQuizData]   = useState({});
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

  useEffect(() => {
    setFavorites(JSON.parse(localStorage.getItem("fav_cuts") || "[]"));
    setGenCount(getGenCount());
    setUnlocked(isUnlocked());
  }, []);

  useEffect(() => {
    if (view !== "loading") return;
    setLoadingStep(0);
    let step = 0;
    const t = setInterval(() => {
      step += 1;
      if (step < LOADING_STEPS.length) setLoadingStep(step);
      else clearInterval(t);
    }, 900);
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
    if (!b64) { setErr("Ajoute d'abord ta photo."); return; }
    setView("loading");
    setErr(null);
    try {
      const r = await fetch("/api/analyze", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ image: b64, mediaType }),
      });
      if (!r.ok) throw new Error("ko");
      const data = await r.json();
      setResult(data);
      const u = isUnlocked();
      setUnlocked(u);
      setView(u ? "premium" : "result");
    } catch {
      setErr("L'analyse n'a pas pu se lancer. Réessaie.");
      setView("upload");
    }
  }

  function reset() {
    setPreview(null); setB64(null); setResult(null);
    setErr(null); setView("idle"); setLoadingStep(0);
    setQuizStep(0); setQuizData({});
  }

  function answerQuiz(questionId, answer) {
    const newData = { ...quizData, [questionId]: answer };
    setQuizData(newData);
    if (quizStep < QUIZ_QUESTIONS.length - 1) {
      setQuizStep(quizStep + 1);
    } else {
      setView("upload");
    }
  }

  function handleUnlock() {
    localStorage.setItem("glowcut_unlocked", "1");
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

  return (
    <main className="wrap">
      <input ref={fileRef} type="file" accept="image/*" onChange={onFile} style={{ display: "none" }} />

      <header className="nav">
        <div className="nav-brand">GLOW<span>CUT</span></div>
        <button className="nav-pill" onClick={reset}>18+</button>
      </header>

      {/* ── IDLE (landing) ── */}
      {view === "idle" && (
        <>
          <section className="hero">
            <div className="hero-chip">
              <span className="hero-chip-dot" />
              Style · Coiffure · Grooming
            </div>
            <h1 className="hero-h1">
              Découvre la coupe<br />qui te met en valeur.
            </h1>
            <p className="hero-sub">
              Quiz personnalisé, analyse de ta morphologie, passeport coiffeur. Résultat en 15 secondes.
            </p>
          </section>

          <div className="proof">
            <div className="proof-stars">★★★★★</div>
            <div className="proof-body">
              <div className="proof-count">Plus de 5 000 analyses réalisées</div>
              <div className="proof-desc">Quiz personnalisé · Coiffure · Grooming · Passeport coiffeur.</div>
            </div>
          </div>

          <section className="ba">
            <div className="ba-row">
              <div className="ba-card ba-before">
                <div className="ba-ph-icon">
                  <svg width="30" height="30" viewBox="0 0 30 30" fill="none">
                    <circle cx="15" cy="12" r="6.5" stroke="currentColor" strokeWidth="1.4" opacity="0.3"/>
                    <path d="M4 27c0-6.075 4.925-11 11-11s11 4.925 11 11" stroke="currentColor" strokeWidth="1.4" opacity="0.2" strokeLinecap="round"/>
                  </svg>
                </div>
                <span className="ba-label">Avant</span>
              </div>
              <div className="ba-arrow">
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                  <path d="M2 8h12M10 4l4 4-4 4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
              </div>
              <div className="ba-card ba-after">
                <div className="ba-ph-icon ba-ph-icon-after">
                  <svg width="30" height="30" viewBox="0 0 30 30" fill="none">
                    <circle cx="15" cy="12" r="6.5" stroke="currentColor" strokeWidth="1.4" opacity="0.55"/>
                    <path d="M4 27c0-6.075 4.925-11 11-11s11 4.925 11 11" stroke="currentColor" strokeWidth="1.4" opacity="0.45" strokeLinecap="round"/>
                    <path d="M7 8 Q15 3.5 23 8" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" opacity="0.65"/>
                  </svg>
                </div>
                <span className="ba-label">Après</span>
              </div>
            </div>
            <p className="ba-caption">Simulation personnalisée — résultat sur ta propre photo</p>
          </section>

          <div className="cta-zone">
            <button className="btn-main" onClick={() => setView("quiz")}>
              Analyser mon potentiel →
            </button>
          </div>

          <div className="reassurance">
            <span className="ra-item"><span className="ra-check">✓</span>Quiz personnalisé</span>
            <span className="ra-sep" />
            <span className="ra-item"><span className="ra-check">✓</span>Analyse en ~15 sec</span>
            <span className="ra-sep" />
            <span className="ra-item"><span className="ra-check">✓</span>Photo supprimée</span>
          </div>

          <section className="lsection">
            <div className="lsection-label">Tes scores</div>
            <h2 className="lsection-h2">3 scores.<br />Un plan clair.</h2>
            <div className="score-cards-row">
              {[
                { val: 91, label: "Hair Potential" },
                { val: 82, label: "Grooming Potential" },
                { val: 84, label: "Style Potential" },
              ].map((s, i) => (
                <div className="score-mini-card" key={i}>
                  <div className="smc-val">{s.val}</div>
                  <div className="smc-label">{s.label}</div>
                </div>
              ))}
            </div>
            <p className="lsection-sub" style={{ marginTop: "14px" }}>
              Ces scores représentent uniquement la compatibilité des recommandations — jamais un jugement sur ton apparence.
            </p>
          </section>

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

          <section className="lsection">
            <div className="lsection-label">Comment ça marche</div>
            <h2 className="lsection-h2">3 étapes.<br />Résultat immédiat.</h2>
            <ol className="steps">
              <li className="step">
                <span className="step-num">01</span>
                <div className="step-body">
                  <div className="step-title">Réponds au quiz</div>
                  <div className="step-desc">6 questions rapides pour personnaliser ton analyse.</div>
                </div>
              </li>
              <li className="step">
                <span className="step-num">02</span>
                <div className="step-body">
                  <div className="step-title">Ajoute ta photo</div>
                  <div className="step-desc">Photo de face, bonne lumière. Deux secondes.</div>
                </div>
              </li>
              <li className="step">
                <span className="step-num">03</span>
                <div className="step-body">
                  <div className="step-title">Découvre ton plan</div>
                  <div className="step-desc">3 scores, coupes recommandées, passeport coiffeur.</div>
                </div>
              </li>
            </ol>
          </section>

          <section className="lsection">
            <button className="btn-main" onClick={() => setView("quiz")}>
              Commencer l'analyse →
            </button>
            <p className="privacy-note" style={{ marginTop: "14px" }}><b>Ta photo n'est jamais conservée</b> — supprimée après l'analyse.</p>
          </section>
        </>
      )}

      {/* ── QUIZ ── */}
      {view === "quiz" && (() => {
        const q = QUIZ_QUESTIONS[quizStep];
        const progress = (quizStep / QUIZ_QUESTIONS.length) * 100;
        return (
          <section className="quiz-screen">
            <div className="quiz-progress-wrap">
              <div className="quiz-progress-bar">
                <div className="quiz-progress-fill" style={{ width: `${progress}%` }} />
              </div>
              <span className="quiz-step-label">{quizStep + 1}/{QUIZ_QUESTIONS.length}</span>
            </div>
            <div className="quiz-question">{q.question}</div>
            <div className="quiz-options">
              {q.options.map((opt, i) => (
                <button key={i} className="quiz-option" onClick={() => answerQuiz(q.id, opt)}>
                  {opt}
                </button>
              ))}
            </div>
            {quizStep > 0 && (
              <button className="btn-ghost" style={{ marginTop: "24px" }} onClick={() => setQuizStep(quizStep - 1)}>
                ← Retour
              </button>
            )}
          </section>
        );
      })()}

      {/* ── UPLOAD ── */}
      {view === "upload" && (
        <section className="upload-screen">
          <h2 className="upload-title">Maintenant,<br />ajoute ta photo.</h2>
          <p className="upload-sub">Photo de face · bonne lumière · fond neutre si possible</p>
          <div className="drop" onClick={() => fileRef.current?.click()} role="button" tabIndex={0}>
            {preview
              ? <img src={preview} alt="ta photo" />
              : (
                <>
                  <div className="drop-icon">
                    <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
                      <path d="M12 15V5M12 5L8 9M12 5l4 4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                      <path d="M3 17v1.5A2.5 2.5 0 005.5 21h13a2.5 2.5 0 002.5-2.5V17" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
                    </svg>
                  </div>
                  <div className="drop-text">Ajouter ma photo</div>
                  <div className="drop-hint">JPG · PNG · HEIC</div>
                </>
              )
            }
          </div>
          <button className="btn-main" onClick={analyse} style={{ marginTop: "14px" }}>Analyser →</button>
          {err && <p className="err-text">{err}</p>}
          <p className="privacy-note"><b>Photo supprimée</b> immédiatement après l'analyse.</p>
        </section>
      )}

      {/* ── LOADING ── */}
      {view === "loading" && (
        <section className="loading-screen">
          <div className="loading-visual">
            <div className="loading-rings">
              <div className="loading-ring ring-1" />
              <div className="loading-ring ring-2" />
              <div className="loading-ring ring-3" />
            </div>
            <div className="loading-face-wrap">
              <svg className="loading-face-svg" viewBox="0 0 80 96" fill="none">
                <ellipse cx="40" cy="40" rx="28" ry="34" stroke="currentColor" strokeWidth="1.5" opacity="0.25"/>
                <circle cx="29" cy="35" r="2.5" fill="currentColor" opacity="0.35"/>
                <circle cx="51" cy="35" r="2.5" fill="currentColor" opacity="0.35"/>
                <path d="M31 52 Q40 57 49 52" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" opacity="0.25"/>
              </svg>
              <div className="loading-scanline" />
            </div>
          </div>
          <div className="loading-steps-list">
            {LOADING_STEPS.map((step, i) => (
              <div key={i} className={`lst ${i < loadingStep ? "lst-done" : i === loadingStep ? "lst-active" : "lst-pending"}`}>
                <span className="lst-icon">{i < loadingStep ? "✓" : i === loadingStep ? "◉" : "○"}</span>
                <span className="lst-text">{step}</span>
              </div>
            ))}
          </div>
          <div className="loading-bar-wrap">
            <div className="loading-bar" style={{ width: `${Math.round(((loadingStep + 1) / LOADING_STEPS.length) * 100)}%` }} />
          </div>
        </section>
      )}

      {/* ── RESULT (free) ── */}
      {view === "result" && result && (() => {
        const baseScore = getCompatScore(result.forme_visage);
        const subScores = getSubScores(result.forme_visage, quizData, baseScore);
        const topCut    = result.coupes[0];
        const others    = result.coupes.slice(1, 3);
        const avoid     = AVOID_CUTS[result.forme_visage] || AVOID_CUTS.Ovale;
        return (
          <>
            <button className="back-btn" onClick={reset}>← Nouvelle analyse</button>

            <section className="score-section">
              <div className="score-chip">Style Potential</div>
              <div className="score-display">
                <span className="score-num">{subScores.stylePotential}</span>
                <span className="score-denom"> / 100</span>
              </div>
              <p className="score-desc">Bon potentiel d'amélioration grâce à plusieurs optimisations adaptées à ton profil.</p>
            </section>

            <div className="sub-scores">
              <div className="sub-score-card">
                <div className="sub-score-val">{subScores.hairPotential}</div>
                <div className="sub-score-label">Hair Potential</div>
                <div className="sub-score-bar"><div className="sub-score-fill" style={{ width: `${subScores.hairPotential}%` }} /></div>
              </div>
              <div className="sub-score-card">
                <div className="sub-score-val">{subScores.groomingPotential}</div>
                <div className="sub-score-label">Grooming Potential</div>
                <div className="sub-score-bar"><div className="sub-score-fill" style={{ width: `${subScores.groomingPotential}%` }} /></div>
              </div>
            </div>

            <section className="shape-section">
              <div className="shape-label">Forme de visage détectée</div>
              <div className="shape-value">{displayShape(result.forme_visage)}</div>
              <p className="shape-exp">{SHAPE_TIPS[result.forme_visage] || result.explication_forme}</p>
              <div className="shape-hair">{result.type_cheveux}</div>
            </section>

            <section className="best-cut-section">
              <div className="best-cut-eyebrow">🏆 Meilleure coupe pour toi</div>
              <div className="best-cut-name">{topCut.nom}</div>
              <div className="rcut-bar-row">
                <div className="rcut-bar"><div className="rcut-fill" style={{ width: `${getCutCompat(0, baseScore)}%` }} /></div>
                <span className="rcut-pct">{getCutCompat(0, baseScore)}% compatible</span>
              </div>
              <p className="best-cut-why">{topCut.pourquoi}</p>
            </section>

            <section className="why-section">
              <div className="why-label">Pourquoi cette recommandation</div>
              {[
                `Proportions observées · Visage ${displayShape(result.forme_visage)}`,
                `Structure faciale · Compatible ${getCutCompat(0, baseScore)}%`,
                `Densité capillaire · ${result.type_cheveux}`,
                "Équilibre général · Harmonie visage optimisée",
              ].map((txt, i) => (
                <div className="why-item" key={i}><span className="why-dot" />{txt}</div>
              ))}
            </section>

            <section className="cuts-free">
              <div className="cuts-free-label">Autres options</div>
              {others.map((c, i) => {
                const idx    = i + 1;
                const compat = getCutCompat(idx, baseScore);
                const badge  = getBadge(compat);
                const maint  = getMaintenance(c.nom);
                return (
                  <div className="rcut" key={i}>
                    <div className="rcut-top">
                      <div className="rcut-rank">#{idx + 1}</div>
                      <div className="rcut-name">{c.nom}</div>
                      <div className={`rcut-badge rcut-${badge.color}`}><span>●</span>{badge.label}</div>
                    </div>
                    <div className="rcut-bar-row">
                      <div className="rcut-bar"><div className="rcut-fill" style={{ width: `${compat}%` }} /></div>
                      <span className="rcut-pct">{compat}%</span>
                    </div>
                    <div className="rcut-why"><span className="rcut-check">✓</span><span>{c.pourquoi}</span></div>
                    <ScoreBreakdown i={idx} baseScore={baseScore} cutNom={c.nom} />
                    <div className="rcut-meta">
                      <div className="rcut-meta-item">
                        <span className="rcut-meta-k">Entretien</span>
                        <span className={`rcut-meta-v rcut-meta-${badge.color}`}>{maint.level}</span>
                      </div>
                      <span className="rcut-meta-sep">·</span>
                      <div className="rcut-meta-item">
                        <span className="rcut-meta-k">Temps/jour</span>
                        <span className="rcut-meta-v">{maint.time}</span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </section>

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

            <section className="free-pass-section">
              <div className="free-pass-label">Aperçu — Passeport coiffeur</div>
              <div className="free-pass-card">
                <div className="free-pass-cut">{topCut.nom}</div>
                <div className="free-pass-row"><span className="free-pass-k">Dessus</span><span className="free-pass-v">{topCut.passeport.longueur_dessus}</span></div>
                <div className="free-pass-row"><span className="free-pass-k">Côtés</span><span className="free-pass-v">{topCut.passeport.cotes}</span></div>
                <div className="free-pass-blur">
                  <div className="free-pass-row"><span className="free-pass-k">Finition</span><span className="free-pass-v">· · ·</span></div>
                  <div className="free-pass-row"><span className="free-pass-k">À dire</span><span className="free-pass-v">· · ·</span></div>
                  <div className="free-pass-lock">🔒 Premium</div>
                </div>
              </div>
            </section>

            <section className="locked-section">
              <div className="locked-title">Premium</div>
              <div className="locked-list">
                {LOCKED_FEATURES.map((f, i) => (
                  <div className="locked-item" key={i}>
                    <span className="locked-lock">🔒</span>
                    <span className="locked-text">{f}</span>
                  </div>
                ))}
              </div>
              <div className="locked-cta-wrap">
                <button className="btn-main" onClick={() => setView("paywall")}>
                  Débloquer l'accès complet
                </button>
              </div>
            </section>
          </>
        );
      })()}

      {/* ── PAYWALL ── */}
      {view === "paywall" && (
        <section className="paywall">
          <button className="back-btn" onClick={() => setView("result")}>← Retour</button>
          <div className="pw-top">
            <div className="pw-chip">GLOWCUT Premium</div>
            <h2 className="pw-title">Débloquer ton<br />potentiel complet.</h2>
          </div>
          <div className="pw-benefits">
            {BENEFITS.map((b, i) => (
              <div className="pw-benefit" key={i}>
                <span className="pw-check">✔</span>
                <span>{b}</span>
              </div>
            ))}
          </div>
          <div className="pw-plans">
            <div
              className={`pw-plan pw-annual ${selectedPlan === "annual" ? "pw-selected" : ""}`}
              onClick={() => setSelectedPlan("annual")}
              role="button" tabIndex={0}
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
              role="button" tabIndex={0}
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
            Obtenir GLOWCUT Premium
          </button>
          <p className="pw-fine">
            {selectedPlan === "annual" ? "39,99€/an" : "7,99€/mois"} · Sans engagement · Résiliable à tout moment.
          </p>
          <div className="pw-trust">
            <span>🔒 Paiement sécurisé</span>
            <span className="pw-trust-sep">·</span>
            <span>⭐ 5 000+ utilisateurs</span>
            <span className="pw-trust-sep">·</span>
            <span>↩ Remboursé si insatisfait</span>
          </div>
        </section>
      )}

      {/* ── PREMIUM ── */}
      {view === "premium" && result && (() => {
        const baseScore = getCompatScore(result.forme_visage);
        const subScores = getSubScores(result.forme_visage, quizData, baseScore);
        return (
          <>
            <div className="prem-nav">
              <div className="prem-badge">GLOWCUT Premium</div>
              <div className="prem-counter">
                <span className="prem-counter-num">{genCount}</span>
                <span className="prem-counter-max">/20</span>
                <span className="prem-counter-label"> restantes</span>
              </div>
            </div>

            <div className="prem-sub-scores">
              <div className="prem-sub-score"><div className="pss-val">{subScores.stylePotential}</div><div className="pss-label">Style</div></div>
              <div className="prem-sub-score"><div className="pss-val">{subScores.hairPotential}</div><div className="pss-label">Hair</div></div>
              <div className="prem-sub-score"><div className="pss-val">{subScores.groomingPotential}</div><div className="pss-label">Grooming</div></div>
            </div>

            <section className="sim-section">
              <div className="sim-eyebrow">Ta meilleure coupe</div>
              <h2 className="sim-title">{result.coupes[0].nom}</h2>
              <div className="sim-compat-row">
                <div className="sim-compat-bar"><div className="sim-compat-fill" style={{ width: `${getCutCompat(0, baseScore)}%` }} /></div>
                <span className="sim-compat-val">{getCutCompat(0, baseScore)}% compatible</span>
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
                <div className="sim-detail-why"><span className="sim-check">✓</span>Compatible avec : {result.type_cheveux}</div>
                <div className="sim-detail-why"><span className="sim-check">✓</span>Optimisé pour un visage {displayShape(result.forme_visage)}</div>
              </div>
            </section>

            {result.coupes.length >= 2 && (
              <section style={{ marginTop: "20px" }}>
                <Comparateur coupes={result.coupes} baseScore={baseScore} />
              </section>
            )}

            <div className="prem-cuts-head">
              <h3>Toutes tes recommandations</h3>
              <span>{result.coupes.length} coupes</span>
            </div>

            {result.coupes.map((c, i) => {
              const compat = getCutCompat(i, baseScore);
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
                  <ScoreBreakdown i={i} baseScore={baseScore} cutNom={c.nom} />
                  <Passport p={c.passeport} />
                </div>
              );
            })}

            {favorites.length > 0 && (
              <section className="favs-section">
                <div className="favs-label">Mes favoris</div>
                {favorites.map((f, i) => (
                  <div className="fav-item" key={i}>
                    <span>⭐</span><span>{f}</span>
                    <button className="fav-remove" onClick={() => toggleFavorite(f)}>✕</button>
                  </div>
                ))}
              </section>
            )}

            <section style={{ marginTop: "28px" }}>
              <div className="share-label">Partager mes résultats</div>
              <ShareCard forme={result.forme_visage} subScores={subScores} topCutName={result.coupes[0].nom} />
              <p className="share-hint">Fais une capture d'écran pour partager sur TikTok ou Instagram</p>
            </section>

            <button className="btn-ghost" onClick={reset} style={{ marginTop: "28px" }}>Nouvelle analyse</button>
          </>
        );
      })()}
    </main>
  );
}
