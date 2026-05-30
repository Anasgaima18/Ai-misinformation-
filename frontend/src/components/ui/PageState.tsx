import { ReactNode } from 'react';

type PageStateProps = {
  variant: 'loading' | 'error' | 'empty';
  message: string;
  description?: string;
  action?: ReactNode;
  fullscreen?: boolean;
};

export default function PageState({
  variant,
  message,
  description,
  action,
  fullscreen = false,
}: PageStateProps) {
  const shellClass = fullscreen
    ? 'flex min-h-screen flex-col items-center justify-center bg-background px-6'
    : 'surface-panel p-10 text-center';

  return (
    <div className={shellClass}>
      {variant === 'loading' ? (
        <div className="mx-auto size-12 animate-spin rounded-full border-2 border-black/10 border-t-[#0084FF]" />
      ) : null}
      <p className={`text-sm uppercase tracking-[0.24em] text-muted-foreground ${variant === 'loading' ? 'mt-4' : ''}`}>
        {message}
      </p>
      {description ? <p className="mt-3 text-base text-muted-foreground">{description}</p> : null}
      {action ? <div className="mt-6 flex justify-center">{action}</div> : null}
    </div>
  );
}
