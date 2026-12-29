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
  Check,
  CirclePlay,
  Sparkles,
  GraduationCap,
  BriefcaseBusiness,
  HandCoins,
  Award,
  Menu,
  X,
  FilePenLine,
  CalendarCheck,
  Plane,
  ChevronDown,
  UsersRound,
  Globe2,
  MapPin,
  Compass,
  Search,
  BadgeCheck,
  Send,
  Bookmark,
} from "lucide-react";
import Spacecraft from "./Spacecraft";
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

const scenes = [
  "Welcome",
  "How it works",
  "AI copilot video",
  "Your next yes",
  "Organizations",
  "Around the world",
  "Our mission",
  "Categories",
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

const categories = [
  [
    GraduationCap,
    "Scholarships",
    "Find funding for your next degree or research project.",
  ],
  [
    BriefcaseBusiness,
    "Jobs & Internships",
    "Explore global internships, remote roles and graduate jobs.",
  ],
  [
    HandCoins,
    "Grants & Funding",
    "Find grants and accelerators for your startup.",
  ],
  [Award, "Fellowships", "Join leadership and exchange programmes abroad."],
];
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
    `Each account starts with ${FREE_MATCHES} live match slots, ${FREE_APPLICATIONS} application unlocks and ${FREE_CREDITS} credits. One credit adds ${EXTRA_MATCHES} match slots or pays for one more unlock, one AI response or one CV draft. You can buy more credits when you run out.`,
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
    if (launch) go(1);
    else if (demo) show("signup");
    else go(0);
  }
  const cta = (
    <button className="primary" onClick={start}>
      {launch ? "Preview matches" : demo ? "Get Started" : "Dashboard"}{" "}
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
                  jump(2);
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
            {demo && !launch && (
              <button
                onClick={() => {
                  open(false);
                  show("signin");
                }}
              >
                Sign In
              </button>
            )}
            {cta}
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
      <div className="scene organizations">
        <div className="partners wrap">
          <OrbitArt variant="world-art">
            <div className="art-main">
              <Globe2 />
            </div>
            <div className="art-badge">
              <MapPin />
            </div>
          </OrbitArt>
          <h2>Where could you go?</h2>
          <small>
            Explore example opportunities from leading organizations worldwide
          </small>
          <div>
            {[
              ["ox.ac.uk", "University of Oxford"],
              ["google.com", "Google"],
              ["spotify.com", "Spotify"],
              ["mit.edu", "MIT"],
              ["stripe.com", "Stripe"],
              ["un.org", "United Nations"],
            ].map(([d, t]) => (
              <button key={t} onClick={() => go(1, t)}>
                <img src={"/" + d + ".png"} alt="" />
                {t}
              </button>
            ))}
          </div>
        </div>
      </div>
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
      <div className="scene band">
        <div className="wrap block">
          <OrbitArt variant="explore-art">
            <div className="art-main">
              <Compass />
            </div>
            <div className="art-badge">
              <Search />
            </div>
          </OrbitArt>
          <h2>Explore by category</h2>
          <div className="categories">
            {categories.map(([Icon, title, text], i) => (
              <button
                key={title}
                className={"color" + i}
                onClick={() => go(i + 2)}
              >
                <i>
                  <Icon />
                </i>
                <h3>{title}</h3>
                <p>{text}</p>
                <ArrowRight />
              </button>
            ))}
          </div>
        </div>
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
        <footer className="wrap">
          <Brand />
          {how}
          {launch ? (
            <button onClick={() => jump(0)}>Back to top</button>
          ) : (
            <button onClick={() => go(0)}>Dashboard</button>
          )}
          {launch ? (
            <button onClick={() => jump(scenes.indexOf("FAQs"))}>FAQs</button>
          ) : (
            <button onClick={() => go(14)}>Help & Support</button>
          )}
        </footer>
      </div>
    </div>
  );
}
