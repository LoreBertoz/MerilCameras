// home.jsx — Meril homepage AI concierge
// 3 questions → kit recommendation → continue to kit page

// ── Kit definitions (matched to knowledge base personas) ──
const KITS = {
  URBAN: {
    name: "URBAN",
    tagline: "For the way you move through a city.",
    persona: "Isabel — Social Media Manager, Milan",
    description: "A 35mm prime, pocketable body, and rope strap. Spontaneous, fast, ready when you are. The kit for street, travel, and the people you actually meet.",
    features: ["35mm f/2 prime · sealed", "Pocketable 540g body", "Cloud sync · instant share"],
    color: "#d9d9d9",
    accent: "#bca999",
    image: "assets/kit-urban.png"
  },
  PORTRAIT: {
    name: "PORTRAIT",
    tagline: "For the faces and feelings.",
    persona: "Elena — Wedding photographer, Florence",
    description: "85mm portrait glass, colour science tuned for skin, an atelier you grow with. The kit for portraits, weddings, lifestyle, and the emotion in between.",
    features: ["85mm f/1.4 portrait", "Skin-tone colour science", "Atelier upgrade path"],
    color: "#fae9e3",
    accent: "#b8a097",
    image: "assets/kit-portrait.png"
  },
  OUTDOOR: {
    name: "OUTDOOR",
    tagline: "For the trip you can't afford to miss.",
    persona: "Marcus — Nature photographer, Munich",
    description: "70–200 telephoto, IP54 sealed body, proactive maintenance, and a Global ID that brings a loaner anywhere on earth. The kit for wildlife, expeditions, and weather.",
    features: ["70–200 f/2.8 telephoto", "IP54 sealed · −10° to 45°C", "Global ID · loaner everywhere"],
    color: "#baced1",
    accent: "#94a9ac",
    image: "assets/kit-outdoor.png"
  }
};

// ── Questions ────────────────────────────────────────────
// Each answer scores one or more kits. Sum across questions; highest wins.
const QUESTIONS = [
{
  q: "What pulls you out the door with a camera?",
  hint: "Pick the one that comes closest. There's no wrong answer.",
  answers: [
  {
    title: "Cities, streets, the people in them",
    desc: "Light through a doorway. A stranger's profile. Tables outside cafés.",
    scores: { URBAN: 3, PORTRAIT: 1, OUTDOOR: 0 },
    icon: "city"
  },
  {
    title: "Faces, weddings, lifestyle work",
    desc: "Portraits, ceremonies, the moments between the posed ones.",
    scores: { URBAN: 0, PORTRAIT: 3, OUTDOOR: 0 },
    icon: "portrait"
  },
  {
    title: "Mountains, wildlife, the wide outside",
    desc: "Days in the wild. Long lenses, weather, things that don't pose.",
    scores: { URBAN: 0, PORTRAIT: 0, OUTDOOR: 3 },
    icon: "mountain"
  }]

},
{
  q: "Where will the camera spend most of its life?",
  hint: "Think about a typical week with it in your hand.",
  answers: [
  {
    title: "On me, in a small bag, everywhere",
    desc: "I want it close enough to pull out in two seconds.",
    scores: { URBAN: 3, PORTRAIT: 1, OUTDOOR: 0 },
    icon: "bag"
  },
  {
    title: "On planned shoots, indoors or out",
    desc: "I set up. I take my time. The work matters.",
    scores: { URBAN: 0, PORTRAIT: 3, OUTDOOR: 1 },
    icon: "studio"
  },
  {
    title: "On trips, often somewhere remote",
    desc: "Dust, cold, humidity. Hours from the nearest shop.",
    scores: { URBAN: 0, PORTRAIT: 0, OUTDOOR: 3 },
    icon: "tent"
  }]

},
{
  q: "When you press the shutter, what matters most?",
  hint: "Different photographers, different priorities.",
  answers: [
  {
    title: "Speed and spontaneity",
    desc: "Get it before it's gone. Lightness wins.",
    scores: { URBAN: 3, PORTRAIT: 0, OUTDOOR: 1 },
    icon: "spark"
  },
  {
    title: "Colour, skin, feeling",
    desc: "I'd rather have one image with soul than ten that are sharp.",
    scores: { URBAN: 1, PORTRAIT: 3, OUTDOOR: 0 },
    icon: "heart"
  },
  {
    title: "Reach and reliability",
    desc: "Sharp at 200mm, in a downpour, every time.",
    scores: { URBAN: 0, PORTRAIT: 0, OUTDOOR: 3 },
    icon: "compass"
  }]

}];


