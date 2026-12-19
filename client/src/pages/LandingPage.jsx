import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useTheme } from '@/context/ThemeContext';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import BrandMark from '@/components/BrandMark';
import SiteSearch from '@/components/common/SiteSearch';
import { ArrowRight, Sun, Moon, Menu, X, ChevronDown } from 'lucide-react';
import { authAPI } from '@/services/api';

const FAQS = [
  {
    q: 'How does hiring work without resumes?',
    a: 'Specialists add technical skills and verify them through timed MCQ quizzes (Level 2), sandboxed coding tests (Level 3), and completed platform contracts (Level 4). Clients compare verified output rather than self-written resumes.',
  },
  {
    q: 'How does Dual-Blind feedback prevent unfair ratings?',
    a: 'Neither the client nor the worker can view the other party’s rating until both submit their review. Exponential time decay also gives recent jobs stronger influence on match scores.',
  },
  {
    q: 'When are escrow funds locked and released?',
    a: 'Funds lock in escrow as soon as a worker is selected or claims a Flash micro-task. Payout releases to the worker wallet once deliverables are approved, with admin dispute mediation if needed.',
  },
  {
    q: 'What happens if someone switches tabs during a proctored test?',
    a: 'Tab switching triggers an automatic warning on the first violation and terminates the assessment on the second strike to keep Level 2 verification credible.',
  },
  {
    q: 'Can I sync my GitHub repositories as Proof of Work?',
    a: 'Yes. Workers can verify GitHub account ownership via a profile bio challenge and import public repositories directly into their Proof of Work record.',
  },
];

