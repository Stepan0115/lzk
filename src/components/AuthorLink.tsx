import { AUTHOR_NAME, AUTHOR_URL } from '../lib/brand';
import { cn } from './ui';

interface AuthorLinkProps {
  className?: string;
  /** Текст перед именем автора, по умолчанию «by». */
  prefix?: string;
  /** Показывать имя как @Step11kk вместо Step11kk. */
  at?: boolean;
}

/** Ссылка на автора приложения в Telegram. */
export function AuthorLink({ className, prefix = 'by', at = false }: AuthorLinkProps) {
  return (
    <a
      className={cn('author-link', className)}
      href={AUTHOR_URL}
      target="_blank"
      rel="noreferrer"
      title={`Автор приложения ${AUTHOR_NAME} в Telegram`}
    >
      {prefix} {at ? `@${AUTHOR_NAME}` : AUTHOR_NAME}
    </a>
  );
}
