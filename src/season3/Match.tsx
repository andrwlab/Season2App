import { useRef, useState, type CSSProperties } from 'react';
import { Link, useHref } from 'react-router-dom';
import TeamLogo from '../components/TeamLogo';
import { configured, score, statLines, type Fixture, type Media, type Team } from './score';

export const root = '/volleyball/season-3';
export const matchPath = (m: Fixture) => root + '/match/' + encodeURIComponent(m.id);
export const sides = (m: Fixture, teams: Team[]) =>
  m.teams.map((id) => teams.find((t) => t.id === id) || { id, name: id, color: '#77869b' });
export const dateLabel = (m: Fixture) => {
  const date = new Date(m.startsAt);
  return Number.isNaN(date.valueOf())
    ? 'Time to be confirmed'
    : new Intl.DateTimeFormat('en-US', {
        timeZone: 'America/Panama',
        weekday: 'short',
        month: 'short',
        day: 'numeric',
        hour: 'numeric',
        minute: '2-digit',
      }).format(date) + ' Panama';
};
export function Crest({ team }: { team: Team }) {
  return (
    <TeamLogo
      key={team.logo || team.id}
      name={team.name}
      logoFile={team.logo}
      className="s3-crest"
    />
  );
}
export function Status({ value }: { value: string }) {
  return <span className={'s3-status ' + value.toLowerCase()}>{value}</span>;
}
export function Scoreboard({ m, teams }: { m: Fixture; teams: Team[] }) {
  const s = score(m),
    pair = sides(m, teams);
  const showPoints = s.status === 'Live' && m.mode === 'rallies';
  const label = showPoints
    ? 'Set ' + s.setNumber + ' points'
    : s.status === 'Upcoming'
      ? 'Match preview'
      : 'Sets won';
  return (
    <section
      className="s3-board"
      aria-label="Match scoreboard"
      style={{ '--home': pair[0].color, '--away': pair[1].color } as CSSProperties}
    >
      {s.status === 'Final' && m.highlight && (
        <img className="s3-finalphoto" src={m.highlight.url} alt="" width="960" height="540" />
      )}
      <div className="s3-boardtop">
        <Status value={s.status} />
        <span>{m.stage}</span>
      </div>
      <div className="s3-scorelabel">{label}</div>
      <div className="s3-pair">
        {pair.map((t, i) => (
          <div className="s3-side" key={t.id}>
            <Crest team={t} />
            <h2>{t.name}</h2>
            {s.status !== 'Upcoming' && (
              <strong className="s3-digits" aria-label={t.name + ' ' + label}>
                {showPoints ? s.points[i] : s.wins[i]}
              </strong>
            )}
          </div>
        ))}
        <span className="s3-versus" aria-hidden="true">
          {s.status === 'Upcoming' ? 'VS' : '–'}
        </span>
      </div>
      <div className="s3-boardfoot">
        {s.winner != null ? (
          <div>
            <b>{pair[s.winner].name} win</b>
            <div className="s3-partials">{s.sets.map((p) => p.join('–')).join('  /  ')}</div>
          </div>
        ) : s.status === 'Live' ? (
          <>
            <b>{showPoints ? 'Sets won · ' + s.wins.join(' – ') : 'Set ' + s.setNumber}</b>
            {s.pointLabel && <span className="s3-point">{s.pointLabel}</span>}
          </>
        ) : (
          <b>{dateLabel(m)}</b>
        )}
      </div>
    </section>
  );
}
export function FixtureRow({ m, teams }: { m: Fixture; teams: Team[] }) {
  const s = score(m),
    pair = sides(m, teams);
  return (
    <Link className="s3-row" to={matchPath(m)}>
      <span className="s3-rowmeta">
        <Status value={s.status} />
        <small>
          {dateLabel(m)} · {m.court}
        </small>
      </span>
      {pair.map((team, i) => (
        <span className="s3-rowteam" key={team.id}>
          <Crest team={team} />
          {team.name}
          <b>
            {s.status === 'Upcoming'
              ? '–'
              : s.status === 'Live' && m.mode === 'rallies'
                ? s.points[i]
                : s.wins[i]}
          </b>
        </span>
      ))}
      {s.status === 'Live' && (
        <small>
          {m.mode === 'sets' ? 'Updates after each set' : 'Set ' + s.setNumber} · Sets won{' '}
          {s.wins.join('–')}
        </small>
      )}
    </Link>
  );
}
function Photo({ media, label, context }: { media: Media; label: string; context?: string }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [expanded, setExpanded] = useState(false);
  return (
    <figure className="s3-photo">
      <button
        aria-label={'Enlarge ' + label}
        onClick={() => {
          setExpanded(true);
          dialog.current?.showModal();
        }}
      >
        <img
          src={media.thumbnail || media.url}
          srcSet={media.thumbnail ? media.thumbnail + ' 640w, ' + media.url + ' 1920w' : undefined}
          sizes="(max-width: 760px) 92vw, 520px"
          loading="lazy"
          width="640"
          height="360"
          alt={media.caption || label}
        />
        <span>Enlarge ↗</span>
      </button>
      <figcaption>
        {context && <small>{context} · </small>}
        {media.caption}
      </figcaption>
      <dialog ref={dialog} onClose={() => setExpanded(false)}>
        <button autoFocus onClick={() => dialog.current?.close()}>
          Close ×
        </button>
        {/* Full size loads on demand. */}
        {expanded && <img src={media.url} alt={media.caption} />}
      </dialog>
    </figure>
  );
}
function ShareMatch({ m, teams }: { m: Fixture; teams: Team[] }) {
  const url = new URL(useHref(matchPath(m)), location.origin).href;
  const s = score(m),
    pair = sides(m, teams);
  const result = s.status === 'Final';
  const message = [
    'SABIS Volleyball · Season 3',
    pair[0].name + ' vs ' + pair[1].name,
    result
      ? 'Final · ' + s.wins.join('–') + ' sets (' + s.sets.map((v) => v.join('–')).join(', ') + ')'
      : dateLabel(m) + ' · ' + m.court,
  ].join('\n');
  const [notice, setNotice] = useState('');
  async function share(native: boolean) {
    try {
      if (native && navigator.share) await navigator.share({ text: message, url });
      else {
        await navigator.clipboard.writeText(message + '\n' + url);
        setNotice('Copied to clipboard.');
      }
    } catch (err) {
      if (!(err instanceof Error && err.name === 'AbortError')) setNotice(message + '\n' + url);
    }
  }
  return (
    <div className="s3-share">
      <button className="s3-primary" onClick={() => share(true)}>
        {result ? 'Share result' : 'Share match'} ↗
      </button>
      <button onClick={() => share(false)}>{result ? 'Copy result' : 'Copy link'}</button>
      <span role="status">{notice}</span>
    </div>
  );
}
export function Match({ m, teams, matches }: { m: Fixture; teams: Team[]; matches: Fixture[] }) {
  const s = score(m),
    pair = sides(m, teams),
    lastEvent = m.events.at(-1);
  const next = matches.find(
    (n) =>
      n.startsAt >= m.startsAt &&
      n.id !== m.id &&
      !n.started &&
      n.teams.some((t) => m.teams.includes(t)),
  );
  const leaders = statLines(teams, [m]).filter((p) => p.total > 0);
  const media = s.status === 'Upcoming' ? m.poster : m.highlight;
  const index = media?.eventId ? m.events.findIndex((e) => e.id === media.eventId) : -1;
  const moment = index >= 0 ? score({ ...m, events: m.events.slice(0, index + 1) }) : null;
  const closing =
    index >= 0 &&
    moment &&
    moment.sets.length > score({ ...m, events: m.events.slice(0, index) }).sets.length;
  const momentLabel = moment
    ? 'Set ' +
      (closing ? moment.sets.length : moment.setNumber) +
      ' · ' +
      (closing ? moment.sets.at(-1)! : moment.points).join('–')
    : undefined;
  return (
    <>
      <div className="s3-heading">
        <h1>Match centre</h1>
      </div>
      <div className="s3-columns">
        <div>
          <Scoreboard m={m} teams={teams} />
          <div className="s3-info">
            {m.court} <span> / </span> {s.status === 'Upcoming' ? 'Panama' : dateLabel(m)}
          </div>
          <ShareMatch m={m} teams={teams} />
        </div>
        <aside>
          {s.status !== 'Upcoming' && (
            <section className="s3-panel">
              <h2>Set scores</h2>
              {m.mode === 'sets' && <p>Updates after each set</p>}
              <table>
                <caption className="sr-only">Set points by team</caption>
                <thead>
                  <tr>
                    <th>Set</th>
                    {pair.map((t) => (
                      <th key={t.id} scope="col">
                        {t.name}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {s.sets.map((p, i) => (
                    <tr key={i}>
                      <th scope="row">{i + 1}</th>
                      <td>{p[0]}</td>
                      <td>{p[1]}</td>
                    </tr>
                  ))}
                  {s.status === 'Live' && (
                    <tr className="s3-current">
                      <th scope="row">{s.setNumber} · Live</th>
                      {pair.map((t, i) => (
                        <td key={t.id}>{m.mode === 'rallies' ? s.points[i] : '–'}</td>
                      ))}
                    </tr>
                  )}
                </tbody>
              </table>
              {s.status === 'Live' && lastEvent && 'side' in lastEvent && (
                <p role="status">
                  Last point · {pair[lastEvent.side].name}
                  {s.last != null && ' · Serving'}
                  {s.streak >= 4 && ' · ' + s.streak + ' straight'}
                </p>
              )}
            </section>
          )}
          {media && (
            <section className="s3-panel">
              <h2>{s.status === 'Upcoming' ? 'Match poster' : 'Match moment'}</h2>
              <Photo
                media={media}
                label={s.status === 'Upcoming' ? 'match poster' : 'match moment'}
                context={momentLabel}
              />
            </section>
          )}
          {s.status === 'Final' && leaders.length > 0 && (
            <section className="s3-panel">
              <h2>Player spotlight</h2>
              {leaders
                .filter((p) => p.total === leaders[0].total)
                .map((p) => (
                  <p key={p.id}>
                    <Link to={root + '/player/' + p.id}>{p.name}</Link> · {p.total} recorded {p.total === 1 ? 'action' : 'actions'}
                  </p>
                ))}
            </section>
          )}
          {s.status === 'Upcoming' && (
            <section className="s3-panel">
              <h2>Match format</h2>
              {configured(m.rules) ? (
                <p>
                  First to {m.rules.setsToWin} sets · {m.rules.target} points per set · Win by{' '}
                  {m.rules.margin} · Deciding set to {m.rules.decidingTarget}.
                </p>
              ) : (
                <p>Awaiting the official match format.</p>
              )}
              <small>
                {m.mode === 'sets' ? 'Updates after each set' : 'Point-by-point coverage'}
              </small>
            </section>
          )}
          {s.status === 'Final' && next && (
            <>
              <h2>Next match</h2>
              <FixtureRow m={next} teams={teams} />
            </>
          )}
          <Link className="s3-textlink" to={matchPath(m) + '/score'}>
            Scoring desk →
          </Link>
        </aside>
      </div>
    </>
  );
}
