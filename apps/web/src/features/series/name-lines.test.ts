import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { nameRecording, prepareNameLines } from './name-lines';

const reply = { lines: [{ text: "I'm Awa.", audio: 'AQID', mimeType: 'audio/wav' }] };

beforeEach(() => {
  URL.createObjectURL = vi.fn(() => 'blob:awa');
  URL.revokeObjectURL = vi.fn();
});
afterEach(() => vi.unstubAllGlobals());

describe('prepareNameLines', () => {
  it('garde le son de chaque réplique au prénom', async () => {
    const fetchMock = vi.fn().mockResolvedValue({ ok: true, json: async () => reply });
    vi.stubGlobal('fetch', fetchMock);
    await prepareNameLines('tok', 's1e01');
    expect(fetchMock).toHaveBeenCalledWith('/api/episodes/s1e01/name-lines', {
      method: 'POST',
      headers: { authorization: 'Bearer tok' },
    });
    expect(nameRecording("I'm Awa.")).toBe('blob:awa');
  });

  it('oublie le son de l’épisode précédent, même si la demande échoue', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: false }));
    await prepareNameLines('tok', 's1e04');
    expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:awa');
    expect(nameRecording("I'm Awa.")).toBeUndefined();
  });

  it('ne casse rien si le réseau tombe', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('réseau')));
    await expect(prepareNameLines('tok', 's1e01')).resolves.toBeUndefined();
  });
});
