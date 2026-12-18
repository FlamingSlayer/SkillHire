import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import BrandMark from "@/components/BrandMark";
import SiteSearch from "@/components/common/SiteSearch";
import { ArrowLeft, Printer } from "lucide-react";

export default function PrivacyPolicyPage() {
  return (
    <div className="min-h-screen bg-background">
      <nav className="no-print sticky top-0 z-50 bg-card border-b border-border">
        <div className="max-w-7xl mx-auto flex items-center justify-between h-16 px-4 md:px-6">
          <Link to="/" className="flex items-center gap-2.5 text-foreground">
            <BrandMark size={22} />
            <span className="font-display text-xl font-bold tracking-tight">SkillHire</span>
          </Link>
          <div className="flex items-center gap-2">
            <SiteSearch />
            <Button variant="outline" size="sm" onClick={() => window.print()} className="gap-1.5">
              <Printer size={14} /> Print
            </Button>
            <Link to="/">
              <Button variant="ghost" size="sm">
                <ArrowLeft size={16} className="mr-1.5" /> Back to Home
              </Button>
            </Link>
          </div>
        </div>
      </nav>

      <main id="main-content" tabIndex={-1} className="max-w-3xl mx-auto px-4 py-12 focus:outline-none">
        <div className="rounded-md border border-border bg-card p-6 md:p-8">
          <h1 className="font-display text-3xl font-bold text-foreground mb-2">Privacy Policy</h1>
          <p className="font-mono text-xs text-muted-foreground mb-8">Last updated: December 15, 2026</p>

        <div className="space-y-8 text-sm leading-relaxed text-muted-foreground">

          <section>
            <h2 className="text-lg font-semibold text-foreground mb-3">1. Information We Collect</h2>
            <p>
              When you register on SkillHire, we collect information you provide directly, including your name,
              email address, role (worker or employer), and profile details such as skills and work history.
              We also collect usage data such as pages visited, actions taken, and assessment results to improve
              the platform and your experience.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-foreground mb-3">2. How We Use Your Information</h2>
            <ul className="list-disc pl-5 space-y-2">
              <li>To authenticate your account and maintain session security.</li>
              <li>To match workers to relevant job opportunities based on verified skills.</li>
              <li>To calculate and display reputation scores using structured, decay-weighted feedback.</li>
              <li>To send transactional notifications related to jobs, applications, and escrow status.</li>
              <li>To detect and prevent fraud, cheating in assessments, or abuse of the platform.</li>
            </ul>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-foreground mb-3">3. Data Sharing</h2>
            <p>
              We do not sell your personal information to third parties. Your profile data is visible to employers
              only in the context of job applications you initiate. Assessment scores and feedback summaries
              may be displayed publicly on your profile. We may disclose data if required by law.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-foreground mb-3">4. Data Retention</h2>
            <p>
              We retain your account data for as long as your account remains active. If you request account
              deletion, we will remove your personal data within 30 days, except where retention is required
              for legal or financial compliance.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-foreground mb-3">5. Cookies and Tracking</h2>
            <p>
              SkillHire uses cookies solely for authentication and session management. We do not use advertising
              cookies or cross-site tracking. You may clear cookies at any time through your browser settings;
              this will require you to log in again.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-foreground mb-3">6. Security</h2>
            <p>
              All data is transmitted over HTTPS. Passwords are stored as bcrypt hashes and are never readable
              by platform staff. Access tokens expire and are rotated using a refresh token mechanism.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-foreground mb-3">7. Your Rights</h2>
            <p>
              You may request access to, correction of, or deletion of your personal data at any time by
              contacting us at the email address listed in your account settings. We will respond within 14
              business days.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-foreground mb-3">8. Contact</h2>
            <p>
              For privacy-related inquiries, contact the SkillHire team through the contact details provided
              in your account settings or via the support channel in the dashboard.
            </p>
          </section>
        </div>

        <div className="mt-12 pt-8 border-t border-border flex gap-4 text-sm">
          <Link to="/terms" className="text-primary font-semibold hover:underline">Terms &amp; Conditions</Link>
          <Link to="/" className="text-muted-foreground hover:text-foreground">Home</Link>
        </div>
        </div>
      </main>
    </div>
  );
}
