import { useState } from 'react';
import { getDownloadURL, ref, uploadBytes } from 'firebase/storage';
import { updateDoc } from 'firebase/firestore';
import { storage } from '../firebase';
import { prepareMomentMedia } from '../pilot/momentMedia';
import { compressMomentImage } from '../pilot/momentImage';
import { fixtureRef } from './data';
import type { Fixture, Media } from './score';

export default function MediaEditor({ m }: { m: Fixture }) {
  const [file, setFile] = useState<File | null>(null);
  const [caption, setCaption] = useState('');
  const [kind, setKind] = useState<'poster' | 'highlight'>('highlight');
  const [busy, setBusy] = useState(false),
    [message, setMessage] = useState('');
  async function publish() {
    if (!file || !caption.trim() || busy) return;
    setBusy(true);
    setMessage('Preparing photo…');
    try {
      if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type))
        throw new Error('Choose a JPG, PNG or WebP photo.');
      const image = (await prepareMomentMedia(file, new AbortController().signal)).file;
      const thumb = await compressMomentImage(image, 640);
      const path = 'volleyballSeason3/' + m.id + '/' + crypto.randomUUID();
      async function upload(blob: Blob, suffix: string) {
        const target = ref(storage, path + suffix);
        await uploadBytes(target, blob, { contentType: blob.type });
        return getDownloadURL(target);
      }
      setMessage('Uploading photo…');
      const [url, thumbnail] = await Promise.all([upload(image, '-full'), upload(thumb, '-thumb')]);
      const media: Media = { url, thumbnail, caption: caption.trim() };
      if (kind === 'highlight' && m.events.length) media.eventId = m.events[m.events.length - 1].id;
      await updateDoc(fixtureRef(m.id), { [kind]: media });
      setMessage('Published.');
      setFile(null);
      setCaption('');
    } catch (e) {
      setMessage(e instanceof Error ? e.message : 'Photo upload failed. Try again.');
    } finally {
      setBusy(false);
    }
  }
  return (
    <details className="s3-panel">
      <summary>Publish match media</summary>
      <fieldset disabled={busy}>
        <label>
          Placement
          <select value={kind} onChange={(e) => setKind(e.target.value as typeof kind)}>
            <option value="highlight">Match moment</option>
            <option value="poster">Preview poster</option>
          </select>
        </label>
        <label>
          Photo
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={(e) => setFile(e.target.files?.[0] || null)}
          />
        </label>
        <label>
          Caption
          <input value={caption} maxLength={180} onChange={(e) => setCaption(e.target.value)} />
        </label>
        <button disabled={!file || !caption.trim()} onClick={publish}>
          Publish photo
        </button>
      </fieldset>
      <p role="status">{message}</p>
    </details>
  );
}
