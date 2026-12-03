'use client';

import { Tabs, TabsContent, TabsList, TabsTrigger } from '@newstart/ui';
import type { ReactNode } from 'react';
import fr from '../../shared/i18n/fr.json';
import { BottomNav, NotificationsBell } from '../../shared/navigation';
import { GamesTab } from './games-tab';

const t = fr.play;
const segment = 'flex-1 data-[state=active]:bg-bg data-[state=active]:text-text';

/** Onglet « Jouer » : les jeux et la série au même endroit (NS-308). */
export function PlayScreen({
  initialTab = 'games',
  series,
}: Readonly<{ initialTab?: 'games' | 'series'; series?: ReactNode }>) {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col px-4 pt-12 pb-28 lg:max-w-[1104px] lg:px-8 lg:pb-10">
      <Tabs defaultValue={initialTab} className="flex flex-col gap-5">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <header className="flex items-center justify-between">
            <h1 className="font-display text-[28px] leading-tight font-bold tracking-[-0.02em]">
              {t.title}
            </h1>
            <NotificationsBell />
          </header>
          <TabsList className="w-full lg:w-80">
            <TabsTrigger value="games" className={segment}>
              {t.games}
            </TabsTrigger>
            <TabsTrigger value="series" className={segment}>
              {t.series}
            </TabsTrigger>
          </TabsList>
        </div>
        {/* forceMount : une partie en cours reste en place pendant un passage par la série. */}
        <TabsContent value="games" forceMount className="mt-0 data-[state=inactive]:hidden">
          <GamesTab />
        </TabsContent>
        {/* La série est une autre fonctionnalité : la page la passe ici. */}
        <TabsContent value="series" className="mt-0 lg:max-w-2xl">
          {series}
        </TabsContent>
      </Tabs>
      <BottomNav />
    </main>
  );
}
