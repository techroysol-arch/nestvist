import {
  ArrowRight,
  Award,
  BriefcaseBusiness,
  ClipboardList,
  GraduationCap,
  FileCheck2,
  Send,
  Sparkles,
  CalendarDays,
} from "lucide-react";
import "./Dashboard.css";

export default function Dashboard({
  name,
  avatar,
  complete,
  goals,
  profile,
  tracking,
  apps,
  matched,
  alternatives,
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
  report,
  matching,
  progress,
}) {
  const counts = [0, 1, 2, 3].map(
    (stage) => tracking.filter((o) => apps[o.id] === stage).length,
  );
  const skills = [
    ...new Set(
      (profile.Skills || "")
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean),
    ),
  ];
  const suggestions = matched.filter(
    (item) => item.live || item.title !== "Google for Startups Accelerator",
  );
  const scholarships = alternatives.filter(o => o.type === 0);
  const pool = suggestions.length ? suggestions : alternatives;
  const recommendations = pool.slice(0, 3);
  const award = pool.find(o => o.live && o.type === 0);
  if (award && !recommendations.includes(award)) recommendations[2] = award;
  const featured = scholarships.find(o => !recommendations.includes(o)) || scholarships[0];


  const reports = ["Preparing", "Applied", "Under Review", "Interviews"];
  return (
    <div className="overview">
      <div className="overview-main">
        <div className="dashboard-intro">
          <h2>Application Progress</h2>
          <div>
            <button onClick={() => go(7)}>{bookmarks.length} saved</button>
            <button onClick={() => go("matches")}>{matched.length} matches <ArrowRight /></button>
          </div>
        </div>
        <div className="report-grid stage-grid">
          {reports.map((title, i) => {
            const Icon = [ClipboardList, Send, FileCheck2, BriefcaseBusiness][i];
            return (
              <button
                key={title}
                className={"panel report tone" + i}
                onClick={() => report(i)}
              >
                <div className="report-title">
                  {title}
                  <i>
                    <Icon />
                  </i>
                </div>
                <strong>{counts[i]}</strong>
              </button>
            );
          })}
        </div>
        {featured && (
          <div className="scholarship-feature">
            <GraduationCap aria-hidden="true" />
            <button onClick={() => show(featured)}>
              <small>Scholarship spotlight</small>
              <strong>{featured.title}</strong>
              <span>{featured.org} · {featured.place}</span>
            </button>
            <button className="link" onClick={() => go(categoryPages[0])}>
              View {scholarships.length} {scholarships.length === 1 ? "scholarship" : "scholarships"} <ArrowRight />
            </button>
          </div>
        )}
        <div className="block-title">
          <h2>{suggestions.length ? "Recommended for You" : "Explore open opportunities"}</h2>
          <button onClick={() => go(1)}>View all</button>
        </div>
        {!suggestions.length && alternatives.length > 0 && (
          <p>No close matches yet. These openings are outside your current preferences. <button className="link" onClick={edit}>Update profile</button></p>
        )}
        <div className="rec-grid">
          {recommendations.map((o) => (
            <article className="panel recommendation" key={o.id}>
              <div className="rec-head">
                {logo(o)}
                <button
                  className="category-pill"
                  aria-label={o.type === 1 ? "Jobs" : cats[o.type]}
                  onClick={() => go(categoryPages[o.type])}
                >
                  {o.kind || cats[o.type]}
                </button>
                {bookmark(o)}
              </div>
              <button className="rec-title" onClick={() => show(o)}>
                {o.title}
              </button>
              <small>
                {o.org} · {o.place}
                {o.sourceUrl && <> · via <a href={o.sourceUrl} target="_blank" rel="noopener">{o.source}</a></>}
              </small>
              <div className="rec-tags">
                <span>{o.fund}</span>
                <span>{o.skill}</span>
              </div>
              <progress value={o.score} max="100" />
              <div className="rec-score">
                <b>{o.score}%</b> match with your profile
              </div>
              <button className="details" onClick={() => show(o)}>
                View details
              </button>
            </article>
          ))}
          {!recommendations.length && (
            <div className="panel empty">
              No current listings are available.{" "}
              <button onClick={() => go(1)}>
                Explore opportunities <ArrowRight />
              </button>
            </div>
          )}
        </div>
        <small className="disclaimer">
          {matching
            ? "Updating matches…"
            : recommendations.some((o) => !o.live)
              ? "Sample listings · Dates and availability are unverified."
              : "Confirm deadlines and eligibility with each provider."}
        </small>
        <div className="block-title">
          <h2>Application Tools</h2>
        </div>
        <div className="report-grid">
          {[
            "AI Application Assistant",
            "My Documents",
            "Application Calendar",
          ].map((label, i) => {
            const Icon = [Sparkles, FileCheck2, CalendarDays][i];
            return (
              <button
                key={label}
                className={"panel tool tone" + i}
                onClick={() => go([9, 11, 8][i])}
              >
                <i>
                  <Icon />
                </i>
                {label}
                <ArrowRight />
              </button>
            );
          })}
        </div>
        {progress}
      </div>
      <aside>
        <h2>Profile Strength</h2>
        <div className="panel strength">
          <div className="portrait" style={{ "--level": complete + "%" }}>
            {avatar}
            <i>
              <Award />
            </i>
          </div>
          <h1>{name}</h1>
          <div className="strength-block">
            <div>
              Profile completion
              <button onClick={edit}>
                {complete === 100 ? "Edit Profile" : "Complete Profile"}
              </button>
            </div>
            <div>
              <progress max="100" value={complete} />
              {complete}%
            </div>
          </div>
          <div className="strength-block">
            <div>
              Interests<button onClick={edit}>Update</button>
            </div>
            <div>
              <progress max={cats.length} value={goals.length} />
              {goals.length}/{cats.length}
            </div>
          </div>
        </div>
        <div className="block-title">
          <h2>Upcoming Deadlines</h2>
          <button onClick={() => go(8)}>View all</button>
        </div>
        <div className="panel due">
          <small>{deadlines.length} tracked deadlines</small>
          {deadlines.slice(0, 3).map((o, i) => (
            <button
              key={o.id}
              className={"due-item tone" + i}
              onClick={() => show(o)}
            >
              <div>
                <b>{o.title}</b>
                <small>{format(o.date)}</small>
                <u>View details</u>
              </div>
              <div
                className="days"
                style={{
                  "--level": Math.max(8, 100 - (o.days * 100) / 30) + "%",
                }}
              >
                <b>
                  {o.days || "Today"}
                  {o.days > 0 && <small>{o.days === 1 ? "day" : "days"}</small>}
                </b>
              </div>
            </button>
          ))}
          {!deadlines.length && (
            <button onClick={() => go(1)}>
              Save opportunities to track their deadlines.
            </button>
          )}
          <small>Your skills</small>
          <div className="skills">
            {skills.length ? (
              skills.map((skill) => (
                <button key={skill} onClick={() => go(1, skill)}>
                  {skill}
                </button>
              ))
            ) : (
              <button onClick={edit}>Add skills</button>
            )}
          </div>
        </div>
        <div className="panel coach">
          <Sparkles />
          <h2>Application Assistant</h2>
          <p>Get help with your next draft.</p>
          <button onClick={() => go(9)}>
            Start writing <ArrowRight />
          </button>
        </div>
      </aside>
    </div>
  );
}
