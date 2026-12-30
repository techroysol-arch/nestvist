import {
  FREE_MATCHES,
  EXTRA_MATCHES,
  FREE_APPLICATIONS,
  FREE_CREDITS,
} from "../server/plans.mjs";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  ArrowRight,
  ArrowLeft,
  ArrowUp,
  Mail,
  Check,
  CirclePlay,
  Sparkles,
  GraduationCap,
  Menu,
  X,
  FilePenLine,
  CalendarCheck,
  Plane,
  ChevronDown,
  UsersRound,
  Search,
  BadgeCheck,
  Send,
  Bookmark,
} from "lucide-react";
import Spacecraft from "./Spacecraft";
import VistaFilm from "./VistaFilm";
import { FILM_ID } from "./film";
import "./Landing.css";
import "./Scenes.css";
import "./Faq.css";
import "./Illustrations.css";
import "./AiGuide.css";

import {
  NextYes,
  CopilotFilm,
  WorldTour,
  Audacity,
  Compare,
  Beyond,
} from "./Stories";

const copyrightYear = new Date().getFullYear();
const scenes = [
  "Welcome",
  ...(FILM_ID ? ["Our story"] : []),
  "How it works",
  "AI copilot video",
  "Your next yes",
  "Around the world",
  "Our mission",
  "Hidden opportunities",
  "Before and after",
  "Audacity",
  "FAQs",
  "Get started",
];

function useScenes(onGuideScroll) {
  const root = useRef(null);
  useEffect(() => {
    const panels = [...root.current.querySelectorAll(".scene")];
    const dots = [...root.current.querySelectorAll(".scene-nav button")];
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    let frame;
    function update() {
      frame = 0;
      const height = innerHeight;
      const rects = panels.map((panel) => panel.getBoundingClientRect());
      rects.forEach(({ top, bottom }, i) => {
        const active = top <= height / 2 && bottom > height / 2;
        dots[i].setAttribute("aria-current", String(active));
        const panel = panels[i];
        if (panel.id === "how") onGuideScroll(panel, top);
        panel.toggleAttribute("data-visible", bottom > 0 && top < height);
        // Keep tall panels at rest while their content fills the viewport.
        const enter = Math.max(0, Math.min(1, Math.round(top) / height));
        const leave = Math.max(0, Math.min(1, 1 - Math.round(bottom) / height));
        panel.style.setProperty("--in", motion.matches ? 0 : enter.toFixed(4));
        panel.style.setProperty("--out", motion.matches ? 0 : leave.toFixed(4));
      });
    }
    function schedule() {
      if (!frame) frame = requestAnimationFrame(update);
    }
    const observer = new ResizeObserver(schedule);
    observer.observe(root.current);
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    motion.addEventListener("change", schedule);
    update();
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      motion.removeEventListener("change", schedule);
    };
  }, [onGuideScroll]);
  return root;
}

const faq = [
  [
    UsersRound,
    "Who can use NESVIST?",
    "Students, job seekers, founders and professionals can explore scholarships, jobs, internships, grants and fellowships. Browse by category or build a profile for personalized matches.",
  ],
  [
    Sparkles,
    "How are my matches calculated?",
    "NESVIST compares your goals, skills and preferred destinations with each listing. If AI scoring is available, you can request a second assessment. Check the provider’s eligibility criteria before applying.",
  ],
  [
    BadgeCheck,
    "Are these opportunities open now?",
    "The examples on this page illustrate how matching works. Their dates and availability are unverified. Check the provider’s website for current openings.",
  ],
  [
    Bookmark,
    "Can I save an opportunity for later?",
    "Select the bookmark on a listing to add it to Saved Opportunities. Its upcoming deadline will also appear in your Application Calendar.",
  ],
  [
    Send,
    "Where do I submit my application?",
    "Unlock the application link and submit on the provider’s website. Reopening the same link and tracking your progress are free.",
  ],
  [
    Sparkles,
    "What can I do for free?",
    `Each account starts with ${FREE_MATCHES} live match slots per category, ${FREE_APPLICATIONS} application unlocks and ${FREE_CREDITS} credits. One credit adds ${EXTRA_MATCHES} match slots or pays for one more unlock, one AI response or one CV draft. You can buy more credits when you run out.`,
  ],
];

