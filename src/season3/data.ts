import { useEffect, useState } from 'react';
import { collection, doc, onSnapshot, runTransaction } from 'firebase/firestore';
import { db } from '../firebase';
import { apply, type Fixture, type Command, type Team } from './score';

const season = doc(db, 'volleyballSeasons', 'season-3');
const fixtures = collection(season, 'fixtures');
export const fixtureRef = (id: string) => doc(fixtures, id);
export function useTournament() {
  const [teams, setTeams] = useState<Team[]>([]);
  const [matches, setMatches] = useState<Fixture[]>([]);
  const [received, setReceived] = useState([false, false]);
  const [cached, setCached] = useState([true, true]);
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);
  const [waitingForServer, setWaitingForServer] = useState(false);
  const [online, setOnline] = useState(navigator.onLine);
  useEffect(() => {
    const sync = () => setOnline(navigator.onLine);
    window.addEventListener('online', sync);
    window.addEventListener('offline', sync);
    return () => {
      window.removeEventListener('online', sync);
      window.removeEventListener('offline', sync);
    };
  }, []);
  useEffect(() => {
    setError('');
    const update = (i: number, fromCache: boolean, hasData: boolean) => {
      if (hasData || !fromCache) setReceived((r) => r.map((v, k) => i === k || v));
      setCached((r) => r.map((v, k) => (i === k ? fromCache : v)));
    };
    const failed = () =>
      setError('Tournament updates are unavailable. Check your connection and retry.');
    const opts = { includeMetadataChanges: true };
    const stopSeason = onSnapshot(
      season,
      opts,
      (s) => {
        setTeams(s.data()?.teams || []);
        update(0, s.metadata.fromCache, s.exists());
      },
      failed,
    );
    const stopMatches = onSnapshot(
      fixtures,
      opts,
      (s) => {
        setMatches(
          s.docs
            .map((d) => ({ ...d.data(), id: d.id }) as Fixture)
            .sort((a, b) => a.startsAt.localeCompare(b.startsAt)),
        );
        update(1, s.metadata.fromCache, !s.empty);
      },
      failed,
    );
    return () => {
      stopSeason();
      stopMatches();
    };
  }, [attempt]);
  const loading = !received.every(Boolean);
  useEffect(() => {
    setWaitingForServer(false);
    if (!loading) return;
    const timer = window.setTimeout(() => setWaitingForServer(true), 8000);
    return () => window.clearTimeout(timer);
  }, [loading, attempt]);
  return {
    teams,
    matches,
    loading,
    stale: !online || cached.some(Boolean),
    online,
    error: error || (waitingForServer ? 'Waiting for a connection to the tournament.' : ''),
    retry: () => setAttempt((n) => n + 1),
  };
}
export async function record(m: Fixture, command: Command) {
  await runTransaction(db, async (tx) => {
    const ref = fixtureRef(m.id);
    const snapshot = await tx.get(ref);
    if (!snapshot.exists() || snapshot.data().revision !== m.revision)
      throw new Error(
        'The score changed at another table. Check the scoreboard before trying again.',
      );
    tx.update(ref, apply({ ...snapshot.data(), id: ref.id } as Fixture, command));
  });
}
