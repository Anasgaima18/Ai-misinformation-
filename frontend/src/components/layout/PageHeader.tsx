import { ReactNode } from 'react';
import BlurText from '../reactbits/BlurText';

type PageHeaderProps = {
  kicker: string;
  title: string;
  description?: string;
  actions?: ReactNode;
};

export default function PageHeader({ kicker, title, description, actions }: PageHeaderProps) {
  return (
    <div className="mb-10 flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
      <div className="max-w-3xl">
        <p className="section-kicker">{kicker}</p>
        <BlurText text={title} className="mt-3 font-display text-4xl leading-tight text-parchment md:text-5xl" />
        {description ? <p className="mt-4 max-w-2xl text-base leading-relaxed text-mist md:text-lg">{description}</p> : null}
      </div>
      {actions ? <div className="flex flex-wrap gap-3">{actions}</div> : null}
    </div>
  );
}
