import { Link } from 'react-router-dom';

export default function Footer() {
  const currentYear = new Date().getFullYear();

  return (
    <footer className="w-full border-t border-black/5 bg-white/40 pt-16 pb-8 backdrop-blur-md">
      <div className="mx-auto max-w-[1600px] px-5 sm:px-8 lg:px-10">
        <div className="grid gap-10 sm:grid-cols-2 md:grid-cols-4 lg:gap-12">
          {/* Logo & Info */}
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <span className="liquid-glass-nav-button flex size-10 items-center justify-center rounded-2xl font-mono text-xs font-medium text-foreground">
                MR
              </span>
              <span className="font-brand text-lg font-bold tracking-tight text-foreground">
                Misinformation Reviewer
              </span>
            </div>
            <p className="text-sm leading-relaxed text-muted-foreground">
              A secure, independent civic intelligence workspace for triaging social media claims, analyzing risk profiles, and auditing fact-check ledgers across regional bounds.
            </p>
          </div>

          {/* Column 2: Ledgers */}
          <div>
            <h3 className="font-display text-xs font-semibold uppercase tracking-[0.2em] text-foreground mb-4">
              Regional Ledgers
            </h3>
            <ul className="space-y-2.5 text-sm">
              <li>
                <Link to="/reports?state=Telangana" className="text-muted-foreground hover:text-foreground transition-colors">
                  Telangana Narration Feed
                </Link>
              </li>
              <li>
                <Link to="/reports?state=Andhra+Pradesh" className="text-muted-foreground hover:text-foreground transition-colors">
                  Andhra Pradesh Feed
                </Link>
              </li>
              <li>
                <Link to="/reports" className="text-muted-foreground hover:text-foreground transition-colors">
                  Global Intake Ledger
                </Link>
              </li>
              <li>
                <Link to="/classifications" className="text-muted-foreground hover:text-foreground transition-colors">
                  Review Desk Queue
                </Link>
              </li>
            </ul>
          </div>

          {/* Column 3: Resources */}
          <div>
            <h3 className="font-display text-xs font-semibold uppercase tracking-[0.2em] text-foreground mb-4">
              Resources & Docs
            </h3>
            <ul className="space-y-2.5 text-sm">
              <li>
                <a href="#capabilities" className="text-muted-foreground hover:text-foreground transition-colors">
                  Platform Capabilities
                </a>
              </li>
              <li>
                <a href="https://github.com/nextlevelbuilder/ui-ux-pro-max-skill.git" target="_blank" rel="noreferrer" className="text-muted-foreground hover:text-foreground transition-colors">
                  UI-UX Design Skill
                </a>
              </li>
              <li>
                <Link to="/analytics" className="text-muted-foreground hover:text-foreground transition-colors">
                  Analytics & Reports
                </Link>
              </li>
              <li>
                <a href="/docs/api.md" className="text-muted-foreground hover:text-foreground transition-colors">
                  API Documentation
                </a>
              </li>
            </ul>
          </div>

          {/* Column 4: Workspace Portal */}
          <div>
            <h3 className="font-display text-xs font-semibold uppercase tracking-[0.2em] text-foreground mb-4">
              Workspace Portals
            </h3>
            <ul className="space-y-2.5 text-sm">
              <li>
                <Link to="/auth" className="text-muted-foreground hover:text-foreground transition-colors">
                  Citizen Reporting Hub
                </Link>
              </li>
              <li>
                <Link to="/auth" className="text-muted-foreground hover:text-foreground transition-colors">
                  Fact-Checker desk
                </Link>
              </li>
              <li>
                <Link to="/users" className="text-muted-foreground hover:text-foreground transition-colors">
                  Security Admin Center
                </Link>
              </li>
              <li>
                <Link to="/dashboard" className="text-muted-foreground hover:text-foreground transition-colors">
                  Workspace Dashboard
                </Link>
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom */}
        <div className="mt-16 pt-8 border-t border-black/5 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between text-xs text-muted-foreground">
          <p>© {currentYear} AI Misinformation Reviewer. All rights reserved.</p>
          <div className="flex items-center gap-2">
            <span className="inline-block size-2 rounded-full bg-green-500 animate-pulse" />
            <span className="font-mono uppercase tracking-[0.1em]">
              Powered by IndicBERT &amp; Hybrid NLP
            </span>
          </div>
        </div>
      </div>
    </footer>
  );
}
