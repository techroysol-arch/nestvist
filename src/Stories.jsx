import { useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  BadgeCheck,
  CalendarCheck,
  ClipboardList,
  Compass,
  FilePenLine,
  FlaskConical,
  GraduationCap,
  HeartHandshake,
  MapPin,
  Mic2,
  Palette,
  Plane,
  Search,
  Sparkles,
  Ticket,
} from "lucide-react";
import "./Stories.css";

function Controls({ index, set, total, name }) {
  return (
    <div className="story-controls">
      <button
        aria-label={"Previous " + name}
        onClick={() => set((index + total - 1) % total)}
      >
        <ArrowLeft />
      </button>
      <span>
        0{index + 1} <i>/ 0{total}</i>
      </span>
      <button
        aria-label={"Next " + name}
        onClick={() => set((index + 1) % total)}
      >
        <ArrowRight />
      </button>
    </div>
  );
}
const letters = [
  [
    "Graduate admissions",
    "You’re going to Oxford.",
    "We’re delighted to offer you a place on our master’s programme. We look forward to welcoming you in October.",
    "Oxford, UK",
  ],
  [
    "Scholarships",
    "Your degree is funded.",
    "Your scholarship covers tuition and living expenses for two years of study in Canada.",
    "Montréal, Canada",
  ],
  [
    "Global internships",
    "Welcome to the team.",
    "We’d love you to join our design team for a paid summer internship. You can work from home.",
    "Remote",
  ],
  [
    "Startup grants",
    "Your idea won $50,000.",
    "The panel has selected your startup for a grant to build and test your first prototype.",
    "Founder programme",
  ],
  [
    "Conference travel",
    "Your flight is covered.",
    "We’ve accepted your proposal to speak at our climate conference. Your travel and accommodation are included.",
    "Nairobi, Kenya",
  ],
];
export function NextYes() {
  const [i, set] = useState(0);
  const [type, title, body, place] = letters[i];
  return (
    <div className="scene story next-yes">
      <div className="wrap story-grid">
        <div>
          <div className="story-label">
            <Sparkles /> What could your next yes look like?
          </div>
          <h2>
            One application could <em>change everything.</em>
          </h2>
          <p>Imagine opening your inbox to one of these messages.</p>
          <Controls index={i} set={set} total={letters.length} name="letter" />
        </div>
        <div className="mail-art story-art" aria-live="polite">
          <div className="mail-back" />
          <div className="mail-paper" key={i}>
            <div>
              <BadgeCheck /> {type}
            </div>
            <strong>{title}</strong>
            <p>{body}</p>
            <small>
              <MapPin />
              {place}
            </small>
          </div>
          <div className="mail-front" />
          <div className="mail-flap" />
          <div className="stamp">
            <Sparkles />
          </div>
          <small className="story-note">Illustrative letter</small>
        </div>
      </div>
    </div>
  );
}

export function CopilotFilm() {
  const ref = useRef(null);
  useEffect(() => {
    const film = ref.current;
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting && !document.fullscreenElement) film.pause();
    });
    observer.observe(film);
    return () => observer.disconnect();
  }, []);
  return (
    <div className="scene story film">
      <div className="wrap story-grid">
        <div>
          <div className="story-label">
            <Sparkles /> 35-second demo
          </div>
          <h2>
            Your AI opportunity <em>copilot.</em>
          </h2>
          <p>
            Follow a civil engineering student as they find funding, check the
            requirements and turn fieldwork into a stronger CV.
          </p>
          <details>
            <summary>Read the walkthrough</summary>
            <p>
              In this example, NESVIST matches a student with a water
              engineering scholarship. It checks their degree, flags language
              requirements and suggests asking a supervisor for a reference. The
              student adds evidence to their CV by describing 30 water samples
              from five sites. They plan to submit on 15 May, three days before
              the deadline.
            </p>
          </details>
        </div>
        <div className="film-player story-art">
          <video
            ref={ref}
            aria-label="Example scholarship application with NESVIST AI"
            controls
            playsInline
            preload="none"
            poster="/copilot-poster.png"
          >
            <source src="/copilot.mp4" type="video/mp4" />
            <source src="/copilot.webm" type="video/webm" />
          </video>
          <small>Illustrative conversation · Silent video</small>
        </div>
      </div>
    </div>
  );
}