export default function LandingPage() {
  const { theme, toggleTheme } = useTheme();
  const [stats, setStats] = useState(null);
  const [featuredJobs, setFeaturedJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [openFaq, setOpenFaq] = useState(0);

  useEffect(() => {
    authAPI.getPlatformStats()
      .then((res) => {
        if (res.data?.data) {
          setStats(res.data.data.stats);
          setFeaturedJobs(res.data.data.featuredJobs || []);
        }
      })
      .catch(() => {
        // Leave stats hidden if server is unreachable
      })
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="min-h-screen bg-background text-foreground">
      {/* Sticky Top Bar */}
      <header className="no-print sticky top-0 z-50 bg-card border-b border-border">
        <div className="max-w-6xl mx-auto flex items-center justify-between h-16 px-4 sm:px-6">
          <Link to="/" className="flex items-center gap-2.5 text-foreground">
            <BrandMark size={24} />
            <span className="font-display text-xl font-bold tracking-tight">SkillHire</span>
          </Link>

          {/* Desktop Nav */}
          <nav aria-label="Primary" className="hidden md:flex items-center gap-6 text-sm font-medium text-muted-foreground">
            <Link to="/jobs" className="hover:text-primary transition-colors">Browse Jobs</Link>
            <Link to="/talent" className="hover:text-primary transition-colors">Browse Talent</Link>
            <a href="#workflow" className="hover:text-primary transition-colors">Workflow</a>
            <a href="#faq" className="hover:text-primary transition-colors">FAQ</a>
          </nav>

          {/* Desktop Actions */}
          <div className="hidden md:flex items-center gap-2 sm:gap-3">
            <SiteSearch />
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
              aria-pressed={theme === 'dark'}
              className="h-9 w-9 inline-flex items-center justify-center rounded-sm border border-border bg-background text-foreground hover:bg-secondary transition-colors"
            >
              {theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
            </button>
            <Link to="/login">
              <Button variant="ghost" size="sm">Sign in</Button>
            </Link>
            <Link to="/register">
              <Button size="sm">Open account</Button>
            </Link>
          </div>

          {/* Mobile Menu Controls */}
          <div className="flex md:hidden items-center gap-2">
            <SiteSearch />
            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={mobileMenuOpen}
              className="h-9 w-9 inline-flex items-center justify-center rounded-sm border border-border bg-background text-foreground hover:bg-secondary"
            >
              {mobileMenuOpen ? <X size={18} /> : <Menu size={18} />}
            </button>
          </div>
        </div>

        {/* Mobile Drawer Menu */}
        {mobileMenuOpen && (
          <div className="md:hidden border-t border-border bg-card px-4 py-4 space-y-3">
            <div className="flex flex-col space-y-2 text-sm font-medium">
              <a href="#open-tasks" onClick={() => setMobileMenuOpen(false)} className="py-1.5 hover:text-primary">Open Tasks</a>
              <a href="#workflow" onClick={() => setMobileMenuOpen(false)} className="py-1.5 hover:text-primary">Workflow</a>
              <a href="#faq" onClick={() => setMobileMenuOpen(false)} className="py-1.5 hover:text-primary">FAQ</a>
              <Link to="/privacy-policy" onClick={() => setMobileMenuOpen(false)} className="py-1.5 hover:text-primary">Privacy Policy</Link>
              <Link to="/terms" onClick={() => setMobileMenuOpen(false)} className="py-1.5 hover:text-primary">Terms and Conditions</Link>
            </div>

            <div className="pt-3 border-t border-border flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={toggleTheme}
                className="inline-flex items-center gap-2 px-3 py-1.5 rounded-sm border border-border bg-background text-xs font-medium text-foreground"
              >
                {theme === 'dark' ? <Sun size={14} /> : <Moon size={14} />}
                <span>{theme === 'dark' ? 'Light theme' : 'Dark theme'}</span>
              </button>
              <div className="flex items-center gap-2">
                <Link to="/login" onClick={() => setMobileMenuOpen(false)}>
                  <Button variant="outline" size="sm">Sign in</Button>
                </Link>
                <Link to="/register" onClick={() => setMobileMenuOpen(false)}>
                  <Button size="sm">Open account</Button>
                </Link>
              </div>
            </div>
          </div>
        )}
      </header>

      <main id="main-content" tabIndex={-1} className="focus:outline-none">
        {/* Editorial Asymmetric Hero */}
        <section className="border-b border-border bg-card">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 py-16 md:py-24 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
            <div className="lg:col-span-7 space-y-6">
              <h1 className="font-display text-4xl sm:text-5xl md:text-6xl font-extrabold leading-[1.06] tracking-tight text-foreground">
                Hire for shipped work, not bullet points on a PDF.
              </h1>

              <p className="text-base sm:text-lg text-muted-foreground max-w-xl leading-relaxed">
                SkillHire connects engineering teams and independent specialists on short-term technical contracts.
                Every profile is backed by timed quizzes, live code runs, and two-way client ratings held until both sides submit.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-2">
                <Link to="/register">
                  <Button size="lg">
                    Create an account <ArrowRight size={15} className="ml-2" />
                  </Button>
                </Link>
                <Link to="/login">
                  <Button size="lg" variant="outline">
                    Sign in to workspace
                  </Button>
                </Link>
              </div>
            </div>

            {/* Right Column: Live Platform Ledger */}
            <div className="lg:col-span-5">
              <div className="rounded-md border border-border bg-background">
                <div className="px-5 py-3.5 border-b border-border flex items-center justify-between bg-card rounded-t-md">
                  <span className="font-mono text-xs uppercase tracking-wider text-muted-foreground">
                    Platform Ledger
                  </span>
                  <span className="font-mono text-xs text-primary font-semibold">
                    {loading ? 'Loading' : 'Live'}
                  </span>
                </div>

                {loading ? (
                  <div className="p-5 space-y-3">
                    {[1, 2, 3, 4].map((n) => (
                      <div key={n} className="h-8 rounded-sm loading-skeleton" />
                    ))}
                  </div>
                ) : (
                  <div className="divide-y divide-border">
                    <div className="px-5 py-4 flex items-baseline justify-between">
                      <span className="text-sm text-muted-foreground">Verified specialists</span>
                      <span className="font-mono text-2xl font-semibold tabular-nums text-foreground">
                        {stats ? stats.totalWorkers : '--'}
                      </span>
                    </div>
                    <div className="px-5 py-4 flex items-baseline justify-between">
                      <span className="text-sm text-muted-foreground">Open short-term tasks</span>
                      <span className="font-mono text-2xl font-semibold tabular-nums text-foreground">
                        {stats ? stats.activeJobs : '--'}
                      </span>
                    </div>
                    <div className="px-5 py-4 flex items-baseline justify-between">
                      <span className="text-sm text-muted-foreground">Completed contracts</span>
                      <span className="font-mono text-2xl font-semibold tabular-nums text-foreground">
                        {stats ? stats.completedJobs : '--'}
                      </span>
                    </div>
                    <div className="px-5 py-4 flex items-baseline justify-between">
                      <span className="text-sm text-muted-foreground">Escrow volume settled</span>
                      <span className="font-mono text-2xl font-semibold tabular-nums text-primary">
                        {stats ? `₹${Number(stats.totalVolume || 0).toLocaleString()}` : '--'}
                      </span>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </section>

        {/* Open Task Board */}
        {featuredJobs.length > 0 && (
          <section id="open-tasks" className="border-b border-border bg-secondary/40 scroll-mt-16">
            <div className="max-w-6xl mx-auto px-4 sm:px-6 py-16">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
                <div>
                  <p className="font-mono text-xs uppercase tracking-wider text-primary mb-2">
                    Current Openings
                  </p>
                  <h2 className="font-display text-2xl sm:text-3xl font-bold">
                    Active short-term contracts
                  </h2>
                </div>
                <Link to="/register">
                  <Button variant="outline" size="sm">
                    Browse all tasks <ArrowRight size={14} className="ml-1.5" />
                  </Button>
                </Link>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                {featuredJobs.map((job, idx) => (
                  <div
                    key={job._id}
                    className="rounded-md border border-border bg-card p-5 flex flex-col justify-between gap-4 hover:border-primary/50 transition-colors"
                  >
                    <div className="space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-xs text-primary font-semibold">
                          0{idx + 1}
                        </span>
                        <Badge variant="secondary" className="capitalize">
                          {job.workType || 'Remote'}
                        </Badge>
                      </div>
                      <h3 className="font-display font-bold text-base leading-snug line-clamp-2">
                        {job.title}
                      </h3>
                      <div className="flex flex-wrap gap-1.5">
                        {job.requiredSkills?.slice(0, 3).map((rs, i) => (
                          <Badge key={i} variant="outline">
                            {rs.skillId?.name || 'Skill'}
                          </Badge>
                        ))}
                      </div>
                    </div>

                    <div className="pt-3 border-t border-border flex items-center justify-between font-mono text-xs">
                      <span className="text-muted-foreground">{job.duration || 'Short-term'}</span>
                      <span className="font-semibold text-foreground">
                        ₹{job.budget?.toLocaleString()}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </section>
        )}

        {/* How a Contract Runs (4-column ruled index) */}
        <section id="workflow" className="border-b border-border bg-card scroll-mt-16">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 py-16 md:py-20">
            <div className="mb-10">
              <p className="font-mono text-xs uppercase tracking-wider text-primary mb-2">
                Workflow
              </p>
              <h2 className="font-display text-2xl sm:text-3xl font-bold">
                Four stages from verification to payout
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-4 border-t border-border">
              {[
                {
                  num: '01',
                  title: 'Prove each skill',
                  desc: 'Pass timed technical quizzes or solve sandboxed coding tasks to earn verifiable level tags.',
                },
                {
                  num: '02',
                  title: 'Match on evidence',
                  desc: 'Tasks rank candidates by verified skill coverage, recent ratings, and completion history.',
                },
                {
                  num: '03',
                  title: 'Ship with escrow',
                  desc: 'Contract funds lock before work starts and release when deliverables pass inspection.',
                },
                {
                  num: '04',
                  title: 'Rate in dual-blind',
                  desc: 'Both parties submit structured scores separately; recent projects carry higher weight.',
                },
              ].map((step, i) => (
                <div
                  key={step.num}
                  className={`py-6 md:py-8 md:px-6 ${i === 0 ? 'md:pl-0' : 'border-t md:border-t-0 md:border-l border-border'}`}
                >
                  <div className="font-mono text-xs font-semibold text-primary mb-3">{step.num}</div>
                  <h3 className="font-display text-lg font-bold mb-2">{step.title}</h3>
                  <p className="text-sm text-muted-foreground leading-relaxed">{step.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Verification Rules */}
        <section className="border-b border-border bg-secondary/30">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 py-16 md:py-20 grid grid-cols-1 lg:grid-cols-12 gap-10">
            <div className="lg:col-span-5 space-y-4">
              <p className="font-mono text-xs uppercase tracking-wider text-primary">
                Verification Rules
              </p>
              <h2 className="font-display text-2xl sm:text-3xl font-bold leading-tight">
                Self-written resumes reward loud claims. Here, every claim has a receipt.
              </h2>
              <p className="text-sm text-muted-foreground leading-relaxed">
                Instead of filtering applicants by keyword density, SkillHire tracks actual test output,
                GitHub code checks, and time-decayed client reviews.
              </p>
            </div>

            <div className="lg:col-span-7 divide-y divide-border border border-border bg-card rounded-md">
              {[
                {
                  code: 'L1-L4',
                  title: 'Tiered skill verification',
                  desc: 'Move from self-declared skills up to proctored MCQ assessments, in-browser code execution, and verified finished contracts.',
                },
                {
                  code: 'DECAY',
                  title: 'Time-weighted reputation',
                  desc: 'Exponential decay gives recent work greater influence on your match score, so stale ratings do not hold back active contributors.',
                },
                {
                  code: 'ESCROW',
                  title: 'Protected milestone payouts',
                  desc: 'Client funds are reserved when a worker is hired, with built-in revision requests and admin dispute resolution.',
                },
              ].map((row) => (
                <div key={row.code} className="p-6 flex flex-col sm:flex-row sm:items-start gap-4">
                  <span className="font-mono text-xs font-semibold px-2.5 py-1 rounded-sm bg-primary/10 text-primary border border-primary/25 shrink-0 w-fit">
                    {row.code}
                  </span>
                  <div>
                    <h3 className="font-display font-bold text-base mb-1">{row.title}</h3>
                    <p className="text-sm text-muted-foreground leading-relaxed">{row.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Expandable FAQ Section */}
        <section id="faq" className="border-b border-border bg-background scroll-mt-16">
          <div className="max-w-4xl mx-auto px-4 sm:px-6 py-16 md:py-20">
            <div className="mb-8">
              <p className="font-mono text-xs uppercase tracking-wider text-primary mb-2">
                Questions & Answers
              </p>
              <h2 className="font-display text-2xl sm:text-3xl font-bold">
                Frequently asked questions
              </h2>
            </div>

            <div className="rounded-md border border-border bg-card divide-y divide-border">
              {FAQS.map((item, idx) => {
                const isOpen = openFaq === idx;
                return (
                  <div key={item.q}>
                    <button
                      type="button"
                      aria-expanded={isOpen}
                      aria-controls={`faq-panel-${idx}`}
                      onClick={() => setOpenFaq(isOpen ? -1 : idx)}
                      className="w-full px-6 py-4 flex items-center justify-between gap-4 text-left hover:bg-secondary/50 transition-colors duration-150"
                    >
                      <span className="font-display text-base font-bold text-foreground">{item.q}</span>
                      <ChevronDown
                        size={18}
                        className={`shrink-0 text-primary transition-transform duration-150 ${isOpen ? 'rotate-180' : ''}`}
                      />
                    </button>
                    {isOpen && (
                      <div id={`faq-panel-${idx}`} className="px-6 pb-5 text-sm text-muted-foreground leading-relaxed">
                        {item.a}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Closing CTA */}
        <section className="border-b border-border bg-card">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 py-16 flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="space-y-2 max-w-xl">
              <h2 className="font-display text-2xl sm:text-3xl font-bold">
                Start building your verified work record.
              </h2>
              <p className="text-sm text-muted-foreground">
                Register as a specialist or client, complete an assessment, and let finished deliverables speak.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <Link to="/register">
                <Button size="lg">
                  Create free account <ArrowRight size={15} className="ml-2" />
                </Button>
              </Link>
              <Link to="/login">
                <Button size="lg" variant="outline">
                  Sign in
                </Button>
              </Link>
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="py-8 px-4 sm:px-6 bg-background">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2 text-foreground">
            <BrandMark size={18} />
            <span className="font-display font-bold text-sm">SkillHire</span>
          </div>

          <div className="flex items-center gap-6 text-xs text-muted-foreground">
            <Link to="/privacy-policy" className="hover:text-primary transition-colors">
              Privacy Policy
            </Link>
            <Link to="/terms" className="hover:text-primary transition-colors">
              Terms and Conditions
            </Link>
          </div>

          <div className="font-mono text-xs text-muted-foreground flex items-center gap-3">
            <span>Last updated: December 15, 2026</span>
            <span>&copy; {new Date().getFullYear()} SkillHire</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
