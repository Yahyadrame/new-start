import { DailyChallenge } from '../../features/games';
import { ProgressScreen } from '../../features/progress';
import { TodayEpisode } from '../../features/series';
import { DailySurprise } from '../../features/surprise';

export default function Page() {
  return (
    <ProgressScreen
      today={
        <>
          <TodayEpisode />
          <DailyChallenge after={<DailySurprise />} />
        </>
      }
    />
  );
}