const cities = [
  [
    "Africa",
    "Nairobi, Kenya",
    "Climate research fellowship",
    "Study how cities can prepare for floods with a team of local researchers.",
    36.8,
    -1.3,
  ],
  [
    "Europe",
    "Lisbon, Portugal",
    "Artist residency",
    "Spend six weeks developing a new body of work in a shared studio.",
    -9.1,
    38.7,
  ],
  [
    "Asia",
    "Seoul, South Korea",
    "Robotics internship",
    "Build and test prototypes alongside a university engineering team.",
    127,
    37.6,
  ],
  [
    "North America",
    "Toronto, Canada",
    "Graduate scholarship",
    "Pursue a funded master’s in public health and work on a community study.",
    -79.4,
    43.7,
  ],
  [
    "South America",
    "São Paulo, Brazil",
    "Founder accelerator",
    "Test your business idea with mentors and pitch it to regional investors.",
    -46.6,
    -23.5,
  ],
  [
    "Oceania",
    "Brisbane, Australia",
    "Marine science placement",
    "Join a coastal survey and learn to map changes in coral habitats.",
    153,
    -27.5,
  ],
];
const rad = Math.PI / 180;
function Globe({ index }) {
  const ref = useRef(null);
  const pose = useRef([cities[0][4], cities[0][5]]);
  useEffect(() => {
    const canvas = ref.current,
      ctx = canvas.getContext("2d");
    const controller = new AbortController();
    let frame;
    const [lon, lat] = cities[index].slice(4);
    const [from, tilt] = pose.current;
    const turn = ((lon - from + 540) % 360) - 180;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    fetch("/land.bin", { signal: controller.signal })
      .then((r) => {
        if (!r.ok) throw Error();
        return r.arrayBuffer();
      })
      .then((buffer) => {
        const data = new Int16Array(buffer);
        const points = [];
        for (let i = 0; i < data.length; i += 2) {
          const a = (rad * data[i]) / 10,
            b = (rad * data[i + 1]) / 10;
          points.push([
            Math.sin(a) * Math.cos(b),
            Math.sin(b),
            Math.cos(a) * Math.cos(b),
          ]);
        }
        const start = performance.now();
        function draw(now) {
          const t = reduced ? 1 : Math.min(1, (now - start) / 950);
          const ease = t * t * (3 - 2 * t);
          const x = from + turn * ease,
            y = tilt + (lat - tilt) * ease;
          pose.current = [((x + 540) % 360) - 180, y];
          const ca = Math.cos(x * rad),
            sa = Math.sin(x * rad),
            cb = Math.cos(y * rad),
            sb = Math.sin(y * rad);
          ctx.clearRect(0, 0, 800, 800);
          ctx.fillStyle = "#185ce4";
          ctx.beginPath();
          for (const [u, v, w] of points) {
            const z = u * sa + w * ca,
              depth = z * cb + v * sb;
            if (depth < 0) continue;
            const px = 400 + 396 * (u * ca - w * sa),
              py = 400 - 396 * (v * cb - z * sb);
            const size = 1.35 + 2.9 * depth;
            ctx.moveTo(px + size, py);
            ctx.arc(px, py, size, 0, Math.PI * 2);
          }
          ctx.fill();
          // Draw routes to the other example locations on the visible hemisphere.
          ctx.save();
          ctx.globalAlpha = ease;
          for (const [, , , , lng, latitude] of cities) {
            const angle = (lng - lon) * rad,
              phi = latitude * rad;
            const horizontal = Math.cos(phi) * Math.cos(angle);
            if (lng === lon || horizontal * cb + Math.sin(phi) * sb <= 0)
              continue;
            const dx = 396 * Math.sin(angle) * Math.cos(phi);
            const dy = 396 * (horizontal * sb - Math.sin(phi) * cb);
            ctx.beginPath();
            ctx.moveTo(400, 400);
            ctx.quadraticCurveTo(
              400 + dx / 2 + dy * 0.32,
              400 + dy / 2 - dx * 0.32,
              400 + dx,
              400 + dy,
            );
            ctx.strokeStyle = "white";
            ctx.lineWidth = 6;
            ctx.stroke();
            ctx.strokeStyle = "#2661fd";
            ctx.lineWidth = 3;
            ctx.setLineDash([9, 6]);
            ctx.lineDashOffset = 60 * (1 - ease);
            ctx.stroke();
            ctx.setLineDash([]);
            ctx.beginPath();
            ctx.arc(400 + dx, 400 + dy, 9, 0, 2 * Math.PI);
            ctx.fill();
            ctx.strokeStyle = "white";
            ctx.stroke();
          }
          ctx.restore();
          if (t < 1) frame = requestAnimationFrame(draw);
        }
        frame = requestAnimationFrame(draw);
      })
      .catch(() => {
        if (!controller.signal.aborted)
          canvas.style.background = "url(/world.svg) center/cover";
      });
    return () => {
      controller.abort();
      cancelAnimationFrame(frame);
    };
  }, [index]);
  return (
    <div className="map-ball" aria-hidden="true">
      <canvas ref={ref} width="800" height="800" />
      <div className="map-focus" key={index}>
        <MapPin />
        {cities[index][1]}
      </div>
    </div>
  );
}
export function WorldTour() {
  const [index, set] = useState(0);
  const [region, city, title, text] = cities[index];
  return (
    <div className="scene story tour">
      <div className="wrap story-grid">
        <div>
          <div className="story-label">
            <Compass /> Opportunities around the world
          </div>
          <h2>
            Where could you <em>go next?</em>
          </h2>
          <div className="continents">
            {cities.map(([name], i) => (
              <button
                key={name}
                aria-pressed={index === i}
                onClick={() => set(i)}
              >
                {name}
              </button>
            ))}
          </div>
          <div className="map-listing" aria-live="polite" key={region}>
            <small>Example · {city}</small>
            <strong>{title}</strong>
            <p>{text}</p>
          </div>
        </div>
        <div className="story-art">
          <Globe index={index} />
        </div>
      </div>
    </div>
  );
}

