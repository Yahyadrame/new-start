import type { MessageItem } from '@newstart/shared';
import { cn } from '@newstart/ui';
import Link from 'next/link';
import fr from '../../shared/i18n/fr.json';

const t = fr.statuses;

/** Le statut auquel le message répond ; on le rouvre tant qu'il est visible. */
export function StatusQuote({
  status,
  agentName,
  onDark = false,
}: Readonly<{
  status: NonNullable<MessageItem['statusReply']>;
  agentName: string;
  onDark?: boolean;
}>) {
  const title = t.quoteTitle.replace('{name}', agentName);
  const box = cn(
    'mb-1.5 block rounded-lg border-l-4 px-2.5 py-1.5 text-[13px]',
    onDark ? 'border-on-accent bg-black/10' : 'border-accent-text bg-surface-1',
  );
  const content = (
    <>
      <span className="block font-semibold">
        {title}
        {status.expired && ` · ${t.quoteExpired}`}
      </span>
      <span lang="en" className="line-clamp-2">
        {status.text}
      </span>
    </>
  );
  if (status.expired) return <div className={box}>{content}</div>;
  return (
    <Link href={`/statuses?post=${status.postId}`} className={cn(box, 'min-h-11')}>
      {content}
    </Link>
  );
}
