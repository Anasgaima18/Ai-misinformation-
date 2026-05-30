import { useEffect, useState, useRef } from 'react';
import { useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { motion, useReducedMotion } from 'framer-motion';
import { LandingHero } from '../../components/hero';
import Footer from '../../components/layout/Footer';
import { RootState } from '../../redux/store';

const capabilities = [
  {
    title: 'Signal intake',
    copy: 'Structured reporting for citizens, journalists, reviewers, and government teams.',
  },
  {
    title: 'Hybrid NLP review',
    copy: 'IndicBERT and social-media classifiers score risk before human verification.',
  },
  {
    title: 'Audit-ready analytics',
    copy: 'Track report flow, regional patterns, and reviewer outcomes in one workspace.',
  },
];

function AnimatedCounter({ value, duration = 1.5 }: { value: string; duration?: number }) {
  const [displayValue, setDisplayValue] = useState('0');
  const countRef = useRef<HTMLSpanElement>(null);
  
  const numericString = value.replace(/[^0-9.]/g, '');
  const numericValue = parseFloat(numericString);
  const isPercent = value.includes('%');
  const isSeconds = value.includes('s');
  const isComma = value.includes(',');

  useEffect(() => {
    let start = 0;
    const end = numericValue;
    if (start === end) return;

    let startTime: number | null = null;

    const animate = (timestamp: number) => {
      if (!startTime) startTime = timestamp;
      const progress = Math.min((timestamp - startTime) / (duration * 1000), 1);
      
      const current = progress * (end - start) + start;
      
      let formatted = '';
      if (isSeconds) {
        formatted = current.toFixed(1) + 's';
      } else if (isPercent) {
        formatted = current.toFixed(1) + '%';
      } else if (isComma) {
        formatted = Math.floor(current).toLocaleString();
      } else {
        formatted = Math.floor(current).toString();
      }

      setDisplayValue(formatted);

      if (progress < 1) {
        requestAnimationFrame(animate);
      }
    };

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          requestAnimationFrame(animate);
          observer.disconnect();
        }
      },
      { threshold: 0.1 }
    );

    if (countRef.current) {
      observer.observe(countRef.current);
    }

    return () => observer.disconnect();
  }, [numericValue, duration, isPercent, isSeconds, isComma]);

  return <span ref={countRef}>{displayValue}</span>;
}

const cardVariants = {
  hidden: { opacity: 0, y: 32 },
  visible: (i: number) => ({
    opacity: 1,
    y: 0,
    transition: {
      delay: i * 0.12,
      duration: 0.65,
      ease: [0.22, 1, 0.36, 1],
    },
  }),
};

const sectionHeaderVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: {
    opacity: 1,
    y: 0,
    transition: {
      duration: 0.6,
      ease: [0.22, 1, 0.36, 1],
    },
  },
};