const quotes = [
  ["The cheat code to life is", "delusional confidence."],
  ["Stop rejecting yourself", "on behalf of strangers."],
  ["What if you applied,", "and it actually worked?"],
  ["Be ambitious enough", "to find out."],
];
export function Audacity() {
  const ref = useRef(null);
  const [i, set] = useState(0);
  useEffect(() => {
    const el = ref.current;
    const update = () => {
      const top = el.getBoundingClientRect().top;
      const stride =
        (el.offsetHeight - el.firstElementChild.offsetHeight) /
        (quotes.length - 1);
      if (stride > 0)
        set(
          Math.min(quotes.length - 1, Math.max(0, Math.round(-top / stride))),
        );
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, []);
  function select(n) {
    const el = ref.current;
    const stride =
      (el.offsetHeight - el.firstElementChild.offsetHeight) /
      (quotes.length - 1);
    if (stride > 0)
      window.scrollBy({
        top: el.getBoundingClientRect().top + stride * n,
        behavior: "instant",
      });
    set(n);
  }
  return (
    <div ref={ref} className="scene story audacity">
      <div className="confidence">
        <div className="story-label">
          <Sparkles /> A dose of audacity
        </div>
        <div aria-live="polite">
          <blockquote key={i}>
            {quotes[i][0]} <em>{quotes[i][1]}</em>
          </blockquote>
        </div>
        <Controls index={i} set={select} total={quotes.length} name="quote" />
      </div>
    </div>
  );
}

const changes = [
  [
    Search,
    "Searching across dozens of tabs",
    "A shortlist matched to your goals",
  ],
  [CalendarCheck, "Deadlines buried in emails", "Saved dates in one calendar"],
  [ClipboardList, "Pages of eligibility rules", "A checklist of what you need"],
  [FilePenLine, "Sending the same CV everywhere", "A CV tailored to each role"],
  [
    HeartHandshake,
    "Second-guessing your next step",
    "Guidance from draft to submission",
  ],
];
export function Compare() {
  const [after, set] = useState(true);
  return (
    <div className="scene story compare">
      <div className="wrap">
        <h2>
          Applying, <em>before and after.</em>
        </h2>
        <div className="compare-toggle">
          {["Before", "With NESVIST"].map((label, i) => (
            <button
              key={label}
              aria-pressed={after === !!i}
              onClick={() => set(!!i)}
            >
              {label}
            </button>
          ))}
        </div>
        <div className={"comparison " + (after ? "after" : "before")}>
          {changes.map(([Icon, a, b], n) => (
            <div key={a} style={{ "--item": n }}>
              <Icon />
              <div>
                <span>{a}</span>
                <span>{b}</span>
              </div>
              <BadgeCheck />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
const paths = [
  [
    Mic2,
    "Funded conferences",
    "Travel to present your research or join a debate. Look for travel bursaries and fee waivers in the call for speakers.",
    "Conference travel bursary",
  ],
  [
    FlaskConical,
    "Paid research placements",
    "Work alongside a research team for a term. Check whether the stipend covers housing and local travel.",
    "Visiting research stipend",
  ],
  [
    Palette,
    "Creative residencies",
    "Get studio time, materials or accommodation to develop a project. Start by preparing a short portfolio.",
    "Funded artist residency",
  ],
  [
    GraduationCap,
    "Government exchanges",
    "Study or work abroad through a public exchange programme. Check citizenship and language requirements first.",
    "Government exchange programme",
  ],
  [
    Plane,
    "Travel grants",
    "Apply for support with flights or accommodation for fieldwork. A simple itinerary and budget can help.",
    "Fieldwork travel grant",
  ],
  [
    HeartHandshake,
    "International volunteering",
    "Contribute to a community project abroad. Check which costs the host covers and whether there are fees.",
    "Funded volunteer placement",
  ],
];
export function Beyond() {
  const [i, set] = useState(0);
  const [Icon, title, text, term] = paths[i];
  return (
    <div className="scene story beyond">
      <div className="wrap story-grid">
        <div>
          <div className="story-label">
            <Ticket /> Beyond jobs and degrees
          </div>
          <h2>
            Opportunities you might <em>never search for.</em>
          </h2>
          <div className="path-menu">
            {paths.map(([Symbol, label], n) => (
              <button key={label} aria-pressed={i === n} onClick={() => set(n)}>
                <Symbol />
                {label}
                <ArrowUpRight />
              </button>
            ))}
          </div>
        </div>
        <div className="story-art">
          <div className="pass-card" key={i} aria-live="polite">
            <div>
              <Icon /> <span>0{i + 1} / 06</span>
            </div>
            <strong>{title}</strong>
            <p>{text}</p>
            <div className="pass-tear">
              <small>Try searching for</small>
              <b>“{term}”</b>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
