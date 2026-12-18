import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import BrandMark from "@/components/BrandMark";
import SiteSearch from "@/components/common/SiteSearch";
import { ArrowLeft, Printer } from "lucide-react";

export default function TermsPage() {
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
          <h1 className="font-display text-3xl font-bold text-foreground mb-2">Terms &amp; Conditions</h1>
          <p className="font-mono text-xs text-muted-foreground mb-8">Last updated: December 15, 2026</p>

        <div className="space-y-8 text-sm leading-relaxed text-muted-foreground">

          <section>
            <h2 className="text-lg font-semibold text-foreground mb-3">1. Acceptance of Terms</h2>
            <p>
              By creating an account or accessing any part of the SkillHire platform, you agree to be bound
              by these Terms and Conditions. If you do not agree, you must not use the platform.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-foreground mb-3">2. Eligibility</h2>
            <p>
              You must be at least 18 years old and capable of entering a legally binding contract to use
              SkillHire. By registering, you confirm that the information you provide is accurate and that
              you have the right to perform the work or post the jobs you list on the platform.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-foreground mb-3">3. User Conduct</h2>
            <ul className="list-disc pl-5 space-y-2">
              <li>You must not submit false or misleading information in your profile, assessments, or applications.</li>
              <li>You must not use automated tools, AI assistance, or third-party help during proctored assessments or challenges.</li>
              <li>You must not attempt to game ranking, reputation, or matching systems.</li>
              <li>You must not harass, threaten, or discriminate against other users.</li>
              <li>Violations may result in immediate account suspension or permanent ban.</li>
            </ul>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-foreground mb-3">4. Payments and Escrow</h2>
            <p>
              SkillHire uses a Smart Escrow system to protect both workers and employers. Funds are held in
              escrow upon job acceptance and released upon verified completion. Disputes are handled through
              the platform dispute resolution process. SkillHire is not a party to the employment contract
              between workers and employers.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-foreground mb-3">5. Feedback and Reputation</h2>
            <p>
              Users agree that feedback left by counterparties after job completion is a factual record of
              the engagement. Feedback may only be submitted once per completed job. False, retaliatory, or
              coerced feedback violates these terms and may be removed by administrators.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-foreground mb-3">6. Intellectual Property</h2>
            <p>
              Work product delivered by workers through the platform belongs to the employer upon full payment,
              unless a separate agreement specifies otherwise. SkillHire retains no ownership over work
              product. Platform code, branding, and design are the property of SkillHire.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-foreground mb-3">7. Limitation of Liability</h2>
            <p>
              SkillHire is a platform, not an employer or staffing agency. We are not liable for the quality
              of work delivered, missed deadlines, payment disputes not resolved through escrow, or any
              damages arising from user interactions. Use the platform at your own risk.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-foreground mb-3">8. Termination</h2>
            <p>
              We reserve the right to suspend or terminate any account that violates these terms, without
              prior notice, at our sole discretion. You may also request account deletion at any time.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-foreground mb-3">9. Changes to These Terms</h2>
            <p>
              We may update these terms periodically. Continued use of the platform after changes are posted
              constitutes acceptance of the revised terms. We will notify registered users of material changes
              via email or an in-platform notification.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-foreground mb-3">10. Governing Law</h2>
            <p>
              These terms are governed by the laws of India. Any disputes arising from these terms shall be
              subject to the exclusive jurisdiction of the courts of India.
            </p>
          </section>
        </div>

        <div className="mt-12 pt-8 border-t border-border flex gap-4 text-sm">
          <Link to="/privacy-policy" className="text-primary font-semibold hover:underline">Privacy Policy</Link>
          <Link to="/" className="text-muted-foreground hover:text-foreground">Home</Link>
        </div>
        </div>
      </main>
    </div>
  );
}
