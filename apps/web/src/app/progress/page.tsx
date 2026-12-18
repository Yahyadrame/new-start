import { DailyChallenge } from '../../features/games';
import { ProgressScreen } from '../../features/progress';
import { TodayEpisode } from '../../features/series';

export default function Page() {
  return (
    <ProgressScreen
      today={
        <>
          <TodayEpisode />
          <DailyChallenge />
        </>
      }
    />
  );
}
