import { lazy, Suspense, useEffect, useLayoutEffect, useRef } from 'react';
import { Link, NavLink, Route, Routes, useLocation, useParams } from 'react-router-dom';
import { season3Rehearsal } from '../firebase';
import { useTournament } from './data';
import { actions, score, statLines, type Fixture, type Team } from './score';
import { Crest, FixtureRow, Match, Scoreboard, matchPath, root } from './Match';
import './season3.css';
const Scorer = lazy(() => import('./Scorer'));

type Data = { matches: Fixture[]; teams: Team[] };
function Home({ matches, teams }: Data) {
  const live = matches.filter((m) => score(m).status === 'Live');
  const features = live.length
    ? live
    : [matches.find((m) => !m.started) || matches.at(-1)].filter((m): m is Fixture => !!m);
  const next = matches.filter((m) => !features.includes(m) && !m.started).slice(0, 2);
  const leaders = statLines(teams, matches)
    .filter((p) => p.stats.Block)
    .sort((a, b) => b.stats.Block - a.stats.Block);
  return (
    <>
      <div className="s3-heading">
        <small>SABIS Volleyball</small>
        <h1>Matchday</h1>
      </div>
      {!features.length && (
        <div className="s3-empty">
          <small>Season 03</small>
          <h2>First serve ahead.</h2>
          <p>The Season 3 schedule is awaiting confirmation.</p>
        </div>
      )}
      <div className="s3-cards">
        {features.map((m) => (
          <Link key={m.id} className="s3-feature" to={matchPath(m)}>
            <Scoreboard m={m} teams={teams} />
            <div className="s3-featurefoot">
              {m.court}
              <b>Match centre →</b>
            </div>
          </Link>
        ))}
      </div>
      {next.length > 0 && (
        <>
          <h2>On the schedule</h2>
          <div className="s3-cards">
            {next.map((m) => (
              <FixtureRow key={m.id} m={m} teams={teams} />
            ))}
          </div>
        </>
      )}
      {leaders.length > 0 && (
        <section className="s3-panel">
          <h2>Block leaders</h2>
          <p>
            {leaders
              .filter((p) => p.stats.Block === leaders[0].stats.Block)
              .map((p) => p.name)
              .join(' & ')}{' '}
            · {leaders[0].stats.Block} recorded {leaders[0].stats.Block === 1 ? 'block' : 'blocks'}
          </p>
          <Link to={root + '/stats'}>Player stats →</Link>
        </section>
      )}
    </>
  );
}
function Standings({ matches, teams }: Data) {
  const rows = teams
    .map((t) => {
      let wins = 0,
        losses = 0,
        sets = 0;
      for (const m of matches) {
        const i = m.teams.indexOf(t.id),
          s = score(m);
        if (i < 0 || s.winner == null) continue;
        if (i === s.winner) wins++;
        else losses++;
        sets += s.wins[i] - s.wins[1 - i];
      }
      return { t, wins, losses, sets };
    })
    .sort((a, b) => b.wins - a.wins || a.t.name.localeCompare(b.t.name));
  return (
    <>
      <h1>Standings</h1>
      <div className="s3-panel s3-standings">
        <table>
          <caption>Confirmed finals · ordered by wins</caption>
          <thead>
            <tr>
              <th>Team</th>
              <th>W</th>
              <th>L</th>
              <th>Set diff.</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.t.id}>
                <th scope="row">
                  <Link to={root + '/team/' + r.t.id}>{r.t.name}</Link>
                </th>
                <td>{r.wins}</td>
                <td>{r.losses}</td>
                <td>{r.sets}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {!rows.length && <p>Teams will appear once confirmed.</p>}
      </div>
    </>
  );
}
function Teams({ teams }: Data) {
  const { id } = useParams();
  const list = id ? teams.filter((t) => t.id === id) : teams;
  return (
    <>
      <h1>{id ? list[0]?.name || 'Team unavailable' : 'Teams'}</h1>
      <div className="s3-cards">
        {list.map((t) => (
          <section className="s3-panel" key={t.id}>
            <Crest team={t} />
            <h2>
              <Link to={root + '/team/' + t.id}>{t.name}</Link>
            </h2>
            <ul>
              {t.players?.map((p) => (
                <li key={p.id}>
                  <Link to={root + '/player/' + p.id}>{p.name} ↗</Link>
                </li>
              ))}
            </ul>
            {!t.players?.length && <p>Roster pending.</p>}
          </section>
        ))}
      </div>
      {!teams.length && <p>Team announcements are pending.</p>}
    </>
  );
}
function Stats({ teams, matches }: Data) {
  const { id } = useParams(),
    all = statLines(teams, matches);
  const list = id ? all.filter((p) => p.id === id) : all;
  return (
    <>
      <h1>{id ? list[0]?.name || 'Player unavailable' : 'Player stats'}</h1>
      <div className="s3-panel s3-scroll">
        <table>
          <caption>{id ? list[0]?.team.name : 'MVP watch · recorded actions (unweighted)'}</caption>
          <thead>
            <tr>
              <th>Player</th>
              {actions.map((a) => (
                <th key={a}>{a}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {list.map((p) => (
              <tr key={p.id}>
                <th scope="row">
                  <Link to={root + '/player/' + p.id}>{p.name}</Link>
                </th>
                {actions.map((a) => (
                  <td key={a}>{p.stats[a]}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
        {!list.length && <p>Awaiting confirmed rosters.</p>}
      </div>
    </>
  );
}
function MatchRoute({ matches, teams, desk, stale }: Data & { desk?: boolean; stale: boolean }) {
  const { id } = useParams(),
    m = matches.find((m) => m.id === id);
  if (!m)
    return (
      <>
        <h1>Match unavailable</h1>
        <Link to={root + '/schedule'}>View schedule →</Link>
      </>
    );
  return desk ? (
    <Suspense fallback={<p>Opening scoring desk…</p>}>
      <Scorer key={m.id} m={m} teams={teams} stale={stale} />
    </Suspense>
  ) : (
    <Match key={m.id} m={m} teams={teams} matches={matches} />
  );
}
const tabs = [
  ['', 'Home'],
  ['schedule', 'Schedule'],
  ['standings', 'Standings'],
  ['teams', 'Teams'],
  ['stats', 'Stats'],
];
export default function SeasonThree() {
  const data = useTournament(),
    loc = useLocation();
  const scheduleY = useRef(0);
  useLayoutEffect(() => {
    const schedule = loc.pathname === root + '/schedule';
    window.scrollTo(0, schedule ? scheduleY.current : 0);
    const track = () => {
      scheduleY.current = window.scrollY;
    };
    if (schedule) window.addEventListener('scroll', track);
    return () => window.removeEventListener('scroll', track);
  }, [loc.pathname]);
  useEffect(() => {
    const title = document.title;
    document.title = 'Season 3 · SABIS Volleyball';
    return () => {
      document.title = title;
    };
  }, []);
  return (
    <div className="s3">
      <header>
        <div className="s3-head">
          <Link className="s3-brand" to={root + '/'}>
            <i aria-hidden="true">S3</i>
            <span>
              SABIS <b>VOLLEYBALL</b>
            </span>
          </Link>
          <span className="s3-edition">SEASON 03</span>
        </div>
      </header>
      <nav aria-label="Season 3">
        <div>
          {tabs.map(([path, label]) => (
            <NavLink key={label} end to={root + '/' + path}>
              {label}
            </NavLink>
          ))}
        </div>
      </nav>
      <main>
        {season3Rehearsal && (
          <div className="s3-demo">Rehearsal · Fictional fixtures and rules</div>
        )}
        {data.error && (
          <p role="alert">
            {data.error} <button onClick={data.retry}>Retry</button>
          </p>
        )}
        {(!data.online || (!data.loading && data.stale)) && (
          <p role="status">Offline or reconnecting · Scores may be out of date.</p>
        )}
        {data.loading ? (
          <section className="s3-empty" aria-busy="true">
            <small>Season 03</small>
            <h1>{data.error ? 'Connection interrupted' : 'Loading matchday…'}</h1>
          </section>
        ) : (
          <Routes>
            <Route index element={<Home {...data} />} />
            <Route
              path="schedule"
              element={
                <>
                  <h1>Schedule</h1>
                  {!data.matches.length && <p>Schedule awaiting confirmation.</p>}
                  <div className="s3-cards">
                    {data.matches.map((m) => (
                      <FixtureRow key={m.id} m={m} teams={data.teams} />
                    ))}
                  </div>
                </>
              }
            />
            <Route path="match/:id" element={<MatchRoute {...data} />} />
            <Route
              path="match/:id/score"
              element={<MatchRoute {...data} stale={data.stale || !!data.error} desk />}
            />
            <Route path="standings" element={<Standings {...data} />} />
            <Route path="teams" element={<Teams {...data} />} />
            <Route path="team/:id" element={<Teams {...data} />} />
            <Route path="stats" element={<Stats {...data} />} />
            <Route path="player/:id" element={<Stats {...data} />} />
            <Route path="*" element={<Link to={root + '/'}>Return to matchday →</Link>} />
          </Routes>
        )}
      </main>
      <footer>
        <span>SABIS Volleyball · Season 3</span>
        <Link to="/volleyball">Volleyball hub ↗</Link>
        <Link to="/">Season 2 archive ↗</Link>
      </footer>
    </div>
  );
}
