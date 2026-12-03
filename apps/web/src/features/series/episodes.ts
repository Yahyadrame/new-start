import { Episode } from '@newstart/shared';
import e01 from '../../../../../content/series/s1/e01.json';
import e02 from '../../../../../content/series/s1/e02.json';
import e03 from '../../../../../content/series/s1/e03.json';
import e04 from '../../../../../content/series/s1/e04.json';
import e05 from '../../../../../content/series/s1/e05.json';
import e06 from '../../../../../content/series/s1/e06.json';
import e07 from '../../../../../content/series/s1/e07.json';

/** La semaine 1, lue dans `content/` au moment du build (NS-402). */
export const EPISODES: Episode[] = [e01, e02, e03, e04, e05, e06, e07].map((e) => Episode.parse(e));

export const findEpisode = (id: string) => EPISODES.find((e) => e.id === id);
