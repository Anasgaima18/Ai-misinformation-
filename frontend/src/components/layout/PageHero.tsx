import { motion, useReducedMotion } from 'framer-motion';
import { ReactNode } from 'react';
import BlurText from '../reactbits/BlurText';

type PageHeroProps = {
  kicker: string;
  title: string;
  description?: string;
  actions?: ReactNode;
};

export default function PageHero({ kicker, title, description, actions }: PageHeroProps) {
  const reduceMotion = useReducedMotion();

  return (
    <section className="surface-panel relative mb-10 overflow-hidden px-6 py-10 lg:px-10 lg:py-12">
      <div className="relative z-10 flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
        <div className="max-w-3xl">
          <motion.p
            initial={reduceMotion ? false : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
            className="section-kicker"
          >
            {kicker}
          </motion.p>
          <BlurText text={title} className="font-brand mt-3 text-4xl font-bold leading-tight tracking-[-0.02em] text-foreground md:text-5xl" />
          {description ? (
            <motion.p
              initial={reduceMotion ? false : { opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.15, duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
              className="mt-4 max-w-2xl text-base leading-relaxed text-muted-foreground md:text-lg"
            >
              {description}
            </motion.p>
          ) : null}
        </div>
        {actions ? <div className="flex flex-wrap gap-3">{actions}</div> : null}
      </div>
    </section>
  );
}
