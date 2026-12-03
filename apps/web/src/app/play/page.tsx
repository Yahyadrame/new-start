import { PlayScreen } from '../../features/games';
import { SeriesList } from '../../features/series';

export default async function Page({
  searchParams,
}: Readonly<{ searchParams: Promise<{ tab?: string }> }>) {
  const { tab } = await searchParams;
  return <PlayScreen initialTab={tab === 'series' ? 'series' : 'games'} series={<SeriesList />} />;
}