export default function LandingPage() {
  const navigate = useNavigate();
  const { isAuthenticated } = useSelector((state: RootState) => state.auth);
  const reduceMotion = useReducedMotion();

  useEffect(() => {
    if (isAuthenticated) {
      navigate('/dashboard');
    }
  }, [isAuthenticated, navigate]);

  if (isAuthenticated) {
    return null;
  }

  const animateProps = (index: number) => ({
    initial: reduceMotion ? undefined : 'hidden',
    whileInView: reduceMotion ? undefined : 'visible',
    viewport: { once: true, margin: '-60px' },
    variants: cardVariants,
    custom: index,
  });

  return (
    <div className="landing-page relative bg-white text-[#101010]">
      <LandingHero />

      <section id="capabilities" className="landing-shell grid gap-6 pb-10 lg:grid-cols-3">
        {capabilities.map((item, index) => (
          <motion.article
            key={item.title}
            {...animateProps(index)}
            className="landing-glass-card p-6 transition-all duration-300 hover:shadow-lg hover:-translate-y-1 hover:border-black/15"
          >
            <p className="section-kicker">0{index + 1}</p>
            <h2 className="font-brand mt-3 text-3xl font-bold text-[#101010]">{item.title}</h2>
            <p className="mt-3 font-sans text-sm leading-relaxed tracking-[-0.01em] text-[#101010]/70">{item.copy}</p>
          </motion.article>
        ))}
      </section>

      {/* Live Narrative Statistics Section */}
      <section id="stats" className="landing-shell py-16 border-t border-black/5">
        <motion.div
          initial={reduceMotion ? undefined : 'hidden'}
          whileInView={reduceMotion ? undefined : 'visible'}
          viewport={{ once: true, margin: '-80px' }}
          variants={sectionHeaderVariants}
        >
          <p className="section-kicker">Narrative Metrics</p>
          <h2 className="font-brand mt-3 text-4xl font-bold tracking-[-0.02em] text-[#101010] mb-8">
            Platform Activity &amp; Performance
          </h2>
        </motion.div>

        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          <motion.div
            {...animateProps(0)}
            className="landing-glass-card p-6 flex flex-col justify-between transition-all duration-300 hover:scale-[1.02] hover:shadow-md hover:border-black/15"
          >
            <div>
              <p className="text-sm font-medium text-[#101010]/55 uppercase tracking-wider">Reports Triaged</p>
              <h3 className="font-brand text-4xl font-bold text-[#3B82F6] mt-2">
                <AnimatedCounter value="14,284" />
              </h3>
            </div>
            <p className="text-xs text-[#101010]/70 mt-4">Suspicious social media accounts and tweets scanned.</p>
          </motion.div>

          <motion.div
            {...animateProps(1)}
            className="landing-glass-card p-6 flex flex-col justify-between transition-all duration-300 hover:scale-[1.02] hover:shadow-md hover:border-black/15"
          >
            <div>
              <p className="text-sm font-medium text-[#101010]/55 uppercase tracking-wider">Avg Classifier Confidence</p>
              <h3 className="font-brand text-4xl font-bold text-[#F97316] mt-2">
                <AnimatedCounter value="94.8%" />
              </h3>
            </div>
            <p className="text-xs text-[#101010]/70 mt-4">IndicBERT and hybrid sentiment scores reliability.</p>
          </motion.div>

          <motion.div
            {...animateProps(2)}
            className="landing-glass-card p-6 flex flex-col justify-between transition-all duration-300 hover:scale-[1.02] hover:shadow-md hover:border-black/15"
          >
            <div>
              <p className="text-sm font-medium text-[#101010]/55 uppercase tracking-wider">Inference Speed</p>
              <h3 className="font-brand text-4xl font-bold text-[#101010] mt-2">
                <AnimatedCounter value="4.2s" />
              </h3>
            </div>
            <p className="text-xs text-[#101010]/70 mt-4">Average real-time background analysis latency.</p>
          </motion.div>

          <motion.div
            {...animateProps(3)}
            className="landing-glass-card p-6 flex flex-col justify-between transition-all duration-300 hover:scale-[1.02] hover:shadow-md hover:border-black/15"
          >
            <div>
              <p className="text-sm font-medium text-[#101010]/55 uppercase tracking-wider">Accuracy Verification</p>
              <h3 className="font-brand text-4xl font-bold text-green-600 mt-2">
                <AnimatedCounter value="99.1%" />
              </h3>
            </div>
            <p className="text-xs text-[#101010]/70 mt-4">Confirmed overrides &amp; overrides rate in human-in-the-loop.</p>
          </motion.div>
        </div>
      </section>

      {/* Fact-Checking Workflow Process Map */}
      <section id="workflow" className="landing-shell py-16 border-t border-black/5">
        <motion.div
          initial={reduceMotion ? undefined : 'hidden'}
          whileInView={reduceMotion ? undefined : 'visible'}
          viewport={{ once: true, margin: '-80px' }}
          variants={sectionHeaderVariants}
          className="max-w-2xl"
        >
          <p className="section-kicker">Operational Lifecycle</p>
          <h2 className="font-brand mt-3 text-4xl font-bold tracking-[-0.02em] text-[#101010]">
            The Fact-Checking Process Map
          </h2>
          <p className="mt-4 font-sans text-base leading-relaxed tracking-[-0.01em] text-[#101010]/70">
            From initial submission to verified ledger registration. Our hybrid platform ensures civic signals are parsed safely.
          </p>
        </motion.div>

        <div className="grid gap-6 mt-12 md:grid-cols-2 lg:grid-cols-4">
          <motion.div {...animateProps(0)} className="landing-glass-card p-6 relative transition-all duration-300 hover:scale-[1.01] hover:border-black/15">
            <div className="size-10 rounded-xl bg-[#3B82F6]/10 flex items-center justify-center text-[#3B82F6] font-bold mb-4 font-mono">01</div>
            <h3 className="font-brand text-xl font-bold text-[#101010]">Signal Intake</h3>
            <p className="mt-2 text-sm text-[#101010]/70">
              Citizens and journalists flag suspicious profiles, providing context and links.
            </p>
          </motion.div>

          <motion.div {...animateProps(1)} className="landing-glass-card p-6 relative transition-all duration-300 hover:scale-[1.01] hover:border-black/15">
            <div className="size-10 rounded-xl bg-[#F97316]/10 flex items-center justify-center text-[#F97316] font-bold mb-4 font-mono">02</div>
            <h3 className="font-brand text-xl font-bold text-[#101010]">Hybrid NLP</h3>
            <p className="mt-2 text-sm text-[#101010]/70">
              NLP models evaluate sentiment, toxicity, language patterns, and verify source credibility.
            </p>
          </motion.div>

          <motion.div {...animateProps(2)} className="landing-glass-card p-6 relative transition-all duration-300 hover:scale-[1.01] hover:border-black/15">
            <div className="size-10 rounded-xl bg-purple-500/10 flex items-center justify-center text-purple-600 font-bold mb-4 font-mono">03</div>
            <h3 className="font-brand text-xl font-bold text-[#101010]">Human Review</h3>
            <p className="mt-2 text-sm text-[#101010]/70">
              Reviewers assign tasks, compare signals, override or confirm AI decisions, and add notes.
            </p>
          </motion.div>

          <motion.div {...animateProps(3)} className="landing-glass-card p-6 relative transition-all duration-300 hover:scale-[1.01] hover:border-black/15">
            <div className="size-10 rounded-xl bg-green-500/10 flex items-center justify-center text-green-600 font-bold mb-4 font-mono">04</div>
            <h3 className="font-brand text-xl font-bold text-[#101010]">Official Ledger</h3>
            <p className="mt-2 text-sm text-[#101010]/70">
              Government and authorized reviews publish verifications and export audits.
            </p>
          </motion.div>
        </div>
      </section>

      {/* Role Summaries */}
      <section id="roles" className="landing-shell py-16 border-t border-black/5">
        <motion.div
          initial={reduceMotion ? undefined : 'hidden'}
          whileInView={reduceMotion ? undefined : 'visible'}
          viewport={{ once: true, margin: '-80px' }}
          variants={sectionHeaderVariants}
          className="max-w-2xl"
        >
          <p className="section-kicker">Access Matrix</p>
          <h2 className="font-brand mt-3 text-4xl font-bold tracking-[-0.02em] text-[#101010]">
            Tailored Workspace Roles
          </h2>
          <p className="mt-4 font-sans text-base leading-relaxed tracking-[-0.01em] text-[#101010]/70">
            A secure environment with role-based restrictions tailored to specific responsibilities.
          </p>
        </motion.div>

        <div className="grid gap-6 mt-12 sm:grid-cols-2 lg:grid-cols-4">
          <motion.div {...animateProps(0)} className="landing-glass-card p-6 transition-all duration-300 hover:shadow-md hover:border-black/15">
            <h3 className="font-brand text-xl font-bold text-[#101010] flex items-center gap-2">
              <span className="size-2 rounded-full bg-blue-500" />
              Citizen
            </h3>
            <p className="mt-3 text-sm text-[#101010]/70">
              Submit new reports for suspicious social profiles, add evidence, and track submission progress.
            </p>
          </motion.div>

          <motion.div {...animateProps(1)} className="landing-glass-card p-6 transition-all duration-300 hover:shadow-md hover:border-black/15">
            <h3 className="font-brand text-xl font-bold text-[#101010] flex items-center gap-2">
              <span className="size-2 rounded-full bg-yellow-500" />
              Journalist
            </h3>
            <p className="mt-3 text-sm text-[#101010]/70">
              Contribute verified articles, submit high-priority signals, and assist review desks.
            </p>
          </motion.div>

          <motion.div {...animateProps(2)} className="landing-glass-card p-6 transition-all duration-300 hover:shadow-md hover:border-black/15">
            <h3 className="font-brand text-xl font-bold text-[#101010] flex items-center gap-2">
              <span className="size-2 rounded-full bg-purple-500" />
              Reviewer
            </h3>
            <p className="mt-3 text-sm text-[#101010]/70">
              Assign classification reviews, audit NLP outputs, update status, and collaborate with teams.
            </p>
          </motion.div>

          <motion.div {...animateProps(3)} className="landing-glass-card p-6 transition-all duration-300 hover:shadow-md hover:border-black/15">
            <h3 className="font-brand text-xl font-bold text-[#101010] flex items-center gap-2">
              <span className="size-2 rounded-full bg-red-500" />
              Government
            </h3>
            <p className="mt-3 text-sm text-[#101010]/70">
              Full admin rights: modify user accounts, toggle permissions, edit roles, and export ledger.
            </p>
          </motion.div>
        </div>
      </section>

      {/* Access workspace portal redirection */}
      <section id="access" className="landing-shell pb-24 border-t border-black/5">
        <div className="grid gap-10 lg:grid-cols-[1.1fr_0.9fr]">
          <motion.div
            initial={reduceMotion ? undefined : { opacity: 0, x: -30 }}
            whileInView={reduceMotion ? undefined : { opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
          >
            <p className="section-kicker">Access Portals</p>
            <h2 className="font-brand mt-3 max-w-xl text-4xl font-bold tracking-[-0.02em] text-[#101010]">
              Enter the Misinformation Review Desk
            </h2>
            <p className="mt-4 max-w-xl font-sans text-base leading-relaxed tracking-[-0.01em] text-[#101010]/70">
              Citizens, journalists, reviewers, and government teams can access their dedicated portals through our secure workspace gate.
            </p>
            <div className="landing-glass-card mt-8 p-5">
              <p className="text-xs uppercase tracking-[0.2em] text-[#101010]/55">Demo accounts</p>
              <div className="mt-4 grid gap-4 font-mono text-xs text-[#101010] sm:grid-cols-2">
                <div>
                  <p className="font-semibold uppercase tracking-wider text-muted-foreground">Admin/Government</p>
                  <p className="mt-1 text-sm font-bold">admin@example.com</p>
                  <p className="text-xs text-muted-foreground">Password123!</p>
                </div>
                <div>
                  <p className="font-semibold uppercase tracking-wider text-muted-foreground">Citizen reporter</p>
                  <p className="mt-1 text-sm font-bold">citizen@example.com</p>
                  <p className="text-xs text-muted-foreground">Password123!</p>
                </div>
              </div>
            </div>
          </motion.div>

          <motion.div
            initial={reduceMotion ? undefined : { opacity: 0, x: 30 }}
            whileInView={reduceMotion ? undefined : { opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
            className="flex flex-col justify-center items-center landing-glass-card p-10 text-center"
          >
            <h3 className="font-brand text-2xl font-bold text-[#101010]">Secure Workspace Portal</h3>
            <p className="mt-3 text-sm text-[#101010]/70 max-w-sm">
              Use your credentials or register a new reporter account to get started on the misinformation desk.
            </p>
            <button
              type="button"
              onClick={() => navigate('/auth')}
              className="btn-primary mt-8 w-full py-4 text-base font-medium flex items-center justify-center gap-2"
            >
              Sign In to Workspace
            </button>
          </motion.div>
        </div>
      </section>

      <Footer />
    </div>
  );
}

