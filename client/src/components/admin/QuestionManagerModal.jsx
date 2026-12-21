import { useEffect, useState } from 'react';
import { assessmentAPI } from '@/services/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Trash2, Plus, X } from 'lucide-react';
import toast from 'react-hot-toast';

const EMPTY_OPTIONS = () => [
  { text: '', isCorrect: true },
  { text: '', isCorrect: false },
  { text: '', isCorrect: false },
  { text: '', isCorrect: false },
];

export default function QuestionManagerModal({ assessment, onClose, onChanged }) {
  const [questions, setQuestions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [questionText, setQuestionText] = useState('');
  const [difficulty, setDifficulty] = useState('medium');
  const [options, setOptions] = useState(EMPTY_OPTIONS);

  const loadQuestions = async () => {
    setLoading(true);
    try {
      const res = await assessmentAPI.getQuestionsAdmin(assessment._id);
      setQuestions(res.data.data.questions || []);
    } catch {
      toast.error('Failed to load questions');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadQuestions();
  }, [assessment._id]);

  const handleAdd = async (e) => {
    e.preventDefault();
    if (!questionText.trim() || options.some((o) => !o.text.trim())) {
      toast.error('Fill in question text and all 4 options');
      return;
    }
    setSaving(true);
    try {
      await assessmentAPI.addQuestion(assessment._id, { questionText, difficulty, options });
      toast.success('Question added');
      setQuestionText('');
      setDifficulty('medium');
      setOptions(EMPTY_OPTIONS());
      await loadQuestions();
      onChanged?.();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to add question');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (questionId) => {
    try {
      await assessmentAPI.deleteQuestion(assessment._id, questionId);
      toast.success('Question deleted');
      setQuestions((prev) => prev.filter((q) => q._id !== questionId));
      onChanged?.();
    } catch {
      toast.error('Failed to delete question');
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
      <div className="bg-card border border-border rounded-xl w-full max-w-3xl max-h-[90vh] flex flex-col overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-border">
          <div>
            <h2 className="font-bold text-lg">{assessment.title}</h2>
            <p className="text-xs text-muted-foreground">{questions.length} questions in bank</p>
          </div>
          <Button variant="ghost" size="icon" onClick={onClose} aria-label="Close">
            <X size={18} />
          </Button>
        </div>

        <div className="p-5 overflow-y-auto space-y-6">
          <form onSubmit={handleAdd} className="space-y-3 rounded-lg border border-border p-4 bg-secondary/20">
            <div className="flex items-center justify-between gap-2">
              <Label className="font-semibold">Add Question</Label>
              <select
                className="h-8 rounded-md border border-input bg-background px-2 text-xs"
                value={difficulty}
                onChange={(e) => setDifficulty(e.target.value)}
              >
                <option value="easy">Easy</option>
                <option value="medium">Medium</option>
                <option value="hard">Hard</option>
              </select>
            </div>
            <Input
              placeholder="Enter question text..."
              value={questionText}
              onChange={(e) => setQuestionText(e.target.value)}
            />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {options.map((opt, idx) => (
                <div key={idx} className="flex items-center gap-2">
                  <input
                    type="radio"
                    name="correctOption"
                    checked={opt.isCorrect}
                    onChange={() => setOptions((prev) => prev.map((o, i) => ({ ...o, isCorrect: i === idx })))}
                    aria-label={`Mark option ${idx + 1} correct`}
                  />
                  <Input
                    placeholder={`Option ${idx + 1}`}
                    value={opt.text}
                    onChange={(e) =>
                      setOptions((prev) => prev.map((o, i) => (i === idx ? { ...o, text: e.target.value } : o)))
                    }
                  />
                </div>
              ))}
            </div>
            <Button type="submit" size="sm" disabled={saving}>
              <Plus size={14} className="mr-1.5" /> {saving ? 'Adding...' : 'Add to Bank'}
            </Button>
          </form>

          {loading ? (
            <p className="text-sm text-muted-foreground text-center py-6">Loading questions...</p>
          ) : (
            <div className="space-y-2">
              {questions.map((q, idx) => (
                <div key={q._id} className="flex items-start justify-between gap-3 rounded-lg border border-border p-3 text-xs">
                  <div className="space-y-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <Badge variant="outline" className="text-[10px] capitalize">{q.difficulty}</Badge>
                      <span className="font-medium text-foreground">{idx + 1}. {q.questionText}</span>
                    </div>
                    <p className="text-muted-foreground">
                      Answer: <span className="text-emerald-600 dark:text-emerald-400 font-medium">{q.options?.find((o) => o.isCorrect)?.text}</span>
                    </p>
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="h-7 w-7 text-rose-500 shrink-0"
                    onClick={() => handleDelete(q._id)}
                    aria-label="Delete question"
                  >
                    <Trash2 size={14} />
                  </Button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
