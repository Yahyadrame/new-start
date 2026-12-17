import type { AdminAnnouncementItem, AnnouncementInput, AnnouncementItem } from '@newstart/shared';

const auth = (token: string) => ({ authorization: `Bearer ${token}` });
const json = { 'content-type': 'application/json' };

export async function fetchAdminAnnouncements(token: string): Promise<AdminAnnouncementItem[]> {
  const res = await fetch('/api/admin/announcements', { headers: auth(token) });
  if (!res.ok) throw new Error(`announcements ${res.status}`);
  return (await res.json()) as AdminAnnouncementItem[];
}

export async function createAnnouncement(
  token: string,
  input: AnnouncementInput,
): Promise<AnnouncementItem> {
  const res = await fetch('/api/admin/announcements', {
    method: 'POST',
    headers: { ...auth(token), ...json },
    body: JSON.stringify(input),
  });
  if (!res.ok) throw new Error(`announcements ${res.status}`);
  return (await res.json()) as AnnouncementItem;
}

export async function updateAnnouncement(
  token: string,
  id: string,
  input: AnnouncementInput,
): Promise<void> {
  const res = await fetch(`/api/admin/announcements/${id}`, {
    method: 'PATCH',
    headers: { ...auth(token), ...json },
    body: JSON.stringify(input),
  });
  if (!res.ok) throw new Error(`announcements ${res.status}`);
}

export async function deleteAnnouncement(token: string, id: string): Promise<void> {
  const res = await fetch(`/api/admin/announcements/${id}`, {
    method: 'DELETE',
    headers: auth(token),
  });
  if (!res.ok) throw new Error(`announcements ${res.status}`);
}
