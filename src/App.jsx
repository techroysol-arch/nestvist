import { FREE_MATCHES } from "../server/plans.mjs";
import AuthPage from "./AuthPage";
import { authMode, authTitles } from "./authRoutes";
import { cloud, sessionHeaders, vault } from "./cloud";
import CloudLogin from "./CloudLogin";
import { rows } from "./examples";
import { useState, useEffect, useCallback } from "react";
import {
  LayoutDashboard,
  Compass,
  GraduationCap,
  BriefcaseBusiness,
  HandCoins,
  HandHeart,
  Award,
  FileText,
  FilePenLine,
  Bookmark,
  CalendarDays,
  Sparkles,
  UserRound,
  FolderClosed,
  Bell,
  Settings,
  CircleHelp,
  Search,
  Menu,
  ChevronDown,
  ArrowRight,
  MapPin,
  Clock3,
  ChevronsLeft,
  X,
  ChevronRight,
  Send,
  Shield,
  SlidersHorizontal,
  Check,
  Globe2,
  MessagesSquare,
} from "lucide-react";
import "./App.css";
import CvWriter from "./Cv";
import Dashboard from "./Dashboard";
import Courage from "./Courage";
import Provider from "./Provider";
import Landing from "./Landing";
import { ManageListings, Share } from "./Share";
import { Traffic } from "./Traffic";
import { usePage } from "./usePage";
const nav = [
  "Dashboard",
  "All Opportunities",
  "Scholarships",
  "Jobs & Careers",
  "Grants & Funding",
  "Fellowships",
  "My Applications",
  "Saved Opportunities",
  "Application Calendar",
  "AI Application Assistant",
  "My Profile",
  "My Documents",
  "Notifications",
  "Settings",
  "Help & Support",
  "Administration",
  "CV Writer",
  "Share an Opportunity",
  "Global Internships",
];
// Sidebar order. Page numbers above stay fixed.
const menuOrder = [
  0, 1, 2, 3, 18, 4, 5, 17, 6, 7, 8, 9, 16, 10, 11, 12, 13, 14, 15,
];
const icons = [
  LayoutDashboard,
  Compass,
  GraduationCap,
  BriefcaseBusiness,
  HandCoins,
  Award,
  FileText,
  Bookmark,
  CalendarDays,
  Sparkles,
  UserRound,
  FolderClosed,
  Bell,
  Settings,
  CircleHelp,
  Shield,
  FilePenLine,
  HandHeart,
  Globe2,
];
const categoryPages = [2, 3, 4, 5, 18];
const categoryNames = categoryPages.map((i) => nav[i]);
const cats = ["Scholarship", "Job", "Grant", "Fellowship", "Internship"],
  statuses = [
    "Preparing",
    "Applied",
    "Under Review",
    "Interview or Assessment",
    "Successful",
    "Unsuccessful",
  ];
const steps = [
  "Personal information",
  "Your goals",
  "Education",
  "Professional profile",
  "Entrepreneurial profile",
  "Preferences",
];
const fields = [
  "Name,Residence,Nationality,Location,Age range",
  "Interests",
  "Qualification,Institution,Course,Graduation year,Grade,Study level,Study destinations",
  "Employment,Years of experience,Skills,Industry,Job type,Work mode,Work countries",
  "Business name,Business industry,Stage,Operating country,Funding needs,Description,Innovation focus",
  "Destinations",
];
const prefs = [
  "Fully funded only",
  "Partially funded",
  "Paid",
  "Remote",
  "International",
  "Deadline reminders",
];
const format = (
  date,
  options = { month: "short", day: "numeric", year: "numeric" },
) =>
  date
    ? new Date(date).toLocaleDateString("en-US", options)
    : "See provider for deadline";
const byDate = (a, b) => (a.date || 9e15) - (b.date || 9e15);
function reload() {
  location.hash = "Dashboard";
  location.reload();
}
let googleReady;
function loadGoogle(clientId, report) {
  if (!googleReady)
    googleReady = new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src = "https://accounts.google.com/gsi/client";
      script.onload = () => {
        const id = window.google?.accounts?.id;
        if (!id) return reject(Error("Google unavailable"));
        id.initialize({
          client_id: clientId,
          callback: async ({ credential }) => {
            try {
              await api("google", { credential });
              reload();
            } catch (e) {
              report(e.message);
            }
          },
        });
        resolve(id);
      };
      script.onerror = () => {
        script.remove();
        reject(Error("Google unavailable"));
      };
      document.head.append(script);
    }).catch((e) => {
      googleReady = null;
      throw e;
    });
  return googleReady;
}
async function api(a, data = {}) {
  if (cloud && a === "logout") {
    const { error } = await cloud.auth.signOut({ scope: "local" });
    if (error) throw error;
  }
  const body = JSON.stringify(data);
  const r = await fetch("/api/" + a, {
    method: "POST",
    signal: a === "load" ? AbortSignal.timeout(15000) : undefined,
    headers: {
      "Content-Type": "application/json",
      ...(await sessionHeaders()),
    },
    body,
    // Lets small saves outlive a reload. Browsers cap these at 64 KB in total.
    keepalive: a === "save" && new Blob([body]).size < 30000,
  });
  if (r.status === 401) throw Error("Session expired. Sign in again.");
  if (r.status === 503) throw Error("Account service unavailable. Please retry.");
  if (r.status === 429)
    throw Error("Too many requests. Please wait one minute.");
  if (!r.ok)
    throw Error(
      "Unable to save or load data. Check file sizes and connection.",
    );
  const v = await r.json();
  if (v.error) throw Error(v.error);
  return v;
}
const toggle = (arr, n) =>
  arr.includes(n) ? arr.filter((x) => x !== n) : [...arr, n];
