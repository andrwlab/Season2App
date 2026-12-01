export type Side = 0 | 1;
export type Pair = [number, number];
export const actions = ['Attack', 'Block', 'Assist', 'Service'] as const;
export type Action = (typeof actions)[number];
export type Rules = { setsToWin: number; target: number; margin: number; decidingTarget: number };
export type Rally = { id: string; side: Side; player?: string; action?: Action };
export type CompletedSet = { id: string; points: Pair };
export type Entry = Rally | CompletedSet;
export type Team = {
  id: string;
  name: string;
  color: string;
  logo?: string;
  players?: { id: string; name: string }[];
};
export type Media = { url: string; thumbnail?: string; caption: string; eventId?: string };
export type Fixture = {
  id: string;
  teams: [string, string];
  startsAt: string;
  court: string;
  stage: string;
  rules?: Rules;
  mode: 'rallies' | 'sets';
  started: boolean;
  revision: number;
  events: Entry[];
  poster?: Media;
  highlight?: Media;
};
export function configured(r?: Rules): r is Rules {
  return (
    !!r &&
    [r.setsToWin, r.target, r.margin, r.decidingTarget].every(
      (n) => Number.isSafeInteger(n) && n > 0,
    )
  );
}
function target(rules: Rules, wins: Pair) {
  return rules.setsToWin > 1 && wins.every((n) => n === rules.setsToWin - 1)
    ? rules.decidingTarget
    : rules.target;
}
function won(points: Pair, goal: number, margin: number) {
  return Math.max(...points) >= goal && Math.abs(points[0] - points[1]) >= margin;
}
export function score(m: Fixture) {
  const wins: Pair = [0, 0],
    sets: Pair[] = [];
  let points: Pair = [0, 0],
    streak = 0,
    last: Side | undefined,
    winner: Side | undefined;
  const rules = m.rules;
  if (m.started && configured(rules))
    for (const event of m.events) {
      if ('points' in event) points = [...event.points];
      else {
        points[event.side]++;
        streak = last === event.side ? streak + 1 : 1;
        last = event.side;
      }
      if (won(points, target(rules, wins), rules.margin)) {
        const side = points[0] > points[1] ? 0 : 1;
        wins[side]++;
        sets.push(points);
        if (wins[side] === rules.setsToWin) {
          winner = side;
          break;
        }
        points = [0, 0];
        streak = 0;
        last = undefined;
      }
    }
  const status = winner != null ? 'Final' : m.started ? 'Live' : 'Upcoming';
  let pointLabel = '';
  if (status === 'Live' && configured(rules) && m.mode === 'rallies') {
    const side = points[0] >= points[1] ? 0 : 1;
    const next: Pair = [...points];
    next[side]++;
    if (won(next, target(rules, wins), rules.margin))
      pointLabel = wins[side] + 1 === rules.setsToWin ? 'Match point' : 'Set point';
  }
  return {
    status,
    wins,
    sets,
    points,
    winner,
    last,
    streak,
    pointLabel,
    setNumber: sets.length + (winner == null ? 1 : 0),
  };
}
export type Command = { kind: 'start' | 'undo' } | { kind: 'record'; entry: Entry };
export function apply(m: Fixture, command: Command) {
  if (!configured(m.rules)) throw new Error('The match format needs configuration.');
  const state = score(m);
  if (command.kind === 'start') {
    if (m.started) throw new Error('This match has already started.');
    return { started: true, revision: m.revision + 1 };
  }
  if (!m.started) throw new Error('Start the match first.');
  let events = m.events.slice();
  if (command.kind === 'undo') {
    if (!events.length) throw new Error('There is nothing to correct.');
    events.pop();
  } else if (command.kind === 'record') {
    if (state.winner != null) throw new Error('The match is final.');
    const e = command.entry;
    if (m.mode === 'sets' && 'points' in e) {
      const p = e.points;
      const goal = target(m.rules, state.wins);
      const previous: Pair = [...p];
      previous[p[0] > p[1] ? 0 : 1]--;
      if (
        !p.every((n) => Number.isSafeInteger(n) && n >= 0) ||
        !won(p, goal, m.rules.margin) ||
        won(previous, goal, m.rules.margin)
      )
        throw new Error('Enter a legal closing score for this set.');
    } else if (m.mode !== 'rallies' || !('side' in e) || ![0, 1].includes(e.side)) {
      throw new Error('This entry does not match the scoring mode.');
    }
    events.push(e);
  }
  return { revision: m.revision + 1, events };
}
export function statLines(teams: Team[], matches: Fixture[]) {
  return teams
    .flatMap((t) =>
      (t.players || []).map((player) => {
        const stats = { Attack: 0, Block: 0, Assist: 0, Service: 0 };
        for (const m of matches)
          for (const e of m.events) {
            if ('side' in e && m.teams[e.side] === t.id && e.player === player.id && e.action)
              stats[e.action]++;
          }
        return {
          ...player,
          team: t,
          stats,
          total: Object.values(stats).reduce((a, b) => a + b, 0),
        };
      }),
    )
    .sort((a, b) => b.total - a.total || a.name.localeCompare(b.name));
}