// ── Icon set ─────────────────────────────────────────────
const Icon = ({ name }) => {
  const s = { fill: "none", stroke: "currentColor", strokeWidth: 1.2, strokeLinecap: "round", strokeLinejoin: "round" };
  switch (name) {
    case "city":
      return (
        <svg viewBox="0 0 36 36" width="36" height="36" {...s}>
          <rect x="6" y="14" width="7" height="16" />
          <rect x="15" y="8" width="6" height="22" />
          <rect x="23" y="18" width="7" height="12" />
          <circle cx="9.5" cy="18" r="0.6" fill="currentColor" stroke="none" />
          <circle cx="18" cy="14" r="0.6" fill="currentColor" stroke="none" />
          <circle cx="18" cy="20" r="0.6" fill="currentColor" stroke="none" />
          <circle cx="26.5" cy="22" r="0.6" fill="currentColor" stroke="none" />
        </svg>);

    case "portrait":
      return (
        <svg viewBox="0 0 36 36" width="36" height="36" {...s}>
          <circle cx="18" cy="14" r="6" />
          <path d="M6 30 c2 -6 7 -8 12 -8 s10 2 12 8" />
        </svg>);

    case "mountain":
      return (
        <svg viewBox="0 0 36 36" width="36" height="36" {...s}>
          <path d="M3 28 L13 14 L19 22 L24 17 L33 28 Z" />
          <circle cx="27" cy="8" r="2.5" />
        </svg>);

    case "bag":
      return (
        <svg viewBox="0 0 36 36" width="36" height="36" {...s}>
          <rect x="8" y="14" width="20" height="14" rx="3" />
          <path d="M14 14 V11 a4 4 0 0 1 8 0 V14" />
        </svg>);

    case "studio":
      return (
        <svg viewBox="0 0 36 36" width="36" height="36" {...s}>
          <rect x="6" y="8" width="24" height="18" />
          <path d="M6 26 L11 30 M30 26 L25 30" />
          <circle cx="18" cy="17" r="3" />
        </svg>);

    case "tent":
      return (
        <svg viewBox="0 0 36 36" width="36" height="36" {...s}>
          <path d="M4 28 L18 6 L32 28 Z" />
          <path d="M14 28 L18 20 L22 28" />
        </svg>);

    case "spark":
      return (
        <svg viewBox="0 0 36 36" width="36" height="36" {...s}>
          <path d="M18 6 L20 16 L30 18 L20 20 L18 30 L16 20 L6 18 L16 16 Z" />
        </svg>);

    case "heart":
      return (
        <svg viewBox="0 0 36 36" width="36" height="36" {...s}>
          <path d="M18 28 C 6 20 6 10 12 8 c 3 -1 5 1 6 3 c 1 -2 3 -4 6 -3 c 6 2 6 12 -6 20 Z" />
        </svg>);

    case "compass":
      return (
        <svg viewBox="0 0 36 36" width="36" height="36" {...s}>
          <circle cx="18" cy="18" r="11" />
          <path d="M14 22 L18 11 L22 22 L18 19 Z" fill="currentColor" stroke="currentColor" />
        </svg>);

    default:
      return null;
  }
};

// ── Concierge orb ────────────────────────────────────────
const Orb = () => <div className="orb" aria-hidden="true" />;

// ── Mini camera (now a 2D snapshot of the 3D model) ──────
const MiniCamera = ({ kit }) =>
<img src={kit.image} alt={`Meril M1 · ${kit.name} kit`} className="mini-camera" />;


// ── Drag icon for cta ────────────────────────────────────
const Arrow = () =>
<svg width="14" height="10" viewBox="0 0 14 10" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
    <path d="M1 5 L13 5" />
    <path d="M9 1 L13 5 L9 9" />
  </svg>;


// ── Brand mark ───────────────────────────────────────────
const Mark = () =>
<svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true">
    <circle cx="12" cy="12" r="7.5" fill="none" stroke="#1a1a1c" strokeWidth="0.8" />
    <circle cx="12" cy="12" r="3.8" fill="#1a1a1c" />
    <circle cx="12" cy="12" r="1.6" fill="#f7f6f3" />
  </svg>;


// ── Explore-all-kits section (below the quiz) ──────────
const KIT_TABLE = {
  URBAN: { lens: "35mm f/2 prime", weight: "540 g", build: "IP54 sealed", price: "€2,200", bestFor: "Street · travel · cities", persona: "Isabel · Milan", quote: "My Urban goes everywhere. It's the first camera that hasn't felt in the way." },
  PORTRAIT: { lens: "85mm f/1.4 portrait", weight: "720 g", build: "Sealed barrel", price: "€2,400", bestFor: "Faces · weddings · lifestyle", persona: "Elena · Florence", quote: "The Portrait gave me back colour science I trust. It's a darkroom in my hand." },
  OUTDOOR: { lens: "70–200 f/2.8 telephoto", weight: "1180 g", build: "IP54 · −10°C to 45°C", price: "€3,500", bestFor: "Wildlife · trips · weather", persona: "Marcus · Munich", quote: "Outdoor went to Iceland with me in February. It didn't blink." }
};