function OrbitArt({ variant, children }) {
  return (
    <figure aria-hidden="true" className={"orbit-art " + variant}>
      <div className="art-ring">
        <span />
      </div>
      {children}
      <Sparkles className="art-star" />
      <span className="art-glint" />
    </figure>
  );
}

const journey = [
  {
    icon: Search,
    tab: "Discover",
    title: "Find opportunities",
    accent: "worldwide.",
    description:
      "NESVIST AI searches the web every week for scholarships, jobs, internships, grants, fellowships and startup programmes.",
    label: "What AI found",
    detail:
      "A Canadian university offers full tuition for a master’s degree in environmental engineering.",
    note: "Find the deadline and the official application link in one place.",
    action: "Explore opportunities",
    page: 1,
  },
  {
    icon: Sparkles,
    tab: "Match",
    title: "See why you",
    accent: "match.",
    description:
      "AI compares your skills, qualifications and goals with each shortlisted opportunity and explains the fit.",
    label: "Why it fits",
    detail:
      "Your engineering degree, work on clean water and goal of studying in Canada align with this scholarship.",
    note: "A match score estimates fit. The provider makes the eligibility decision.",
    action: "Set up your profile",
    page: 10,
  },
  {
    icon: BadgeCheck,
    tab: "Requirements",
    title: "Know what",
    accent: "you need.",
    description:
      "Ask AI to explain who qualifies and turn the provider’s instructions into a document checklist.",
    label: "Your checklist",
    detail:
      "Engineering degree|Official transcript|Letters from two references|500-word statement",
    note: "Confirm the requirements on the university’s website.",
    action: "Ask the assistant",
    page: 9,
  },
  {
    icon: FilePenLine,
    tab: "Prepare",
    title: "Tailor your CV",
    accent: "and application.",
    description:
      "Share your experience with AI to refine CV bullet points, draft a cover letter or get feedback on an essay.",
    label: "A stronger CV bullet",
    detail:
      "Instead of “Helped with water testing,” try “Coordinated weekly water tests at six schools and presented the findings to local leaders.”",
    note: "Use only details you can verify from your own experience.",
    action: "Open application assistant",
    page: 9,
  },
  {
    icon: CalendarCheck,
    tab: "Deadlines",
    title: "Stay ahead of",
    accent: "deadlines.",
    description:
      "Save a match to see its deadline in your calendar. Update each application as you make progress.",
    label: "Your application calendar",
    detail:
      "Your application is marked Preparing while you wait for a reference.",
    note: "Check the provider’s closing time and time zone before you submit.",
    action: "Open application calendar",
    page: 8,
  },
  {
    icon: Send,
    tab: "Apply",
    title: "Apply with",
    accent: "confidence.",
    description:
      "Ask AI to walk you through the application. Follow the official link, review your answers and submit directly to the provider.",
    label: "Your next steps",
    detail:
      "Sign in to the university portal, upload your transcript and statement, then check that both references have arrived.",
    note: "After you submit, save your confirmation and mark the application as Applied in NESVIST.",
    action: "Track my applications",
    page: 6,
  },
];

function GuideExample({ step }) {
  return (
    <div className="guide-card">
      <div className="guide-card-top">
        <GraduationCap />
        <div>
          <small>Illustrative example</small>
          <strong>Clean Water Scholarship</strong>
        </div>
      </div>
      <div className="guide-result">
        <div className="guide-label">
          <step.icon />
          {step.label}
        </div>
        {step.tab === "Match" && (
          <div className="match-meter">
            <b>92% match</b>
            <span />
          </div>
        )}
        {step.tab === "Deadlines" && (
          <div className="guide-date">
            15 May <span>Application deadline</span>
          </div>
        )}
        {step.tab === "Requirements" ? (
          <ul>
            {step.detail.split("|").map((item) => (
              <li key={item}>
                <Check />
                {item}
              </li>
            ))}
          </ul>
        ) : (
          <p>{step.detail}</p>
        )}
        <small>{step.note}</small>
      </div>
    </div>
  );
}

