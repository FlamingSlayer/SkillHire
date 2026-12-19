import { Link } from 'react-router-dom';
import { Card, CardContent } from '@/components/ui/card';
import { CheckCircle2, Circle, ArrowRight } from 'lucide-react';

export default function OnboardingChecklist({ role = 'worker', steps = [] }) {
  if (!steps.length) return null;
  const doneCount = steps.filter((s) => s.done).length;
  if (doneCount === steps.length) return null;

  return (
    <Card className="border-primary/25 bg-card">
      <CardContent className="p-5 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-bold text-foreground">
              Get started as a {role === 'employer' ? 'Company' : 'Specialist'} ({doneCount}/{steps.length})
            </h2>
            <p className="text-xs text-muted-foreground">Complete these quick steps to unlock higher trust and visibility.</p>
          </div>
          <span className="text-xs font-mono font-semibold text-primary">
            {Math.round((doneCount / steps.length) * 100)}%
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
          {steps.map((step) => (
            <Link
              key={step.label}
              to={step.to}
              className={`p-3 rounded-md border flex items-center justify-between gap-2 text-xs transition-colors ${
                step.done
                  ? 'border-emerald-300/60 bg-emerald-500/5 text-muted-foreground'
                  : 'border-border bg-secondary/20 hover:border-primary/50 text-foreground'
              }`}
            >
              <span className="flex items-center gap-2 font-medium">
                {step.done ? (
                  <CheckCircle2 size={15} className="text-emerald-600 shrink-0" />
                ) : (
                  <Circle size={15} className="text-muted-foreground shrink-0" />
                )}
                <span className={step.done ? 'line-through' : ''}>{step.label}</span>
              </span>
              {!step.done && <ArrowRight size={13} className="text-primary shrink-0" />}
            </Link>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
