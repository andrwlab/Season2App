import { lazy, Suspense, useRef, useState, type CSSProperties } from 'react';
import { Link } from 'react-router-dom';
import { signInWithEmailAndPassword } from 'firebase/auth';
import { useAuth } from '../AuthContext';
import { canScoreMatches } from '../auth/roles';
import { signInWithGoogle } from '../auth/googleSignIn';
import { auth, season3Rehearsal } from '../firebase';
import {
  actions,
  configured,
  score,
  type Action,
  type Command,
  type Fixture,
  type Side,
  type Team,
} from './score';
import { record } from './data';
import { matchPath, sides, Scoreboard } from './Match';
const MediaEditor = lazy(() => import('./MediaEditor'));

export default function Scorer({ m, teams, stale }: { m: Fixture; teams: Team[]; stale: boolean }) {
  const account = useAuth();
  const locked = useRef(false),
    lastTap = useRef({ time: 0, label: '' });
  const [pending, setPending] = useState(''),
    [notice, setNotice] = useState('');
  const [awaitRevision, setAwaitRevision] = useState(0);
  const [totals, setTotals] = useState(['', '']);
  const [credit, setCredit] = useState(''),
    [action, setAction] = useState<Action>('Attack');
  const pair = sides(m, teams),
    s = score(m);
  const syncing = pending || m.revision < awaitRevision;
  const disabled = !!syncing || stale || !configured(m.rules);
  async function commit(cmd: Command, label: string) {
    const now = Date.now();
    if (
      disabled ||
      locked.current ||
      (lastTap.current.label === label && now - lastTap.current.time < 400)
    )
      return;
    lastTap.current = { time: now, label };
    locked.current = true;
    setPending(label);
    setNotice('');
    try {
      await record(m, cmd);
      setAwaitRevision(m.revision + 1);
      setNotice('Confirmed · ' + label);
      setCredit('');
      setTotals(['', '']);
    } catch (e) {
      setNotice(e instanceof Error ? e.message : 'Update failed. Check the score and retry.');
    } finally {
      locked.current = false;
      setPending('');
    }
  }
  function point(side: Side) {
    const player = pair[side].players?.find((p) => p.id === credit);
    void commit(
      {
        kind: 'record',
        entry: { id: crypto.randomUUID(), side, ...(player ? { player: player.id, action } : {}) },
      },
      pair[side].name + ' +1',
    );
  }
  async function login() {
    setNotice('');
    try {
      if (season3Rehearsal)
        await signInWithEmailAndPassword(auth, 'desk@example.test', 'rehearsal-only');
      else await signInWithGoogle(auth);
    } catch {
      setNotice('Sign-in failed. Check the account and try again.');
    }
  }
  return (
    <>
      <div className="s3-heading">
        <small>{m.stage}</small>
        <h1>Scoring desk</h1>
        <Link to={matchPath(m)}>Spectator view ↗</Link>
      </div>
      {!canScoreMatches(account?.role) ? (
        <section className="s3-panel">
          {account?.loading ? (
            <p>Checking access…</p>
          ) : account?.user ? (
            <p>A scorekeeper or admin role is required.</p>
          ) : (
            <button onClick={login}>
              {season3Rehearsal ? 'Sign in to rehearsal' : 'Sign in with Google'}
            </button>
          )}
          <p role="status">{notice}</p>
        </section>
      ) : (
        <div className="s3-columns">
          <Scoreboard m={m} teams={teams} />
          <div className="s3-desk">
            <section className="s3-panel">
              <h2>
                {s.status === 'Upcoming'
                  ? 'Match controls'
                  : s.status === 'Final'
                    ? 'Result confirmed'
                    : 'Record set ' + s.setNumber}
              </h2>
              {!configured(m.rules) && <p>Configure the official match format before starting.</p>}
              {stale && <p role="alert">Connection lost. Scoring resumes after sync.</p>}
              {!m.started ? (
                <button
                  className="s3-primary"
                  disabled={disabled}
                  onClick={() => commit({ kind: 'start' }, 'Match started')}
                >
                  Start match
                </button>
              ) : (
                s.status === 'Live' &&
                (m.mode === 'rallies' ? (
                  <>
                    <div className="s3-pointbuttons">
                      {pair.map((t, i) => (
                        <button
                          key={t.id}
                          style={{ '--team': t.color } as CSSProperties}
                          disabled={disabled}
                          onClick={() => point(i as Side)}
                          aria-label={'Point for ' + t.name}
                        >
                          <strong>+1</strong>
                          {t.name}
                        </button>
                      ))}
                    </div>
                    <details>
                      <summary>Credit a player (optional)</summary>
                      <label>
                        Player
                        <select
                          aria-label="Player"
                          value={credit}
                          onChange={(e) => setCredit(e.target.value)}
                        >
                          <option value="">Score only</option>
                          {pair.map((t) => (
                            <optgroup key={t.id} label={t.name}>
                              {t.players?.map((p) => (
                                <option key={p.id} value={p.id}>
                                  {p.name}
                                </option>
                              ))}
                            </optgroup>
                          ))}
                        </select>
                      </label>
                      <label>
                        Action
                        <select
                          aria-label="Action"
                          value={action}
                          onChange={(e) => setAction(e.target.value as Action)}
                        >
                          {actions.map((a) => (
                            <option key={a}>{a}</option>
                          ))}
                        </select>
                      </label>
                    </details>
                  </>
                ) : (
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      void commit(
                        {
                          kind: 'record',
                          entry: {
                            id: crypto.randomUUID(),
                            points: [Number(totals[0]), Number(totals[1])],
                          },
                        },
                        'Set saved',
                      );
                    }}
                  >
                    {pair.map((t, i) => (
                      <label key={t.id}>
                        {t.name}
                        <input
                          type="number"
                          required
                          min="0"
                          step="1"
                          inputMode="numeric"
                          value={totals[i]}
                          onChange={(e) =>
                            setTotals(totals.map((v, k) => (i === k ? e.target.value : v)))
                          }
                        />
                      </label>
                    ))}
                    <button className="s3-primary" disabled={disabled}>
                      Save set score
                    </button>
                  </form>
                ))
              )}
              {m.events.length > 0 && (
                <button
                  disabled={disabled}
                  onClick={() => commit({ kind: 'undo' }, 'Last entry undone')}
                >
                  {m.mode === 'rallies' ? 'Undo last point' : 'Undo last set'}
                </button>
              )}
              <p className="s3-feedback" role="status">
                {pending
                  ? 'Pending · ' + pending
                  : syncing
                    ? 'Refreshing confirmed score…'
                    : notice || (m.started ? 'Score confirmed' : '')}
              </p>
            </section>
            {account?.role === 'admin' && (
              <Suspense fallback={<p>Loading media tools…</p>}>
                <MediaEditor m={m} />
              </Suspense>
            )}
          </div>
        </div>
      )}
    </>
  );
}