// The spacer supplies the scroll distance independently of the active card's height.
function guideStride(panel) {
  return (
    panel.querySelector(".guide-track").getBoundingClientRect().height /
    (journey.length - 1)
  );
}

function GuideSlide({ launch, index: selected, outgoing = false, go }) {
  const step = journey[selected];
  return (
    <div
      className={outgoing ? "guide-layout leaving" : "guide-layout current"}
      inert={outgoing}
      aria-hidden={outgoing}
    >
      <div className="guide-story" key={step.title}>
        <div className="guide-index">
          STEP 0{selected + 1} <span> / 06</span>
          <div>
            <i
              style={{
                width: ((selected + 1) / journey.length) * 100 + "%",
              }}
            />
          </div>
        </div>
        <h3>
          {step.title} <span>{step.accent}</span>
        </h3>
        <p>{step.description}</p>
        <button className="primary" onClick={() => go(step.page)}>
          {launch ? "Preview matches" : step.action}
          <ArrowRight />
        </button>
      </div>
      <div className="guide-demo">
        <OrbitArt variant="guide-art">
          <div className="art-main">
            <Sparkles />
          </div>
          <div className="art-badge">
            <step.icon />
          </div>
        </OrbitArt>
        <GuideExample key={selected} step={step} />
      </div>
    </div>
  );
}

function AiGuide({ launch, go, Brand, transition, onSettled }) {
  const selected = transition.index;
  const guide = useRef(null);
  function select(index, direction = Math.sign(index - selected)) {
    const panel = guide.current;
    if (index !== selected) panel.dataset.horizontal = String(direction);
    window.scrollBy({
      top: panel.getBoundingClientRect().top + guideStride(panel) * index,
      behavior: "instant",
    });
  }
  const touch = useRef(null);
  function move(delta) {
    select((selected + delta + journey.length) % journey.length, delta);
  }
  return (
    <div
      className="scene process ai-guide"
      ref={guide}
      id="how"
      role="region"
      aria-labelledby="ai-heading"
      onKeyDown={(event) => {
        if (event.key === "ArrowRight" || event.key === "ArrowLeft") {
          event.preventDefault();
          move(event.key === "ArrowRight" ? 1 : -1);
        }
      }}
    >
      <div className="guide-stage">
        <div className="wrap guide-wrap">
          <h2 id="ai-heading">
            How <Brand inline /> works
          </h2>
          <div className="guide-navigation">
            <div className="guide-options">
              {journey.map(({ tab, icon: Icon }, index) => (
                <button
                  type="button"
                  key={tab}
                  aria-label={tab}
                  aria-pressed={selected === index}
                  aria-controls="ai-example"
                  onClick={() => select(index)}
                >
                  <Icon />
                  <span>{tab}</span>
                </button>
              ))}
            </div>
            <div className="guide-arrows">
              <button aria-label="Previous step" onClick={() => move(-1)}>
                <ArrowLeft />
              </button>
              <button aria-label="Next step" onClick={() => move(1)}>
                <ArrowRight />
              </button>
            </div>
          </div>
          <div
            className="guide-window"
            data-axis={transition.axis}
            onAnimationEnd={(e) => {
              if (e.animationName === "guide-out") onSettled();
            }}
            style={{ "--direction": transition.direction }}
            id="ai-example"
            aria-live="polite"
            aria-atomic="true"
            onTouchStart={(e) => {
              touch.current = e.touches.length === 1 ? e.touches[0] : null;
            }}
            onTouchEnd={(e) => {
              const start = touch.current;
              touch.current = null;
              if (!start) return;
              const dx = e.changedTouches[0].clientX - start.clientX;
              const dy = e.changedTouches[0].clientY - start.clientY;
              if (Math.abs(dx) > 55 && Math.abs(dx) > Math.abs(dy) * 1.6)
                move(dx < 0 ? 1 : -1);
            }}
          >
            {transition.previous !== null && (
              <GuideSlide
                launch={launch}
                index={transition.previous}
                outgoing
                go={go}
                key={transition.previous}
              />
            )}
            <GuideSlide
              launch={launch}
              index={selected}
              go={go}
              key={selected}
            />
          </div>
        </div>
        <div className="guide-scroll-line" aria-hidden="true" />
      </div>
      <div
        className="guide-track"
        aria-hidden="true"
        style={{ height: (journey.length - 1) * 68 + "svh" }}
      />
    </div>
  );
}

