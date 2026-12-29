import { useState, useEffect } from "react";
import "./Traffic.css";

export function Traffic({ api }) {
  const [days, period] = useState(30),
    [data, set] = useState(),
    [error, fail] = useState(false),
    [version, refresh] = useState(0);
  useEffect(() => {
    let active = true;
    api("analytics", { days })
      .then((v) => {
        if (active) {
          set(v);
          fail(false);
        }
      })
      .catch(() => {
        if (active) fail(true);
      });
    return () => {
      active = false;
    };
  }, [api, days, version]);
  const { daily = [], areas = [] } = data || {};
  const visits = daily.reduce((n, d) => n + d.visits, 0);
  const views = daily.reduce((n, d) => n + d.views, 0);
  const max = Math.max(1, ...daily.map((d) => d.visits));
  return (
    <section className="traffic">
      <div className="row">
        <h2>Site visits</h2>
        <select
          aria-label="Report period"
          value={days}
          onChange={(e) => period(+e.target.value)}
        >
          {[7, 30, 90].map((n) => (
            <option value={n} key={n}>
              Last {n} days
            </option>
          ))}
        </select>
        <button onClick={() => refresh((v) => v + 1)}>Refresh</button>
      </div>
      {error ? (
        <p role="alert">Could not load visit data.</p>
      ) : !data ? (
        <p>Loading…</p>
      ) : (
        <>
          <div className="totals">
            {[
              ["Visits", visits],
              ["Page views", views],
              ["Visits today", daily.at(-1)?.visits],
            ].map(([label, value]) => (
              <div key={label}>
                {label}
                <strong>{value}</strong>
              </div>
            ))}
          </div>
          <div
            className="bars"
            role="img"
            aria-label="Daily visits, oldest to newest"
          >
            {daily.map((d) => (
              <span
                key={d.day}
                style={{ height: (100 * d.visits) / max + "%" }}
                title={d.day + " · " + d.visits + " visits"}
              />
            ))}
          </div>
          <div className="row">
            <small>{daily[0]?.day}</small>
            <small>Today · UTC</small>
          </div>
          {views === 0 ? (
            <p>No recorded views yet.</p>
          ) : (
            <table>
              <thead>
                <tr>
                  <th>Area</th>
                  <th>Entry visits</th>
                  <th>Page views</th>
                </tr>
              </thead>
              <tbody>
                {areas.map((a) => (
                  <tr key={a.page}>
                    <td>{a.page}</td>
                    <td>{a.visits}</td>
                    <td>{a.views}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
          <small>
            A visit starts on the first page view in a tab or after 30 minutes
            without a page view. Visits are not unique people. Administration
            pages are excluded.
          </small>
        </>
      )}
    </section>
  );
}
