// Fixed loopback endpoints and a demo-* project ensure this can only seed the rehearsal.
import admin from 'firebase-admin';
import { readFile } from 'node:fs/promises';
process.env.FIRESTORE_EMULATOR_HOST = '127.0.0.1:8185';
process.env.FIREBASE_AUTH_EMULATOR_HOST = '127.0.0.1:9198';
admin.initializeApp({ projectId: 'demo-season3' });
const db = admin.firestore(),
  auth = admin.auth();
for (const [uid, role] of [
  ['desk', 'admin'],
  ['keeper', 'scorekeeper'],
]) {
  const account = { email: uid + '@example.test', password: 'rehearsal-only' };
  try {
    await auth.createUser({ uid, ...account });
  } catch (e) {
    if (e.code !== 'auth/uid-already-exists') throw e;
    await auth.updateUser(uid, account);
  }
  await auth.setCustomUserClaims(uid, { role });
  await db.doc('users/' + uid).set({ role });
}
const season = db.doc('volleyballSeasons/season-3');
const teams = [
  {
    id: 'blue',
    name: 'Blue Raptors',
    color: '#477deb',
    logo: 'season3/blueraptors.webp',
    players: [{ id: 'alex', name: 'Alex Vale' }],
  },
  {
    id: 'green',
    name: 'Green Vipers',
    color: '#48c598',
    logo: 'season3/greenvipers.webp',
    players: [{ id: 'sam', name: 'Sam Brook' }],
  },
  {
    id: 'gold',
    name: 'Yellow Lions',
    color: '#e4b747',
    logo: 'season3/yellowlions.webp',
    players: [{ id: 'jules', name: 'Jules Ray' }],
  },
];
const base = {
  teams: ['blue', 'green'],
  stage: 'Pool A',
  court: 'Court 1',
  startsAt: '2027-01-22T15:00:00-05:00',
  mode: 'rallies',
  started: false,
  revision: 0,
  events: [],
  rules: { setsToWin: 2, target: 5, decidingTarget: 3, margin: 2 },
};
const posterEndpoint = 'http://127.0.0.1:9298/v0/b/demo-season3.appspot.com/o';
const asset = await readFile(new URL('./rehearsal-poster.webp', import.meta.url));
const posterName = 'volleyballSeason3/opener/demo-poster';
const response = await fetch(posterEndpoint + '?name=' + encodeURIComponent(posterName), {
  method: 'POST',
  headers: { Authorization: 'Bearer owner', 'Content-Type': 'image/webp' },
  body: asset,
});
if (!response.ok) throw new Error('Storage emulator could not seed the poster: ' + response.status);
const poster = {
  url: posterEndpoint + '/' + encodeURIComponent(posterName) + '?alt=media',
  caption: 'Opening match · Pool A',
};
const batch = db.batch();
batch.set(season, { teams });
batch.set(season.collection('fixtures').doc('opener'), { ...base, poster });
batch.set(season.collection('fixtures').doc('court-two'), {
  ...base,
  court: 'Court 2',
  teams: ['green', 'gold'],
  mode: 'sets',
  startsAt: '2027-01-22T16:00:00-05:00',
});
const rallies = [
  ...Array.from({ length: 25 }, () => 0),
  ...Array.from({ length: 38 }, (_, i) => i % 2),
  1,
  1,
  1,
  0,
  0,
  0,
  0,
].map((side, i) => ({ id: 'r' + i, side }));
batch.set(season.collection('fixtures').doc('pressure'), {
  ...base,
  stage: 'Practice',
  teams: ['blue', 'gold'],
  started: true,
  events: rallies,
  revision: rallies.length + 1,
  rules: { setsToWin: 2, target: 25, decidingTarget: 15, margin: 2 },
  startsAt: '2027-01-22T14:00:00-05:00',
});
await batch.commit();
await db.terminate();
console.log(
  'Rehearsal ready. Open /volleyball/season-3/match/opener in two separate browser profiles. Sign in on the scoring desk only.',
);