function Faq() {
  const [active, setActive] = useState(0);
  return (
    <div
      className="scene faq"
      role="region"
      aria-label="Frequently asked questions"
    >
      <div className="wrap faq-layout">
        <div className="faq-intro">
          <OrbitArt variant="faq-art">
            <div className="faq-bubble">
              <strong key={active}>?</strong>
            </div>
            <div className="faq-reply" key={"reply" + active}>
              <span />
              <span />
              <span />
            </div>
            <span className="answer-ripple" key={active} />
          </OrbitArt>
          <h2>
            Your questions,
            <br />
            <span>answered.</span>
          </h2>
        </div>
        <div className="questions">
          {faq.map(([Icon, q, a], i) => {
            const expanded = active === i;
            return (
              <div key={q} className="faq-item">
                <h3>
                  <button
                    id={"question-" + i}
                    aria-expanded={expanded}
                    aria-controls={"answer-" + i}
                    onClick={() => setActive(expanded ? -1 : i)}
                  >
                    <Icon />
                    {q}
                    <span aria-hidden="true" className="faq-toggle" />
                  </button>
                </h3>
                <div
                  className="faq-answer"
                  id={"answer-" + i}
                  aria-hidden={!expanded}
                >
                  <div>
                    <p>{a}</p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
function Globe({ all, show }) {
  return (
    <div className="atlas" aria-label="Example opportunity matches">
      <img className="earth" src="/world.svg" alt="" />
      <svg viewBox="0 0 620 565" className="routes" aria-hidden="true">
        <g fill="none" stroke="#609bff" strokeWidth="1.2">
          <ellipse
            cx="320"
            cy="284"
            rx="304"
            ry="123"
            transform="rotate(-22 320 284)"
            strokeDasharray="5 6"
          />
          <path
            d="M48 223 Q280 -21 521 167 M125 351 Q300 574 570 271"
            opacity=".45"
          />
          <path
            d="M120 296 Q194 113 346 183 Q511 275 453 437 M120 296 Q224 210 352 374"
            stroke="white"
            strokeWidth="2"
          />
        </g>
        {[
          [120, 296],
          [346, 183],
          [453, 437],
          [352, 374],
          [521, 167],
        ].map(([cx, cy]) => (
          <g key={cx} transform={"translate(" + cx + " " + cy + ")"}>
            <circle r="15" fill="#2164ff" opacity=".2" />
            <circle r="7" fill="#2062ff" stroke="white" strokeWidth="3" />
          </g>
        ))}
      </svg>
      <Plane className="flight" />
      <small className="example-label">Sample matches</small>
      {[0, 1, 6].map((id, i) => {
        const o = all.find((x) => x.id === id);
        return (
          o && (
            <button
              key={id}
              className={"preview pin" + i}
              onClick={() => show(o)}
            >
              <img src={"/" + o.domain + ".png"} alt="" />
              <div>
                <strong>{o.org}</strong>
                <span>{o.title}</span>
                <small>
                  <Sparkles />
                  {o.score}% Match
                </small>
              </div>
            </button>
          )
        );
      })}
    </div>
  );
}
export default function Landing({
  launch = false,
  accountAction,
  signedIn = false,
  Brand,
  go,
  show,
  demo,
  all,
  hash,
  menu,
  open,
}) {
  const [guideStep, setGuideStep] = useState({
    index: 0,
    previous: null,
    direction: 1,
    axis: "vertical",
  });
  const syncGuide = useCallback((panel, top) => {
    const last = journey.length - 1;
    const position = Math.max(0, Math.min(last, -top / guideStride(panel)));
    const index = Math.round(position);
    const previous = Number(panel.dataset.step || 0);
    if (previous !== index) {
      panel.dataset.step = String(index);
      const horizontal = Number(panel.dataset.horizontal);
      delete panel.dataset.horizontal;
      setGuideStep({
        index,
        previous: matchMedia("(prefers-reduced-motion: reduce)").matches
          ? null
          : previous,
        direction: horizontal || Math.sign(index - previous),
        axis: horizontal ? "horizontal" : "vertical",
      });
    }
    panel.style.setProperty("--travel", (position - index).toFixed(3));
    panel.style.setProperty(
      "--completion",
      ((position + 1) / journey.length).toFixed(4),
    );
  }, []);
  const root = useScenes(syncGuide);
  function jump(index) {
    root.current.querySelectorAll(".scene")[index].scrollIntoView({
      behavior: matchMedia("(prefers-reduced-motion: reduce)").matches
        ? "instant"
        : "smooth",
    });
  }
  useEffect(() => {
    if (hash === "#how") document.getElementById("how")?.scrollIntoView();
  }, [hash]);
  function start() {
    open(false);
    if (signedIn) go(1);
    else if (accountAction) accountAction("signup");
    else if (launch) go(1);
    else if (demo) show("signup");
    else go(0);
  }
  const cta = (
    <button className="primary" onClick={start}>
      {signedIn || (launch && !accountAction) ? "Preview matches" : demo ? "Sign Up" : "Dashboard"}{" "}
      <ArrowRight />
    </button>
  );
  const how = (
    <a href="#how" onClick={() => open(false)}>
      How It Works
    </a>
  );
  return (
    <div className="site" ref={root}>
      <div
        className="scene-nav"
        role="navigation"
        aria-label="Landing page sections"
      >
        {scenes.map((label, i) => (
          <button
            key={label}
            title={label}
            aria-label={"Go to " + label}
            onClick={() => jump(i)}
          />
        ))}
      </div>
      <div className="scene opening">
        <div className="mast">
          <div className="wrap">
            <Brand />
            <div className={"navigation " + (menu ? "expanded" : "")}>
              <button onClick={() => go(1)}>Discover Opportunities</button>
              {how}
              <button
                onClick={() => {
                  open(false);
                  jump(scenes.indexOf("AI copilot video"));
                }}
              >
                Watch demo
              </button>
              {["Students", "Professionals", "Entrepreneurs"].map((t, i) => (
                <button key={t} onClick={() => go(i + 2)}>
                  For {t}
                </button>
              ))}
            </div>
            {demo && (!launch || accountAction) && !signedIn && (
              <button
                onClick={() => {
                  open(false);
                  if (accountAction) accountAction("signin");
                  else show("signin");
                }}
              >
                Sign In
              </button>
            )}
            {signedIn ? <button onClick={() => accountAction("signout")}>Sign Out</button> : cta}
            <button
              className="hamburger"
              aria-label="Toggle navigation"
              aria-expanded={menu}
              onClick={() => open(!menu)}
            >
              {menu ? <X /> : <Menu />}
            </button>
          </div>
        </div>
        <div className="sky">
          <div className="wrap hero">
            <div className="intro">
              <div className="eyebrow">
                <Sparkles /> AI-powered opportunity discovery
              </div>
              <h1>
                The World’s
                <br />
                Opportunities.
                <br />
                <span>Matched to You.</span>
              </h1>
              <p>
                NESVIST AI searches the web for scholarships, jobs, internships,
                grants and fellowships worldwide. See why you match, what you
                need and how to apply.
              </p>
              <div className="actions">
                <button className="primary" onClick={() => go(1)}>
                  Discover Opportunities <ArrowRight />
                </button>
                <a href="#how">
                  <CirclePlay />
                  How It Works
                </a>
              </div>
            </div>
            <Globe {...{ all, show }} />
          </div>
        </div>
        <button className="scroll-cue" onClick={() => jump(1)}>
          Scroll to explore <ChevronDown />
        </button>
      </div>
      {FILM_ID && <VistaFilm id={FILM_ID} Brand={Brand} />}
      <AiGuide
        launch={launch}
        go={go}
        Brand={Brand}
        transition={guideStep}
        onSettled={() =>
          setGuideStep((value) =>
            value === guideStep ? { ...value, previous: null } : value,
          )
        }
      />
      <CopilotFilm />
      <NextYes />
      <WorldTour />
      <div className="scene universe">
        <div className="stars" aria-hidden="true" />
        <div className="trajectory">
          <Spacecraft />
        </div>
        <blockquote className="discovery-quote">
          “A child who doesn’t know that spaceships exist{" "}
          <span>can’t dream of becoming an astronaut.”</span>
        </blockquote>
      </div>
      <Beyond />
      <Compare />
      <Audacity />
      <Faq />
      <div className="scene finale">
        <div className="closing">
          <OrbitArt variant="launch-art">
            <div className="art-main">
              <Send />
            </div>
          </OrbitArt>
          <h2>
            Discover More.
            <br />
            <span>Go Further.</span>
          </h2>
          {cta}
        </div>
        <footer className="site-footer">
          <div className="wrap">
            <div className="footer-grid">
              <div className="footer-intro">
                <Brand />
                <p>Discover global opportunities and apply with guidance from NESVIST AI.</p>
              </div>
              <div>
                <h3>Explore</h3>
                {how}
                {FILM_ID && <button onClick={() => jump(scenes.indexOf("Our story"))}>Our story</button>}
                <button onClick={() => jump(scenes.indexOf("FAQs"))}>FAQs</button>
                {!launch && <button onClick={() => go(0)}>Dashboard</button>}
              </div>
              <div>
                <h3>Follow us</h3>
                <div className="social-links">
                  <a aria-label="LinkedIn" href="https://www.linkedin.com/nesvist.com" target="_blank" rel="noopener noreferrer">
                    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                      <path d="M3 1h18a2 2 0 0 1 2 2v18a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V3a2 2 0 0 1 2-2M5 9v10h3V9zm1.5-5a1.8 1.8 0 1 0 0 3.6 1.8 1.8 0 0 0 0-3.6M10 9v10h3v-5.3c0-3 4-3.4 4 0V19h3v-6.2c0-4.8-5-5-7-2.5V9z" fillRule="evenodd"/>
                    </svg>
                  </a>
                  <a aria-label="Facebook" href="https://www.facebook.com/nesvist.com" target="_blank" rel="noopener noreferrer">
                    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                      <path d="M23 12a11 11 0 1 0-12.7 10.87V15H7.5v-3h2.8V9.6c0-2.8 1.7-4.4 4.3-4.4 1.2 0 2.4.2 2.4.2v2.8h-1.5c-1.4 0-1.8.8-1.8 1.7V12h3.1l-.5 3h-2.6v7.87A11 11 0 0 0 23 12"/>
                    </svg>
                  </a>
                  <a aria-label="Instagram" href="https://www.instagram.com/nesvist.com" target="_blank" rel="noopener noreferrer">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                      <rect x="2" y="2" width="20" height="20" rx="6"/>
                      <circle cx="12" cy="12" r="4.6"/>
                      <circle cx="18" cy="6" r="1.3" fill="currentColor" stroke="none"/>
                    </svg>
                  </a>
                </div>
              </div>
              <div className="footer-contact">
                <h3>Contact us</h3>
                <a href="mailto:ema@nesvist.com"><Mail />ema@nesvist.com</a>
                {!launch && <button onClick={() => go(14)}>Help &amp; Support</button>}
              </div>
            </div>
            <div className="footer-base">
              <span>© {copyrightYear} NESVIST. All rights reserved.</span>
              <div className="legal-links">
                <a href="/terms.html">Terms and Conditions</a>
                <a href="/privacy.html">Privacy Policy</a>
              </div>
              <button onClick={() => jump(0)}>Back to top <ArrowUp /></button>
            </div>
          </div>
        </footer>
      </div>
    </div>
  );
}
