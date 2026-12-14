import assert from 'node:assert/strict';
import test from 'node:test';
import { apply, score, statLines, type Fixture, type Side } from '../src/season3/score';
const fixture: Fixture = {
  id: 'practice',
  teams: ['a', 'b'],
  court: 'Court 1',
  stage: 'Pool',
  startsAt: '',
  rules: { setsToWin: 2, target: 5, margin: 2, decidingTarget: 3 },
  mode: 'rallies',
  revision: 1,
  started: true,
  events: [],
};
function rallies(sides: Side[]) {
  return {
    ...fixture,
    events: sides.map((side, i) => ({
      id: String(i),
      side,
      action: 'Block' as const,
      player: 'p',
    })),
  };
}
test('deuce, streak and match point are derived again after undo', () => {
  const m = rallies([0, 0, 0, 0, 0, 1, 1, 1, 1, 0, 0, 0, 0]);
  assert.equal(score(m).streak, 4);
  assert.equal(score(m).pointLabel, '');
  const lead = { ...m, ...apply(m, { kind: 'record', entry: { id: 'new', side: 0 } }) };
  assert.equal(score(lead).pointLabel, 'Match point');
  const final = { ...lead, ...apply(lead, { kind: 'record', entry: { id: 'last', side: 0 } }) };
  assert.deepEqual(score(final).sets, [
    [5, 0],
    [6, 4],
  ]);
  assert.deepEqual(score({ ...final, ...apply(final, { kind: 'undo' }) }), score(lead));
  const lines = statLines(
    [{ id: 'a', name: 'A', color: 'blue', players: [{ id: 'p', name: 'P' }] }],
    [m],
  );
  assert.equal(lines[0].stats.Block, 9);
});
test('set-only accepts a legal extended decider and reopens it on undo', () => {
  const m: Fixture = {
    ...fixture,
    mode: 'sets',
    events: [
      { id: '1', points: [5, 2] },
      { id: '2', points: [4, 6] },
    ],
  };
  for (const points of [
    [2, 0],
    [8, 0],
    [5, 5],
    [-1, 5],
    [1.5, 5],
  ]) {
    assert.throws(() =>
      apply(m, { kind: 'record', entry: { id: '3', points: [points[0], points[1]] } }),
    );
  }
  const final = { ...m, ...apply(m, { kind: 'record', entry: { id: '3', points: [4, 2] } }) };
  assert.equal(score(final).winner, 0);
  assert.deepEqual(score({ ...final, ...apply(final, { kind: 'undo' }) }), score(m));
});
test('unconfigured match cannot start; a single-set match uses its normal target', () => {
  assert.throws(() => apply({ ...fixture, rules: undefined, started: false }, { kind: 'start' }));
  const m = { ...rallies([0, 0, 0]), rules: { ...fixture.rules!, setsToWin: 1 } };
  assert.equal(score(m).status, 'Live');
});
