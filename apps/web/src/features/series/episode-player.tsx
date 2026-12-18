'use client';

import type { Episode } from '@newstart/shared';
import { Button, Select } from '@newstart/ui';
import { Maximize2, Minimize2, Pause, Play, RotateCcw, SkipBack, SkipForward } from 'lucide-react';
import { useState, type CSSProperties } from 'react';
import fr from '../../shared/i18n/fr.json';
import { EpisodeArt } from './episode-art';
import { KaraokeLine } from './karaoke-line';
import { LineBar } from './line-bar';
import { useFullScreen } from './use-full-screen';
import { hasVideoStage, VideoStage } from './video-stage';
import { YourTurn } from './your-turn';
import type { Mood } from '../../shared/character/pose';
import { RATES, type Rate, useLinePlayer } from './use-line-player';

const t = fr.series.player;
// Ordre du bouton : EN+FR, aucun, EN.
const MODES = ['both', 'none', 'en'] as const;
// En plein écran les commandes sont posées sur l'image, en blanc dans les deux thèmes.
const ON_VIDEO = {
  '--color-text': '#fff',
  '--color-text-muted': 'rgba(255,255,255,0.8)',
  '--color-line': 'rgba(255,255,255,0.35)',
  '--color-surface-1': '#141414',
} as CSSProperties;
const NAME = 'text-[13px] font-semibold text-text-muted';

/** Étape « Regarder » : une réplique à la fois, lue par le navigateur (NS-403). */
export function EpisodePlayer({ episode, name }: Readonly<{ episode: Episode; name: string }>) {
  const fill = (text: string) => text.replaceAll('[prénom]', name);
  const texts = episode.lines.map((line) => fill(line.en));
  const player = useLinePlayer(
    texts,
    episode.lines.map((line) => line.speaker),
    // Seulement en vidéo : ailleurs, l'étape « Répéter » suffit.
    hasVideoStage(episode) ? episode.lines.map((line) => !!line.practice) : undefined,
  );
  const [reaction, setReaction] = useState<Mood>();
  const [mode, setMode] = useState(0);
  const [full, toggleFull] = useFullScreen();
  const line = episode.lines[player.index] as Episode['lines'][number];
  const subtitles = MODES[mode] as (typeof MODES)[number];
  const video = hasVideoStage(episode);
  const text = (
    <>
      <p className={video ? 'text-[11px] font-bold uppercase text-[#ccff00]' : NAME}>
        {fr.series.speakers[line.speaker]}
      </p>
      {subtitles !== 'none' && (
        <KaraokeLine
          text={fill(line.en)}
          progress={player.progress}
          className={video ? 'text-[15px] font-bold leading-snug sm:text-xl' : 'text-xl'}
        />
      )}
      {subtitles === 'both' && (
        <p className={video ? 'text-xs text-white/80 sm:text-sm' : 'text-[15px] text-text-muted'}>
          {fill(line.fr)}
        </p>
      )}
    </>
  );

  return (
    <div
      className={
        full
          ? 'fixed inset-0 z-50 flex flex-col items-center justify-center bg-black text-center text-text'
          : 'flex flex-col items-center gap-4 text-center'
      }
      style={full ? ON_VIDEO : undefined}
    >
      {video ? (
        <VideoStage
          episode={episode}
          at={player.index}
          mouth={player.mouth}
          ended={player.ended}
          full={full}
          reaction={player.held ? reaction : undefined}
        >
          {text}
        </VideoStage>
      ) : (
        <>
          <EpisodeArt day={Number(episode.id.slice(-2))} />
          <div className="flex min-h-36 flex-col items-center gap-2">{text}</div>
        </>
      )}
      {player.held && (
        <YourTurn
          key={player.index}
          text={texts[player.index] as string}
          name={name}
          full={full}
          onReaction={setReaction}
          onDone={() => {
            setReaction(undefined);
            player.resume();
          }}
        />
      )}
      <div
        className={
          full
            ? 'absolute inset-x-0 bottom-0 flex flex-col items-center bg-gradient-to-t from-black/85 to-transparent px-4 pt-6 pb-2'
            : 'contents'
        }
      >
        {video && (
          <LineBar
            texts={texts}
            index={player.index}
            progress={player.progress}
            onJump={player.go}
          />
        )}
        {!full && (
          <p className="text-[13px] text-text-muted">
            {t.position
              .replace('{n}', String(player.index + 1))
              .replace('{total}', String(episode.lines.length))}
          </p>
        )}
        <div className={full ? 'flex flex-wrap items-center justify-center gap-3' : 'contents'}>
          <div className="flex items-center gap-3">
            <Button variant="outline" size="icon" aria-label={t.previous} onClick={player.previous}>
              <SkipBack aria-hidden="true" className="size-5" />
            </Button>
            <Button
              size="icon"
              className="size-14"
              aria-label={player.playing ? t.pause : t.play}
              disabled={!player.voiceAvailable}
              onClick={player.playing ? player.pause : player.play}
            >
              {player.playing ? (
                <Pause aria-hidden="true" className="size-6" />
              ) : (
                <Play aria-hidden="true" className="size-6" />
              )}
            </Button>
            <Button variant="outline" size="icon" aria-label={t.next} onClick={player.next}>
              <SkipForward aria-hidden="true" className="size-5" />
            </Button>
          </div>
          <div className="flex flex-wrap justify-center gap-2">
            <Button variant="ghost" disabled={!player.voiceAvailable} onClick={player.replay}>
              <RotateCcw aria-hidden="true" className="size-4" />
              {t.replay}
            </Button>
            <Select
              className="w-auto"
              aria-label={t.speed}
              value={player.rate}
              onChange={(event) => player.setRate(Number(event.target.value) as Rate)}
            >
              {RATES.map((rate) => (
                <option key={rate} value={rate}>
                  {`${rate.toLocaleString('fr-FR')}×`}
                </option>
              ))}
            </Select>
            <Button
              variant="ghost"
              aria-label={t.subtitles.replace('{mode}', t.modes[subtitles])}
              onClick={() => setMode((mode + 1) % MODES.length)}
            >
              {t.modes[subtitles]}
            </Button>
            {video && (
              <Button
                variant="ghost"
                size="icon"
                aria-label={full ? t.exitFullscreen : t.fullscreen}
                onClick={toggleFull}
              >
                {full ? (
                  <Minimize2 aria-hidden="true" className="size-5" />
                ) : (
                  <Maximize2 aria-hidden="true" className="size-5" />
                )}
              </Button>
            )}
          </div>
        </div>
      </div>
      {!player.voiceAvailable && <p className="text-[15px] text-text-muted">{t.noVoice}</p>}
      {player.ended && <p className="rounded-2xl bg-surface-1 p-4">{fill(episode.teaser)}</p>}
    </div>
  );
}