function Brand({ inline = false }) {
  const logo = (
    <img
      className="wordmark"
      src="/nesvist.svg"
      alt="NESVIST"
      width="1741"
      height="356"
    />
  );
  return inline ? (
    logo
  ) : (
    <a href="#welcome" className="brand">
      {logo}
    </a>
  );
}
let queue = Promise.resolve(),
  current = {}, // latest user data, including edits not sent yet
  pending = null; // latest edit waiting to be sent
async function flush() {
  while (pending) {
    const data = pending;
    pending = null;
    await api("save", data);
  }
}
// Sends an edit still waiting when the page is closed or reloaded.
window.addEventListener("pagehide", () => {
  flush().catch(() => {});
});
// Crops to a small square. Redrawing also drops location data in the photo.
async function squarePhoto(file) {
  const image = await createImageBitmap(file),
    side = Math.min(image.width, image.height),
    canvas = document.createElement("canvas"),
    size = 192;
  canvas.width = canvas.height = size;
  const draw = canvas.getContext("2d");
  draw.fillStyle = "white";
  draw.fillRect(0, 0, size, size);
  draw.drawImage(
    image,
    (image.width - side) / 2,
    (image.height - side) / 2,
    side,
    side,
    0,
    0,
    size,
    size,
  );
  return canvas.toDataURL("image/jpeg", 0.8);
}
function App() {
  const [working, work] = useState(false);
  const [collapsed, collapse] = useState(false),
    [stage, filterStage] = useState(-1);
  const [now, tick] = useState(Date.now);
  useEffect(() => {
    const timer = setInterval(() => tick(Date.now()), 60000);
    return () => clearInterval(timer);
  }, []);
  const [db, set] = useState(),
    [hash, route] = useState(location.hash),
    [q, search] = useState(""),
    [menu, open] = useState(false),
    [overlay, setOverlay] = useState(""),
    [onboarding, setOnboarding] = useState(false),
    [step, next] = useState(0),
    [filter, choose] = useState(-1),
    [sort, order] = useState(false),
    [target, pick] = useState(0),
    [answer, reply] = useState(""),
    [err, error] = useState(""),
    [email, address] = useState(""),
    [aiScores, rank] = useState({}),
    [matching, busy] = useState(false);
  const mode = authMode(hash);
  const modal = mode || overlay;
  function show(next) {
    if (typeof next === "string" && Object.hasOwn(authTitles, next)) {
      setOverlay("");
      location.hash = next;
    } else {
      if (next !== "profile") setOnboarding(false);
      setOverlay(next);
    }
  }
  useEffect(() => {
    if (onboarding) window.scrollTo(0, 0);
  }, [onboarding, step]);
  // Rematch however the profile form is closed, not only on Finish.
  useEffect(() => {
    if (modal === "profile")
      return () => {
        refresh().catch((e) => error(e.message));
      };
  }, [modal]);
  useEffect(() => {
    api("load")
      .then((v) => {
        if (cloud && location.search.includes("code="))
          history.replaceState(null, "", "/");
        if (v.authId && (!location.hash || authMode(location.hash))) {
          // A hashchange event would immediately close first-time onboarding.
          history.replaceState(null, "", "#Dashboard");
          route("#Dashboard");
        }
        current = v.data;
        set(v);
        if (!v.data.profile && v.user.includes("@")) {
          setOnboarding(true);
          show("profile");
        }
      })
      .catch(() => set({ offline: true }));
    window.onhashchange = () => {
      route(location.hash);
      error("");
      show("");
      open(false);
      window.scrollTo(0, 0);
    };
    window.onkeydown = (e) => {
      if (e.key === "Escape") {
        show("");
        open(false);
      }
      if ((e.metaKey || e.ctrlKey) && e.key === "k") {
        e.preventDefault();
        document.querySelector("#search")?.focus();
      }
    };
  }, []);
  useEffect(() => {
    if (
      !db?.google ||
      !["signin", "signup", "forgot", "verify", "reset"].includes(modal)
    )
      return;
    const container = document.getElementById("google");
    if (!container) return;
    let active = true;
    loadGoogle(db.google, error)
      .then((id) => {
        if (!active) return;
        container.replaceChildren();
        id.renderButton(container, {
          text: "continue_with",
          size: "large",
          shape: "pill",
          width: Math.min(340, container.clientWidth),
        });
      })
      .catch(() => {
        if (active)
          container.textContent =
            "Google sign-in could not load. Check your connection and reopen this window.";
      });
    return () => {
      active = false;
    };
  }, [modal, db?.google]);
  const {
    page,
    landing: isPublic,
    missing,
  } = usePage(hash, nav, Boolean(db && !db.offline));
  const updateCredits = useCallback((credits) => {
    set((old) =>
      old.access ? { ...old, access: { ...old.access, credits } } : old,
    );
  }, []);
  if (!db || db.offline) {
    const retry = (
      <section role="dialog" aria-label="Service unavailable">
        <h2>We can’t connect to NESVIST</h2>
        <p>
          Sign-in and your dashboard are temporarily unavailable. Please try
          again shortly.
        </p>
        <button className="primary" onClick={() => location.reload()}>
          Retry connection
        </button>
        <button
          onClick={() => {
            show("");
            location.hash = "welcome";
          }}
        >
          Back to homepage
        </button>
      </section>
    );
    if (!isPublic)
      return db ? <main>{retry}</main> : <center>Loading NESVIST…</center>;
    const preview = rows.map(([title, org, domain], id) => ({
      title,
      org,
      domain,
      id,
      reasons: [],
      score: id === 0 ? 96 : id === 1 ? 94 : 91,
    }));
    const unavailable = () => {
      open(false);
      show("unavailable");
    };
    return (
      <>
        <Landing
          {...{ Brand, hash, menu, open }}
          demo
          all={preview}
          go={db ? unavailable : go}
          show={db ? unavailable : show}
        />
        {modal && (
          <div className="overlay">
            {db ? (
              retry
            ) : (
              <section role="status">Connecting to NESVIST…</section>
            )}
          </div>
        )}
      </>
    );
  }
  const { data, user, list, admin } = db,
    {
      profile = {},
      goals = [],
      saved = [],
      apps = {},
      docs = [],
      preferences = [],
    } = data;
  const demo = !user.includes("@"),
    name = profile.Name || user.split("@")[0],
    picture = data.avatar || (demo ? "/avatar.jpg" : ""),
    avatar = picture ? (
      <img className="avatar" src={picture} alt="" />
    ) : (
      <b className="avatar">{name[0]?.toUpperCase()}</b>
    );
  if ((!mode && missing) || (page === 15 && !admin))
    return (
      <main>
        <h1>404 · Page not found</h1>
        <a href="/">Return to NESVIST</a>
      </main>
    );
  const home = page <= 0 && hash !== "#matches";
  function go(i, s = "") {
    location.hash = i === "matches" ? "matches" : encodeURIComponent(nav[i]);
    filterStage(-1);
    open(false);
    show("");
    search(s);
    choose(-1);
    order(false);
    window.scrollTo(0, 0);
  }
  function save(patch) {
    if (patch.goals || patch.preferences) rank({});
    const data = { ...current, ...patch };
    current = pending = data;
    set((db) => ({ ...db, data }));
    queue = queue
      .then(flush)
      .catch((e) => error(e.message + " Reload before continuing."));
  }
  // Saves finish first so matching sees the latest profile.
  async function refresh() {
    busy(true);
    try {
      await queue;
      const { list, access } = await api("match");
      set((db) => ({ ...db, list, access }));
      rank({});
    } finally {
      busy(false);
    }
  }
  const edit = () => {
    next(0);
    show("profile");
  };
  const complete = Math.min(
    100,
    10 *
      (Object.values(profile).filter(Boolean).length +
        Number(goals.length > 0)),
  );

  const { access, store } = db;
  async function unlock(item) {
    const cost = item && access.remaining ? 0 : 1;
    if (cost && !access.credits) return show("credits");
    work(true);
    try {
      await queue;
      const result = await api(item ? "unlock" : "expand", {
        cost,
        id: item?.id,
        limit: access.limit,
      });
      set((old) => ({ ...old, ...result }));
      if (item) show(item);
    } catch (e) {
      error(e.message);
    } finally {
      work(false);
    }
  }
  const allowance = access && (
    <div className="allowance">
      <span>
        {FREE_MATCHES} matches per category{access.limit > FREE_MATCHES && " + " + (access.limit - FREE_MATCHES) + " extra"} · {access.remaining} free application
        unlocks left
      </span>
      <button onClick={() => show("credits")}>
        {access.credits} credits · Buy credits
      </button>
      {access.hidden > 0 && (
        <button disabled={working} onClick={() => unlock()}>
          Add {access.extra} match slots · 1 credit ({access.hidden} more
          available)
        </button>
      )}
    </div>
  );
  const catalog = list.some(o => o.live) ? list.filter(o => o.live || saved.includes(o.id) || o.id in apps) : list;
  const all = catalog.map((listing) => {
    const o = { ...listing };
    if (!o.live && o.title === "Clarendon Scholarship") o.date = null;
    if (o.live && typeof o.url === "string" && URL.canParse(o.url)) {
      const url = new URL(o.url);
      if (url.protocol === "https:" && !url.username && !url.password)
        o.providerUrl = url.href;
    }
    // Calendar days, so a deadline tomorrow is always one day away.
    const days = o.date
      ? Math.round(
          (new Date(o.date).setHours(0, 0, 0, 0) -
            new Date(now).setHours(0, 0, 0, 0)) /
            86400000,
        )
      : o.expires < now
        ? -1
        : Infinity;
    const reasons = [];
    if (goals.includes(o.type)) reasons.push(categoryNames[o.type]);
    const values = Object.values(profile).join(",").toLowerCase();
    for (const v of [o.place, o.skill, o.fund])
      if (
        (typeof v === "string" && v.length > 0 && values.includes(v.toLowerCase())) ||
        preferences.includes(v) ||
        (v === "Fully funded" && preferences.includes(prefs[0]))
      )
        reasons.push(v);
    if (o.match) reasons.splice(0, Infinity, ...o.match.reasons);
    const score =
      aiScores[o.id] ??
      o.match?.score ??
      Math.min(
        99,
        56 +
          (goals.includes(o.type) ? 24 : 0) +
          8 * reasons.filter((v) => v !== categoryNames[o.type]).length +
          (demo ? [8, 5, 3, 7][o.id] || 0 : 0),
      );
    return { ...o, score, days, reasons };
  });
  const matched = all
    .filter(
      (o) =>
        o.days >= 0 && !o.closed && (!o.expires || o.expires > now) &&
        (!o.match || o.match.score >= 50) &&
        (!goals.length || goals.includes(o.type)) &&
        (!preferences.includes(prefs[0]) || o.fund === "Fully funded"),
    )
    .sort((a, b) => b.score - a.score);
  const tracking = all.filter((o) => o.id in apps),
    bookmarks = all.filter((o) => saved.includes(o.id)),
    deadlines = all
      .filter(
        (o) =>
          o.date && !o.closed && (!o.expires || o.expires > now) &&
          o.days >= 0 &&
          (apps[o.id] === 0 || (!(o.id in apps) && saved.includes(o.id))),
      )
      .sort(byDate);
  const visible = (
    hash === "#matches"
      ? matched
      : page === 6
        ? tracking.filter((o) => stage < 0 || apps[o.id] === stage)
        : page === 7
          ? bookmarks
          : page === 8
            ? deadlines
            : all
  ).filter(
    (o) =>
      ((page !== 18 && filter !== 4) || (o.live && !o.closed && o.days >= 0)) &&
      (!categoryPages.includes(page) ||
        o.type === categoryPages.indexOf(page)) &&
      (filter < 0 || o.type === filter) &&
      [o.title, o.org, o.place, o.fund, o.skill, cats[o.type], o.kind]
        .join(" ")
        .toLowerCase()
        .includes(q.trim().toLowerCase()),
  );
  if (sort) visible.sort(byDate);
  const link = (i, t = "View all") => (
    <button className="link" onClick={() => go(i)}>
      {t} <ArrowRight />
    </button>
  );
  const status = (o) => (
    <select
      value={apps[o.id] ?? ""}
      onChange={(e) => {
        const a = { ...apps };
        if (e.target.value === "") delete a[o.id];
        else a[o.id] = +e.target.value;
        save({ apps: a });
      }}
    >
      <option value="">Untracked</option>
      {statuses.map((t, i) => (
        <option value={i} key={t}>
          {t}
        </option>
      ))}
    </select>
  );
  const bookmark = (o) => (
    <button
      aria-label={saved.includes(o.id) ? "Unsave" : "Save"}
      className={saved.includes(o.id) ? "selected" : ""}
      onClick={() => save({ saved: toggle(saved, o.id) })}
    >
      <Bookmark fill={saved.includes(o.id) ? "currentColor" : "none"} />
    </button>
  );
  const logo = (o) => (
    <div className="logo">
      {o.domain ? <img src={"/" + o.domain + ".png"} /> : <Globe2 />}
    </div>
  );
  const source = (o) => (
    <a className="source" href={o.sourceUrl} target="_blank" rel="noopener">
      {o.source}
    </a>
  );
  const card = (o) => (
    <article key={o.id}>
      {logo(o)}
      <div className="grow">
        <button className="title" onClick={() => show(o)}>
          {o.title}
        </button>
        <p>
          {o.org}
          {o.providerUrl || o.hasLink
            ? " · Provider link available"
            : !o.live
              ? " · Sample"
              : " · Check provider"}
          {o.by === "community" && " · Shared by the community"}
          {o.sourceUrl && <> · via {source(o)}</>}
        </p>
        <div className="meta">
          <span className={"tag color" + o.type}>{o.kind || cats[o.type]}</span>
          <span>
            <MapPin />
            {o.place}
          </span>
          <span>
            <BriefcaseBusiness />
            {o.fund}
          </span>
          <span>
            <Clock3 />
            {o.days < 0 ? "Closed" : format(o.date)}
          </span>
        </div>
      </div>
      <div className="end">
        <div className="row">
          <span className="match" title={o.reasons.join(", ")}>
            <Sparkles />
            {o.score}% Match
          </span>
          {bookmark(o)}
        </div>
        {page === 6 ? (
          status(o)
        ) : (
          <button className="details" onClick={() => show(o)}>
            View Details <ChevronRight />
          </button>
        )}
      </div>
    </article>
  );
  const progress = (
    <section>
      <div className="row">
        <h2>My Application Progress</h2>
        {link(6, "View Applications")}
      </div>
      {page === 6 && (
        <select
          aria-label="Application stage"
          value={stage}
          onChange={(e) => filterStage(+e.target.value)}
        >
          <option value="-1">All stages</option>
          {statuses.map((s, i) => (
            <option key={s} value={i}>
              {s}
            </option>
          ))}
        </select>
      )}
      {statuses.map((s, i) => {
        const n = tracking.filter((o) => apps[o.id] === i).length;
        return (
          <div className="progress" key={s}>
            {s}
            <progress max={tracking.length || 1} value={n} />
            {n}
          </div>
        );
      })}
    </section>
  );
  async function exportDeadlines() {
    try {
      await queue;
      const { calendar } = await api("calendar");
      if (!calendar) return error("No upcoming live deadlines to export.");
      const url = URL.createObjectURL(new Blob([calendar], { type: "text/calendar;charset=utf-8" }));
      const link = document.createElement("a");
      link.href = url;
      link.download = "nesvist-deadlines.ics";
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 30000);
    } catch (e) {
      error(e.message);
    }
  }
  const opportunities = (
    <section className="list">
      {page === 8 && !demo && deadlines.some(o => o.live) && (
        <>
          <button className="primary" onClick={exportDeadlines}>
            <CalendarDays /> Export deadlines (.ics)
          </button>
          <p>Import this file into your calendar for a reminder one day before each live deadline. Export again when dates change.</p>
        </>
      )}
      {page === 18 && (
        <p>
          Explore remote and on-site internships worldwide. Check each
          provider’s location, work authorization and student eligibility rules.
        </p>
      )}
      <small className="sample">
        {matching
          ? "Matching opportunities to your profile…"
          : visible.some((o) => !o.live)
            ? "Sample listings · Dates and availability are unverified."
            : "Found by AI, our team and the community · Confirm details with the provider."}
      </small>
      {(page === 1 || categoryPages.includes(page)) && (
        <p>Know one we missed? {link(17, "Share it with the community")}</p>
      )}
      <div className="row tabs">
        {!categoryPages.includes(page) &&
          [
            "All",
            ...categoryNames.map((t, i) =>
              i === 1 ? "Jobs" : i === 2 ? "Grants" : t,
            ),
          ].map((t, i) => (
            <button
              key={t}
              className={filter === i - 1 ? "active" : ""}
              onClick={() => choose(i - 1)}
            >
              {t}
            </button>
          ))}
        <button
          title="Sort by earliest deadline"
          className={"sort " + (sort ? "active" : "")}
          onClick={() => order(!sort)}
        >
          <SlidersHorizontal />
          {sort ? "Earliest" : "Sort"}
        </button>
      </div>
      {visible.map(card)}
      {!visible.length && (
        <p>
          {hash === "#matches" && all.length ? "No close matches yet. Explore other openings or update your profile." : page === 18 || filter === 4
            ? "No current internships to show. Check back after the next search."
            : "No opportunities here yet."}{" "}
          {link(1, "Explore all")}
        </p>
      )}
    </section>
  );
  const reminders = (
    <section>
      <div className="row">
        <h2>Upcoming Deadlines</h2>
        {link(8)}
      </div>
      {deadlines.slice(0, 4).map((o, i) => (
        <button key={o.id} className="deadline" onClick={() => show(o)}>
          <b className={"date d" + i}>
            {format(o.date, { month: "short" })}
            <strong>{format(o.date, { day: "numeric" })}</strong>
          </b>
          <div>
            <b>{o.title}</b>
            <small>{o.days === 0 ? "Today" : o.days + " days left"}</small>
          </div>
          <ChevronRight />
        </button>
      ))}
      {!deadlines.length && <p>Save an opportunity to see its deadline.</p>}
    </section>
  );
  const dashboard = (
    <Dashboard
      {...{
        name,
        avatar,
        complete,
        goals,
        profile,
        tracking,
        apps,
        matched,
        alternatives: all.filter(o => o.live && !o.closed && o.days >= 0 && (!o.expires || o.expires > now)),
        bookmarks,
        deadlines,
        go,
        edit,
        show,
        logo,
        bookmark,
        categoryPages,
        cats,
        format,
        matching,
        progress,
      }}
      report={(i) => {
        go(6);
        filterStage(i);
      }}
    />
  );
  const selected = all.find((o) => o.id === target) || all[0];
  const assistant = (
    <section>
      <h2>
        <Sparkles />
        Application Assistant
      </h2>
      <p>
        {db.ai
          ? "Your request, profile and selected listing will be shared with OpenAI."
          : "Template mode · Connect an AI key for custom feedback."}
      </p>
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          const prompt = e.target.prompt.value;
          if (db.ai && access?.credits === 0) return show("credits");
          work(true);
          reply("Preparing…");
          try {
            reply(
              db.ai
                ? await api("assist", {
                    profile,
                    selected,
                    prompt,
                    cost: 1,
                  }).then((v) => {
                    updateCredits(v.credits);
                    return v.answer;
                  })
                : "Dear " +
                    selected.org +
                    " team,\n\nI am applying for the " +
                    selected.title +
                    " opportunity. My background in " +
                    (profile.Industry || "[field]") +
                    " and experience with " +
                    (profile.Skills || "[skills]") +
                    " align with your focus on " +
                    selected.skill +
                    ".\n\n" +
                    prompt +
                    "\n\n[Add a specific result and explain why this programme matters to you.]\n\nSincerely,\n" +
                    name,
            );
          } catch (e) {
            reply(e.message);
          } finally {
            work(false);
          }
        }}
      >
        <select
          value={selected?.id}
          onChange={(e) => {
            pick(+e.target.value);
            reply("");
          }}
        >
          {all.map((o) => (
            <option key={o.id} value={o.id}>
              {o.title}
            </option>
          ))}
        </select>
        <textarea
          required
          name="prompt"
          placeholder={
            db.ai
              ? "Ask for a draft or paste your essay for feedback"
              : "Describe a relevant achievement for your letter"
          }
        />
        <button className="primary" disabled={working || !selected}>
          <Send />
          {db.ai
            ? access?.credits === 0
              ? "Buy credits for guidance"
              : "Get AI guidance · 1 credit"
            : "Generate draft"}
        </button>
      </form>
      {answer && (
        <textarea
          className="output"
          value={answer}
          onChange={(e) => reply(e.target.value)}
        />
      )}
    </section>
  );
  const account = (
    <section>
      <h2>{name}</h2>
      <p>{demo ? "Demo account" : user}</p>
      {page === 10 &&
        Object.entries(profile).map(
          ([k, v]) =>
            v && (
              <p key={k}>
                <b>{k}</b> · {v}
              </p>
            ),
        )}
      <button className="primary" onClick={edit}>
        Edit profile and preferences
      </button>
      {demo ? (
        <>
          <button onClick={() => show("signin")}>Sign In</button>
          <button onClick={() => show("signup")}>Create account</button>
        </>
      ) : (
        <button
          onClick={() =>
            api("logout").then(() => {
              location.hash = "welcome";
              location.reload();
            })
          }
        >
          Sign out
        </button>
      )}
      <a href="#welcome">Visit NESVIST</a>
    </section>
  );
  const pages = {
    9: assistant,
    10: account,
    11: (
      <section>
        <h2>My Documents</h2>
        <p>Up to 8 MB total. Use sample files in demo mode.</p>
        <input
          type="file"
          onChange={async (e) => {
            const f = e.target.files[0];
            if (!f) return;
            if (f.size + docs.reduce((n, d) => n + d.size, 0) > 8000000)
              return error("8 MB limit exceeded");
            if (db.authId) {
              const path = db.authId + "/" + crypto.randomUUID();
              const result = await vault().upload(path, f);
              if (result.error) return error(result.error.message);
              return save({
                docs: [...docs, { name: f.name, size: f.size, path }],
              });
            }
            const reader = new FileReader();
            reader.onload = () =>
              save({
                docs: [
                  ...docs,
                  { name: f.name, size: f.size, url: reader.result },
                ],
              });
            reader.readAsDataURL(f);
          }}
        />
        {docs.map((d, i) => (
          <div className="row" key={i}>
            {d.path && db.authId ? (
              <button
                onClick={async () => {
                  const result = await vault().download(d.path);
                  if (result.error) return error(result.error.message);
                  const a = document.createElement("a");
                  a.href = URL.createObjectURL(result.data);
                  a.download = d.name;
                  a.click();
                  setTimeout(() => URL.revokeObjectURL(a.href), 30000);
                }}
              >
                {d.name}
              </button>
            ) : (
              <a
                download={d.name}
                href={
                  typeof d.url === "string" && d.url.startsWith("data:")
                    ? d.url
                    : undefined
                }
              >
                {d.name}
              </a>
            )}
            <button
              onClick={async () => {
                if (d.path && db.authId) {
                  const result = await vault().remove([d.path]);
                  if (result.error) return error(result.error.message);
                }
                save({ docs: docs.filter((x) => x !== d) });
              }}
            >
              Delete
            </button>
          </div>
        ))}
      </section>
    ),
    12: (
      <>
        <section>
          <h2>{matched.length} matches for your profile</h2>
          {link(1, "Explore opportunities")}
          <button onClick={() => save({ read: true })}>
            {data.read ? "Read" : "Mark as read"}
          </button>
        </section>
        {reminders}
      </>
    ),
    13: account,
    14: (
      <section>
        <h2>Help & Support</h2>
        <p>
          Save opportunities using the bookmark. Open View Details to track your
          application. Change its stage in My Applications or select Untracked
          to remove it.
        </p>
        <p>
          Match percentages estimate fit based on goals and profile details.
          Confirm eligibility with the provider. Example dates are illustrative.
        </p>
        {link(10, "Manage profile")}
      </section>
    ),
    16: (
      <CvWriter
        updateCredits={updateCredits}
        {...{ api, user, demo, profile, show }}
        ai={db.ai}
        list={all.filter((o) => o.days >= 0)}
      />
    ),
    17: <Share {...{ api, demo, show }} />,
    15: admin && (
      <>
        <Traffic api={api} />
        <ManageListings
          {...{ api, list }}
          relist={async () => {
            const { list } = await api("load");
            set((db) => ({ ...db, list }));
          }}
        />
      </>
    ),
  };
  const o =
    typeof modal === "object" && modal
      ? all.find((r) => r.id === modal.id) || modal
      : null;
  const dialog = o ? (
    <>
      {logo(o)}
      <h2>{o.title}</h2>
      <p>
        {o.org} · {o.place} · {o.fund}
      </p>
      <p>
        {o.kind || cats[o.type]} · {o.skill} ·{" "}
        {o.live
          ? format(o.date)
          : o.date
            ? "Sample deadline · " + format(o.date)
            : "Deadline varies by course"}
      </p>
      {o.summary && <p>{o.summary}</p>}
      {o.eligibility && <p>Eligibility: {o.eligibility}</p>}
      <h3>{o.score}% Match</h3>
      <p>
        {o.reasons.length
          ? (o.match?.ai ? "" : "Profile overlap: ") + o.reasons.join(", ")
          : "Add more profile details to refine this estimate."}{" "}
        Confirm eligibility with the provider.
      </p>
      {o.locked ? (
        <div className="provider">
          <h3>How to apply</h3>
          {demo ? (
            <button className="primary" onClick={() => show("signup")}>
              Create an account to apply
            </button>
          ) : !o.hasLink || o.days < 0 ? (
            <p>Application unavailable.</p>
          ) : (
            <>
              <p>
                Unlock the provider link and tracking for this opportunity. You
                submit on the provider’s site. Reopening is free.
              </p>
              <button
                className="primary"
                disabled={working}
                onClick={() => unlock(o)}
              >
                {access.remaining
                  ? "Unlock free · " + access.remaining + " left"
                  : access.credits
                    ? "Unlock application · 1 credit"
                    : "Buy credits to unlock · 1 credit"}
              </button>
            </>
          )}
        </div>
      ) : (
        <Provider listing={o} explore={() => go(1)} />
      )}
      {o.sourceUrl && <p>Job from {source(o)}</p>}
      <div className="row">
        {o.locked ? null : o.id in apps ? (
          status(o)
        ) : (
          <button
            className="primary"
            onClick={() => save({ apps: { ...apps, [o.id]: 0 } })}
          >
            Track application
          </button>
        )}
        {bookmark(o)}
      </div>
      <button
        onClick={() => {
          pick(o.id);
          reply("");
          go(9);
        }}
      >
        <Sparkles />
        Prepare application
      </button>
    </>
  ) : modal === "credits" ? (
    <>
      <h2>Buy credits</h2>
      <p>Balance · {access.credits} credits</p>
      <p>
        Use one credit for {access.extra} extra match slots, one application
        unlock, one AI response or one CV draft.
      </p>
      {store.enabled ? (
        <div className="cv-packs">
          {store.packs.map((pack) => (
            <button
              key={pack.id}
              disabled={working}
              onClick={async () => {
                work(true);
                try {
                  location.href = (await api("buy", { pack: pack.id })).url;
                } catch (e) {
                  error(e.message);
                  work(false);
                }
              }}
            >
              {pack.credits} credits ·{" "}
              {new Intl.NumberFormat("en", {
                style: "currency",
                currency: store.currency,
              }).format(pack.price / 100)}
            </button>
          ))}
        </div>
      ) : (
        <p>Credit purchases are currently unavailable.</p>
      )}
    </>
  ) : modal === "profile" ? (
    <>
      <small>STEP {step + 1} OF 6</small>
      <h2>{steps[step]}</h2>
      {db.ai && !demo && (
        <p>
          Your profile, without your name, is shared with OpenAI to match you
          with opportunities.
        </p>
      )}
      {step === 0 && (
        <div className="row picture">
          {avatar}
          <label>
            Profile picture
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={async (e) => {
                const file = e.target.files[0];
                e.target.value = "";
                if (!file) return;
                try {
                  save({ avatar: await squarePhoto(file) });
                } catch {
                  error("Could not read that image. Try a JPEG or PNG.");
                }
              }}
            />
          </label>
          {data.avatar && (
            <button onClick={() => save({ avatar: "" })}>Remove</button>
          )}
        </div>
      )}
      {fields[step].split(",").map((f) => (
        <label key={f}>
          {f}
          <input
            maxLength={2000}
            placeholder={
              f === "Interests" ? "e.g. climate, incubators, robotics" : ""
            }
            value={profile[f] || ""}
            onChange={(e) => {
              rank({});
              save({ profile: { ...profile, [f]: e.target.value } });
            }}
          />
        </label>
      ))}
      {[1, 5].includes(step) &&
        (step === 1 ? categoryNames : prefs).map((t, i) => (
          <button
            key={t}
            className="option"
            onClick={() =>
              save(
                step === 1
                  ? { goals: toggle(goals, i) }
                  : { preferences: toggle(preferences, t) },
              )
            }
          >
            {t}
            {(step === 1 ? goals.includes(i) : preferences.includes(t)) && (
              <Check />
            )}
          </button>
        ))}
      <div className="row">
        {step > 0 && <button onClick={() => next(step - 1)}>Back</button>}
        <button
          className="primary"
          onClick={() => {
            if (step < 5) next(step + 1);
            else show("");
          }}
        >
          {step === 5 ? "Finish" : "Continue"}
          <ArrowRight />
        </button>
        {step < 5 && <button onClick={() => next(step + 1)}>Skip</button>}
      </div>
    </>
  ) : cloud ? (
    <CloudLogin signup={modal === "signup"} />
  ) : (
    <form
      onSubmit={async (e) => {
        e.preventDefault();
        try {
          await api(modal, Object.fromEntries(new FormData(e.target)));
          if (["forgot", "signup"].includes(modal))
            show(modal === "forgot" ? "reset" : "verify");
          else reload();
        } catch (e) {
          error(e.message);
        }
      }}
    >

      {db.google && (
        <div key={modal} className="google-option">
          <div id="google">Loading Google sign-in…</div>
          <small>or continue with email</small>
        </div>
      )}
      {db.emailDelivery === false && modal !== "signin" && (
        <p role="status">
          Email delivery is off.
          {db.google
            ? " Continue with Google to skip the code."
            : " Verification codes cannot be sent by email."}
        </p>
      )}
      <input
        type="email"
        placeholder="Email"
        name="email"
        required
        value={email}
        onChange={(e) => address(e.target.value)}
      />
      {["reset", "verify"].includes(modal) && (
        <input required placeholder="Verification code" name="code" />
      )}
      {!["signup", "forgot"].includes(modal) && (
        <input
          type="password"
          name="password"
          required
          minLength="8"
          placeholder="Password (8+ characters)"
        />
      )}
      <button className="primary">
        {["signup", "forgot"].includes(modal)
          ? "Send verification code"
          : authTitles[modal]}
      </button>

      {modal === "signin" && (
        <button type="button" onClick={() => show("forgot")}>
          Forgot password?
        </button>
      )}
    </form>
  );
  const landing = (
    <Landing {...{ Brand, go, show, demo, all, hash, menu, open }} />
  );
  return (
    <>
      {onboarding && modal === "profile" ? (
        <main className="profile-setup">
          <div className="setup-wrap">
            <div className="row">
              <Brand />
              <button onClick={() => show("")}>Go to dashboard <ArrowRight /></button>
            </div>
            <progress aria-label="Profile setup" max={steps.length} value={step+1} />
            <div className="setup-form" key={step}>{dialog}</div>
          </div>
        </main>
      ) : mode ? (
        <AuthPage mode={mode}>{dialog}</AuthPage>
      ) : isPublic ? (
        landing
      ) : (
        <>
          {menu && <div className="shade" onClick={() => open(false)} />}
          <nav className={(menu ? "open " : "") + (collapsed ? "compact" : "")}>
            <div className="nav-logo">
              <Brand />
              <button
                aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
                onClick={() => collapse(!collapsed)}
              >
                <ChevronsLeft />
              </button>
            </div>
            <div className="links">
              {menuOrder
                .filter((i) => i !== 15 || admin)
                .map((i) => {
                  const t = nav[i];
                  const Icon = icons[i];
                  return (
                    <div key={t}>
                      {[0, 1, 6, 10].includes(i) && (
                        <small>
                          {
                            {
                              0: "Overview",
                              1: "Discover",
                              6: "My Activities",
                              10: "Account",
                            }[i]
                          }
                        </small>
                      )}
                      <button
                        className={(home ? 0 : page) === i ? "active" : ""}
                        title={t}
                        aria-label={t}
                        onClick={() => go(i)}
                      >
                        <Icon />
                        <span>{t}</span>
                        {i === 12 && !data.read && <em>1</em>}
                      </button>
                    </div>
                  );
                })}
            </div>
            <button className="user" onClick={() => go(13)}>
              {avatar}
              <div>
                {name}
                <small>{demo ? "Demo account" : "Personal account"}</small>
              </div>
              <ChevronDown />
            </button>
          </nav>
          <div className="workspace">
            <header>
              <button
                aria-label="Open navigation"
                className="mobile"
                onClick={() => open(true)}
              >
                <Menu />
              </button>
              <h2>
                {hash === "#matches"
                  ? "Matched Opportunities"
                  : nav[page] || nav[0]}
              </h2>
              <label className="search">
                <Search />
                <input
                  id="search"
                  placeholder="Search opportunities…"
                  value={q}
                  onChange={(e) => go(1, e.target.value)}
                />
                {q ? (
                  <button onClick={() => search("")}>
                    <X />
                  </button>
                ) : (
                  <kbd>⌘ K</kbd>
                )}
              </label>
              <button aria-label="Application assistant" onClick={() => go(9)}>
                <MessagesSquare />
              </button>
              <button
                aria-label="Notifications"
                className={data.read ? "" : "unread"}
                onClick={() => go(12)}
              >
                <Bell />
              </button>
              <button className="headuser" onClick={() => go(13)}>
                {avatar}
                <span>
                  {name}
                  <small>{demo ? "Demo account" : "Personal account"}</small>
                </span>
                <ChevronDown />
              </button>
            </header>
            <main>
              {(home || page === 1 || page === 6) && <Courage />}
              {(home || page <= 7 || page === 9 || page === 18) && allowance}
              {home
                ? dashboard
                : pages[page] || (
                    <>
                      {page === 6 && progress}
                      {page === 1 && db.ai && !demo && (
                        <button
                          className="primary"
                          onClick={async () => {
                            try {
                              await refresh();
                            } catch {
                              error("Could not calculate AI scores");
                            }
                          }}
                        >
                          AI match scores
                        </button>
                      )}
                      {opportunities}
                    </>
                  )}
              <small className="notice">
                {list.some((o) => !o.live) &&
                  "Sample listings and deadlines are illustrative. "}
                Verify availability with providers.
              </small>
            </main>
          </div>
        </>
      )}
      {!mode && !onboarding && modal && (
        <div className="overlay" onClick={() => show("")}>
          <section role="dialog" onClick={(e) => e.stopPropagation()}>
            <button className="close" onClick={() => show("")}>
              <X />
            </button>
            {dialog}
          </section>
        </div>
      )}
      {err && (
        <button className="error" onClick={() => error("")}>
          {err}
          <X />
        </button>
      )}
    </>
  );
}
export default App;
