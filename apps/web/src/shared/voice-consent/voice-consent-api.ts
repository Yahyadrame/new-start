const headers = (token: string) => ({ authorization: `Bearer ${token}` });

/** Identifiant du compte qui a refusé la lecture de ses photos ; effacé à la déconnexion. */
export const PHOTO_DECLINED_KEY = 'ns.photo-consent-declined';

type Kind = 'voice' | 'photo';

async function request(kind: Kind, token: string, accepted?: boolean): Promise<Response> {
  const res = await fetch(
    `/api/onboarding/${kind}-consent`,
    accepted === undefined
      ? { headers: headers(token) }
      : {
          method: 'PUT',
          headers: { ...headers(token), 'content-type': 'application/json' },
          body: JSON.stringify({ accepted }),
        },
  );
  if (!res.ok) throw new Error(`${kind}-consent ${res.status}`);
  return res;
}

const read = async (kind: Kind, token: string) =>
  ((await (await request(kind, token)).json()) as { accepted: boolean }).accepted;

export const getVoiceConsent = (token: string) => read('voice', token);
/** `null` : la lecture des photos n'est pas proposée à cette personne (mineure ou âge inconnu). */
export async function getPhotoConsent(token: string): Promise<boolean | null> {
  const res = await request('photo', token);
  const { accepted, allowed } = (await res.json()) as { accepted: boolean; allowed?: boolean };
  return allowed === false ? null : accepted;
}

export async function setVoiceConsent(token: string, accepted: boolean): Promise<void> {
  await request('voice', token, accepted);
}

export async function setPhotoConsent(token: string, accepted: boolean): Promise<void> {
  await request('photo', token, accepted);
}