const CompareCell = ({ children }) => <div className="compare-cell">{children}</div>;

const ExploreKits = () => {
  const order = ["URBAN", "PORTRAIT", "OUTDOOR"];
  return (
    <section className="explore-kits">
      <div className="explore-eyebrow">
        <span />
        <span>Explore all three kits</span>
        <span />
      </div>
      <h2 className="explore-title">
        Three Merils.<br />
        <span className="italic">One body. Three lives.</span>
      </h2>
      <p className="explore-sub">
        Each kit is the same M1 chassis, tuned around one way of seeing.
        Pick the one you'd live with — swap accessories later.
      </p>

      {/* Kit cards */}
      <div className="kit-cards">
        {order.map((k) => {
          const kit = KITS[k];
          const info = KIT_TABLE[k];
          return (
            <a key={k} className="kit-card" href={`kit.html?kit=${k}`}>
              <div className="kit-card-media" style={{ background: `linear-gradient(135deg, ${kit.color}, ${kit.accent})` }}>
                <img src={kit.image} alt={`Meril M1 · ${k} kit`} />
              </div>
              <div className="kit-card-body">
                <div className="kit-card-name">
                  <span className="kit-card-name-text">{k}</span>
                  <span className="kit-card-price">{info.price}</span>
                </div>
                <div className="kit-card-tag">{kit.tagline}</div>
                <ul className="kit-card-feats">
                  <li><span className="f-label">Lens</span><span>{info.lens}</span></li>
                  <li><span className="f-label">Weight</span><span>{info.weight}</span></li>
                  <li><span className="f-label">Best for</span><span>{info.bestFor}</span></li>
                </ul>
                <div className="kit-card-cta">
                  <span>See the {k.toLowerCase()} kit</span>
                  <Arrow />
                </div>
              </div>
            </a>);

        })}
      </div>

      {/* Comparison table */}
      <div className="compare">
        <div className="compare-head">
          <h3>Side by side</h3>
          <span className="explore-num">04 · COMPARE</span>
        </div>
        <div className="compare-grid">
          <div className="compare-row compare-row-head">
            <CompareCell></CompareCell>
            {order.map((k) => <CompareCell key={k}><strong>{k}</strong></CompareCell>)}
          </div>
          {[
          ["Lens", (k) => KIT_TABLE[k].lens],
          ["Weight", (k) => KIT_TABLE[k].weight],
          ["Build", (k) => KIT_TABLE[k].build],
          ["Best for", (k) => KIT_TABLE[k].bestFor],
          ["Persona", (k) => KIT_TABLE[k].persona],
          ["Price", (k) => <strong>{KIT_TABLE[k].price}</strong>]].
          map(([label, fn]) =>
          <div key={label} className="compare-row">
              <CompareCell><span className="compare-label">{label}</span></CompareCell>
              {order.map((k) => <CompareCell key={k}>{fn(k)}</CompareCell>)}
            </div>
          )}
        </div>
      </div>

      {/* Testimonials */}
      <div className="testimonials">
        <div className="compare-head">
          <h3>From people who already shoot with one</h3>
          <span className="explore-num">05 · WORD OF MOUTH</span>
        </div>
        <div className="testimonials-grid">
          {order.map((k) =>
          <figure key={k} className="testimonial">
              <blockquote>“{KIT_TABLE[k].quote}”</blockquote>
              <figcaption>
                <span className="testimonial-name">{KIT_TABLE[k].persona}</span>
                <span className="testimonial-kit">M1 · {k} kit</span>
              </figcaption>
            </figure>
          )}
        </div>
      </div>
    </section>);

};

