import { notFound } from 'next/navigation';
import { EpisodeScreen, findEpisode } from '../../../features/series';

export default async function Page({
  params,
}: Readonly<{ params: Promise<{ episodeId: string }> }>) {
  const episode = findEpisode((await params).episodeId);
  if (!episode) notFound();
  return <EpisodeScreen episode={episode} />;
}
