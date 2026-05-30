import { motion, useReducedMotion, useScroll, useTransform } from 'framer-motion';
import { ReactNode, useRef } from 'react';
import BlurText from './BlurText';

type MotionHeroProps = {
  eyebrow: string;
  title: string;
  subtitle: string;
  actions?: ReactNode;
  metrics?: Array<{ label: string; value: string }>;
};

export default function MotionHero({ eyebrow, title, subtitle, actions, metrics = [] }: MotionHeroProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const reduceMotion = useReducedMotion();
  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ['start start', 'end start'],
  });

  const backdropScale = useTransform(scrollYProgress, [0, 1], [1, 1.12]);
  const backdropOpacity = useTransform(scrollYProgress, [0, 0.8], [1, 0.35]);
  const contentY = useTransform(scrollYProgress, [0, 1], [0, 120]);

  return (
    <section ref={sectionRef} className="relative isolate min-h-[92vh] overflow-hidden border-b border-white/10">
      <motion.div
        style={reduceMotion ? undefined : { scale: backdropScale, opacity: backdropOpacity }}
        className="absolute inset-0 bg-[radial-gradient(circle_at_20%_20%,rgba(31,111,120,0.35),transparent_40%),radial-gradient(circle_at_80%_0%,rgba(212,161,95,0.22),transparent_35%),linear-gradient(180deg,rgba(8,11,14,0.2),rgba(8,11,14,0.95))]"
      />
      <div className="absolute inset-0 opacity-30 [background-image:linear-gradient(rgba(255,255,255,0.05)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.05)_1px,transparent_1px)] [background-size:48px_48px]" />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-ink to-transparent" />

      <motion.div
        style={reduceMotion ? undefined : { y: contentY }}
        className="relative z-10 mx-auto flex min-h-[92vh] max-w-6xl flex-col justify-center px-6 py-24 lg:px-10"
      >
        <motion.span
          initial={reduceMotion ? false : { opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
          className="mb-6 inline-flex w-fit items-center gap-2 rounded-full border border-brass/30 bg-brass/10 px-4 py-2 text-xs font-medium uppercase tracking-[0.24em] text-brass"
        >
          {eyebrow}
        </motion.span>

        <BlurText
          text={title}
          animateBy="words"
          className="font-display max-w-4xl text-5xl leading-[1.02] text-parchment md:text-7xl"
        />

        <motion.p
          initial={reduceMotion ? false : { opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.25, duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
          className="mt-6 max-w-2xl text-lg leading-relaxed text-mist md:text-xl"
        >
          {subtitle}
        </motion.p>

        {actions ? <div className="mt-10 flex flex-wrap items-center gap-4">{actions}</div> : null}

        {metrics.length > 0 ? (
          <div className="mt-14 grid gap-4 sm:grid-cols-3">
            {metrics.map((metric) => (
              <div key={metric.label} className="rounded-2xl border border-white/10 bg-ink/50 px-5 py-4 backdrop-blur">
                <p className="text-xs uppercase tracking-[0.18em] text-mist">{metric.label}</p>
                <p className="mt-2 font-display text-3xl text-parchment">{metric.value}</p>
              </div>
            ))}
          </div>
        ) : null}
      </motion.div>

      <motion.div
        initial={reduceMotion ? false : { opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 1.2, duration: 0.8 }}
        className="absolute bottom-8 left-1/2 z-10 flex -translate-x-1/2 flex-col items-center gap-3 text-xs uppercase tracking-[0.3em] text-mist"
      >
        <span>Scroll</span>
        <motion.span
          aria-hidden
          className="block h-10 w-px bg-gradient-to-b from-brass/70 to-transparent"
          animate={reduceMotion ? undefined : { scaleY: [0.35, 1, 0.35], opacity: [0.35, 1, 0.35] }}
          transition={reduceMotion ? undefined : { duration: 1.8, repeat: Infinity, ease: 'easeInOut' }}
        />
      </motion.div>
    </section>
  );
}