// ── Main App ─────────────────────────────────────────────
function App() {
  // step: 0 = intro, 1-3 = questions, 4 = reveal
  const [step, setStep] = React.useState(0);
  const [answers, setAnswers] = React.useState([]); // array of {kit-scored}

  const start = () => setStep(1);
  const skip = () => setStep(4);

  const answer = (a) => {
    const next = [...answers, a.scores];
    setAnswers(next);
    if (step >= 3) {
      // Last question — reveal next render via useEffect or directly
      setStep(4);
    } else {
      setStep(step + 1);
    }
  };

  const restart = () => {
    setAnswers([]);
    setStep(0);
  };

  // Compute winning kit from accumulated scores
  const winningKit = React.useMemo(() => {
    if (answers.length === 0) return "URBAN"; // default
    const totals = { URBAN: 0, PORTRAIT: 0, OUTDOOR: 0 };
    answers.forEach((a) => {
      Object.keys(a).forEach((k) => {
        totals[k] = (totals[k] || 0) + a[k];
      });
    });
    return Object.keys(totals).reduce((a, b) => totals[b] > totals[a] ? b : a);
  }, [answers]);

  const kit = KITS[winningKit];

  return (
    <div className="home-shell">
      {/* Nav */}
      <nav className="home-nav">
        <div className="home-nav-mark">
          <Mark />
          <span>MERIL</span>
        </div>
        <div className="home-nav-mid">
          <a>Cameras</a>
          <a>Academy</a>
          <a>Stores</a>
          <a>Support</a>
        </div>
        <div className="home-nav-right">
          <a>Sign in</a>
        </div>
      </nav>

      <main className="home-main">
        {/* INTRO */}
        {step === 0 &&
        <div className="intro">
            <div className="meril-wordmark" style={{ fontWeight: "300", fontSize: "120px", fontFamily: "sans-serif" }}>MERIL</div>
            <div className="intro-eyebrow">Meril Concierge</div>
            <h1 className="intro-title">
              The first camera brand <b style={{ fontFamily: "Helvetica" }}>THAT CARES</b><br />how you actually shoot.
            </h1>
            <p className="intro-sub" style={{ fontSize: "24px" }}>Three questions.
We'll match you with the Meril kit built for you

          </p>
            <div style={{ display: "flex", gap: 20, alignItems: "center" }}>
              <button className="intro-cta" onClick={start}>
                Start <Arrow />
              </button>
              <button className="intro-skip" onClick={skip}>
                Skip → browse all kits
              </button>
            </div>
          </div>
        }

        {/* QUESTIONS */}
        {step >= 1 && step <= 3 &&
        <div className="quiz" key={`q-${step}`}>
            <div className="quiz-progress">
              <span>Question {step} of 3</span>
              <span className="quiz-progress-bar">
                {[1, 2, 3].map((n) =>
              <i key={n} className={n < step ? "done" : n === step ? "active" : ""} />
              )}
              </span>
            </div>

            <div className="quiz-q">
              <div className="quiz-concierge">
                <Orb />
                <div className="quiz-concierge-label">Meril Concierge</div>
              </div>
              <h2 className="quiz-title">{QUESTIONS[step - 1].q}</h2>
              <div className="quiz-hint">{QUESTIONS[step - 1].hint}</div>
            </div>

            <div className="quiz-answers">
              {QUESTIONS[step - 1].answers.map((a, i) =>
            <button
              key={i}
              className="quiz-answer"
              onClick={() => answer(a)}>
              
                  <span className="quiz-answer-num">{String(i + 1).padStart(2, "0")}</span>
                  <span className="quiz-answer-icon"><Icon name={a.icon} /></span>
                  <span className="quiz-answer-title">{a.title}</span>
                  <span className="quiz-answer-desc">{a.desc}</span>
                </button>
            )}
            </div>
          </div>
        }

        {/* REVEAL */}
        {step === 4 &&
        <div className="reveal">
            <div className="reveal-eyebrow">We made you the {kit.name} kit</div>
            <h1 className="reveal-title">
              {kit.tagline}
            </h1>

            <div className="reveal-card">
              <div className="reveal-card-mock" style={{ background: `linear-gradient(135deg, ${kit.color}, ${kit.accent})` }}>
                <MiniCamera kit={kit} />
              </div>
              <div className="reveal-card-body">
                <span className="tag">{kit.persona}</span>
                <h3>Meril M1 · {kit.name} Kit</h3>
                <p>{kit.description}</p>
                <ul>
                  {kit.features.map((f, i) => <li key={i}>{f}</li>)}
                </ul>
                <a href={`kit.html?kit=${kit.name}`} className="reveal-cta">
                  See your Meril <Arrow />
                </a>
              </div>
            </div>

            <div className="reveal-secondary">
              <button className="reveal-link" onClick={restart}>← Try different answers</button>
              <button className="reveal-link" onClick={skip}>Browse all three kits</button>
            </div>
          </div>
        }
      </main>

      <ExploreKits />

      <footer className="home-foot">
        <span>© 2026 MERIL CAMERAS</span>
        <span>HANDMADE · MILAN · WETZLAR · KYOTO</span>
        <span>EN · IT</span>
      </footer>
    </div>);

}

ReactDOM.createRoot(document.getElementById("root")).render(<App />);