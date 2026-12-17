'use client';

import type { TwoFactorStatus } from '@newstart/shared';
import { Button, Skeleton, Tabs, TabsContent, TabsList, TabsTrigger } from '@newstart/ui';
import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import fr from '../../shared/i18n/fr.json';
import { AdminsPanel, LimitsPanel, MaintenancePanel } from './settings-lists';
import { getAdmin } from './stats-api';
import { TwoFactorSetup } from './two-factor';

const t = fr.adminShell.settings;
const tab =
  'whitespace-nowrap rounded-[9px] data-[state=active]:bg-surface-1 data-[state=active]:text-text';

/** Réglages de la console : sécurité du compte, affichage. */
export function AdminSettings() {
  const [status, setStatus] = useState<TwoFactorStatus | 'loading' | 'error'>('loading');
  const refresh = useCallback(() => {
    getAdmin<TwoFactorStatus>('security').then(setStatus, () => setStatus('error'));
  }, []);
  useEffect(refresh, [refresh]);

  return (
    <main className="px-3.5 pb-12 md:px-6">
      <Tabs defaultValue="security">
        <TabsList aria-label={t.tabsLabel} className="rounded-xl bg-surface-2">
          <TabsTrigger value="security" className={tab}>
            {t.security}
          </TabsTrigger>
          <TabsTrigger value="limits" className={tab}>
            {t.limits}
          </TabsTrigger>
          <TabsTrigger value="admins" className={tab}>
            {t.admins}
          </TabsTrigger>
          <TabsTrigger value="maintenance" className={tab}>
            {t.maintenance}
          </TabsTrigger>
          <TabsTrigger value="display" className={tab}>
            {t.display}
          </TabsTrigger>
        </TabsList>
        <TabsContent value="security">
          {status === 'loading' && <Skeleton className="h-32 rounded-2xl" />}
          {status === 'error' && <p role="alert">{fr.adminShell.home.error}</p>}
          {typeof status === 'object' && (
            <TwoFactorSetup enabled={status.enabled} onChange={refresh} />
          )}
        </TabsContent>
        <TabsContent value="limits">
          <LimitsPanel />
        </TabsContent>
        <TabsContent value="admins">
          <AdminsPanel />
        </TabsContent>
        <TabsContent value="maintenance">
          <MaintenancePanel />
        </TabsContent>
        <TabsContent value="display">
          <Button asChild variant="outline">
            <Link href="/chats">{fr.adminShell.viewApp}</Link>
          </Button>
        </TabsContent>
      </Tabs>
    </main>
  );
}
