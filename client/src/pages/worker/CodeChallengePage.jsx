import { useState, useEffect } from 'react';
import { practicalChallengeAPI } from '@/services/api';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Code2, Play, CheckCircle2, XCircle, Clock, ShieldCheck,
  ChevronRight, Terminal, Sparkles, AlertCircle, RotateCcw
} from 'lucide-react';
import toast from 'react-hot-toast';
import CopyButton from '@/components/common/CopyButton';

export default function CodeChallengePage() {
  const [challenges, setChallenges] = useState([]);
  const [selectedChallenge, setSelectedChallenge] = useState(null);
  const [code, setCode] = useState('');
  const [language, setLanguage] = useState('javascript');
  const [languages, setLanguages] = useState([
    { id: 'javascript', label: 'JavaScript (Node.js)', extension: 'js', available: true, runner: 'node:vm' },
  ]);
  const [isRunning, setIsRunning] = useState(false);
  const [results, setResults] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchChallenges();
    practicalChallengeAPI
      .getLanguages()
      .then((res) => {
        if (Array.isArray(res.data?.data?.languages) && res.data.data.languages.length > 0) {
          setLanguages(res.data.data.languages);
        }
      })
      .catch(() => {});
  }, []);

  const fetchChallenges = async () => {
    try {
      setLoading(true);
      const res = await practicalChallengeAPI.getAll();
      const list = res.data.data.challenges || [];
      setChallenges(list);
      if (list.length > 0) {
        loadChallengeDetails(list[0]._id);
      }
    } catch (err) {
      toast.error('Failed to load practical challenges');
    } finally {
      setLoading(false);
    }
  };

  const loadChallengeDetails = async (id) => {
    try {
      const res = await practicalChallengeAPI.getById(id);
      const chal = res.data.data.challenge;
      setSelectedChallenge(chal);
      setCode(chal.starterTemplates?.[language] || chal.starterCode || '');
      setResults(null);
    } catch (err) {
      toast.error('Could not load challenge details');
    }
  };

  const handleLanguageChange = (nextLang) => {
    const templates = selectedChallenge?.starterTemplates || {};
    const prevTemplates = new Set([selectedChallenge?.starterCode || '', ...Object.values(templates)]);
    setLanguage(nextLang);
    if (!code.trim() || prevTemplates.has(code)) {
      setCode(templates[nextLang] || selectedChallenge?.starterCode || '');
      setResults(null);
    }
  };

  const handleRunCode = async (sampleOnly = false) => {
    if (!selectedChallenge || !code.trim()) return;
    setIsRunning(true);
    setResults(null);

    try {
      const res = await practicalChallengeAPI.execute(selectedChallenge._id, code, language, sampleOnly);
      const data = res.data.data;
      setResults(data);

      if (sampleOnly) {
        if (data.allPassed) {
          toast.success('Sample tests passed! Click "Submit Solution" to verify against hidden tests.');
        } else {
          toast.error(`${data.passedCount}/${data.totalTests} sample tests passed.`);
        }
      } else if (data.allPassed) {
        toast.success('Congratulations! All tests passed. Practical skill verified.');
      } else {
        toast.error(`${data.passedCount}/${data.totalTests} tests passed. Review output below.`);
      }
    } catch (err) {
      const msg = err.response?.data?.message || 'Error executing test suite';
      toast.error(msg);
      setResults({
        allPassed: false,
        passedCount: 0,
        totalTests: selectedChallenge?.testCases?.length || 0,
        score: 0,
        error: msg,
        testResults: [],
      });
    } finally {
      setIsRunning(false);
    }
  };

  const handleEditorKeyDown = (e) => {
    if (e.key === 'Tab') {
      e.preventDefault();
      const target = e.target;
      const start = target.selectionStart;
      const end = target.selectionEnd;
      const updated = `${code.substring(0, start)}  ${code.substring(end)}`;
      setCode(updated);
      requestAnimationFrame(() => {
        target.selectionStart = target.selectionEnd = start + 2;
      });
    }
  };

  const lineNumbers = Array.from({ length: Math.max(14, code.split('\n').length) }, (_, idx) => idx + 1);

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="p-6 rounded-md border border-border bg-card">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <Badge variant="default">Level 3 Verification</Badge>
              <Badge variant="success">Code Sandbox</Badge>
            </div>
            <h1 className="font-display text-2xl font-bold tracking-tight text-foreground">
              Practical Skill Challenges
            </h1>
            <p className="text-sm text-muted-foreground mt-1 max-w-2xl">
              Solve engineering problems directly in the browser. Pass 100% of the test suite to upgrade your skill to <strong className="text-foreground">Level 3 Practical-Verified</strong>.
            </p>
          </div>
          <div className="flex items-center gap-2 self-start md:self-center">
            <span className="font-mono text-xs text-muted-foreground bg-secondary px-3 py-1.5 rounded-sm border border-border">
              {languages.some((l) => l.runner?.includes('judge0')) ? 'Judge0 + Node VM Sandbox' : 'Isolated Node VM Sandbox'}
            </span>
          </div>
        </div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center p-16">
          <div className="h-8 w-8 border-2 border-primary/30 border-t-primary rounded-full animate-spin" />
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Challenges List Sidebar */}
          <div className="lg:col-span-4 space-y-3">
            <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider px-1">
              Select Challenge ({challenges.length})
            </h3>
            <div className="space-y-2">
              {challenges.map((c) => {
                const isSelected = selectedChallenge?._id === c._id;
                return (
                  <button
                    key={c._id}
                    onClick={() => loadChallengeDetails(c._id)}
                    className={`w-full text-left p-3.5 rounded-xl border transition-all duration-200 flex items-center justify-between
                      ${isSelected
                        ? 'bg-primary/10 border-primary/40 shadow-sm'
                        : 'bg-card border-border hover:bg-secondary/40'}`}
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="font-medium text-sm text-foreground line-clamp-1">
                          {c.title}
                        </span>
                      </div>
                      <div className="flex items-center gap-2 text-xs">
                        <Badge variant="outline" className={`capitalize text-[10px] px-1.5 py-0
                          ${c.difficulty === 'easy' ? 'text-emerald-400 border-emerald-500/30' :
                            c.difficulty === 'medium' ? 'text-amber-400 border-amber-500/30' :
                              'text-rose-400 border-rose-500/30'}`}>
                          {c.difficulty}
                        </Badge>
                        <span className="text-muted-foreground">{c.skillId?.name || 'JavaScript'}</span>
                      </div>
                    </div>
                    <ChevronRight size={16} className={`transition-transform ${isSelected ? 'text-primary translate-x-1' : 'text-muted-foreground'}`} />
                  </button>
                );
              })}
            </div>
          </div>

          {/* Code Editor & Test Runner Workspace */}
          <div className="lg:col-span-8 space-y-4">
            {selectedChallenge ? (
              <>
                {/* Instructions Card */}
                <Card className="border-border bg-card">
                  <CardHeader className="pb-3 border-b border-border/50">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <CardTitle className="text-lg font-bold flex items-center gap-2">
                          {selectedChallenge.title}
                        </CardTitle>
                        <p className="text-xs text-muted-foreground mt-0.5">
                          Target Skill: <span className="font-semibold text-foreground">{selectedChallenge.skillId?.name}</span> • Function: <code className="text-primary font-mono text-xs">{selectedChallenge.functionName}()</code>
                        </p>
                      </div>
                      <Badge className="bg-primary/15 text-primary border-primary/20">
                        {selectedChallenge.difficulty.toUpperCase()}
                      </Badge>
                    </div>
                  </CardHeader>
                  <CardContent className="pt-3 text-sm leading-relaxed text-muted-foreground whitespace-pre-line font-sans space-y-4">
                    <p>{selectedChallenge.instructions}</p>
                    {selectedChallenge.testCases?.some((tc) => !tc.isHidden) && (
                      <div className="pt-3 border-t border-border space-y-2">
                        <span className="text-xs font-semibold uppercase tracking-wider text-foreground block">
                          Sample Test Cases (plus {selectedChallenge.testCases.filter((tc) => tc.isHidden).length} hidden validation case(s))
                        </span>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs font-mono">
                          {selectedChallenge.testCases
                            .filter((tc) => !tc.isHidden)
                            .map((tc, i) => (
                              <div key={i} className="p-2.5 rounded-md bg-secondary/40 border border-border space-y-1">
                                <div className="text-muted-foreground truncate">
                                  Input: <span className="text-foreground">{tc.input}</span>
                                </div>
                                <div className="text-muted-foreground truncate">
                                  Expected: <span className="text-primary">{tc.expectedOutput}</span>
                                </div>
                              </div>
                            ))}
                        </div>
                      </div>
                    )}
                  </CardContent>
                </Card>

                {/* Editor Card */}
                <Card className="border-border bg-card overflow-hidden">
                  <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 bg-secondary/40 border-b border-border text-xs">
                    <div className="flex items-center gap-3 font-mono text-muted-foreground">
                      <div className="flex items-center gap-2">
                        <Terminal size={14} className="text-primary" />
                        <span>
                          solution.{languages.find((l) => l.id === language)?.extension || 'js'}
                        </span>
                      </div>
                      <select
                        aria-label="Runtime language"
                        value={language}
                        onChange={(e) => handleLanguageChange(e.target.value)}
                        className="h-7 rounded border border-border bg-card px-2 text-xs font-sans text-foreground focus:outline-none focus:ring-1 focus:ring-primary"
                      >
                        {languages.map((lang) => (
                          <option key={lang.id} value={lang.id} disabled={!lang.available}>
                            {lang.label}{!lang.available ? ' (Configure Judge0)' : ''}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        onClick={() => {
                          setCode(selectedChallenge.starterTemplates?.[language] || selectedChallenge.starterCode || '');
                          setResults(null);
                        }}
                        className="h-8 gap-1 text-xs"
                        title="Reset editor to starter code"
                      >
                        <RotateCcw size={13} /> Reset
                      </Button>
                      <CopyButton text={code} label="Copy code" />
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => handleRunCode(true)}
                        disabled={isRunning}
                        className="h-8 gap-1.5"
                      >
                        <Play size={13} />
                        Run Sample Tests
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        onClick={() => handleRunCode(false)}
                        disabled={isRunning}
                        className="h-8 gap-1.5"
                      >
                        <ShieldCheck size={13} />
                        {isRunning ? 'Running Tests in VM...' : 'Submit Solution'}
                      </Button>
                    </div>
                  </div>

                  <div className="relative flex font-mono text-xs bg-[#0d1117] text-[#c9d1d9]">
                    <div
                      aria-hidden="true"
                      className="select-none py-4 px-3 text-right text-[#6e7681] bg-[#0b0f14] border-r border-[#21262d] font-mono text-sm leading-relaxed min-w-[3rem]"
                    >
                      {lineNumbers.map((ln) => (
                        <div key={ln}>{ln}</div>
                      ))}
                    </div>
                    <textarea
                      aria-label="Code editor"
                      value={code}
                      onChange={(e) => setCode(e.target.value)}
                      onKeyDown={handleEditorKeyDown}
                      rows={Math.max(14, code.split('\n').length)}
                      spellCheck={false}
                      className="flex-1 p-4 font-mono text-sm leading-relaxed bg-[#0d1117] text-[#c9d1d9] focus:outline-none resize-y border-0 selection:bg-blue-600/30"
                      placeholder="// Write your code here..."
                    />
                  </div>
                </Card>

                {/* Test Results Output Panel */}
                {results && (
                  <Card className={`border ${results.allPassed ? 'border-emerald-500/40 bg-emerald-950/10' : 'border-rose-500/30 bg-rose-950/10'}`}>
                    <CardHeader className="pb-2">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          {results.allPassed ? (
                            <CheckCircle2 size={18} className="text-emerald-400" />
                          ) : (
                            <XCircle size={18} className="text-rose-400" />
                          )}
                          <CardTitle className="text-sm font-semibold">
                            {results.allPassed
                              ? `All Tests Passed (${results.passedCount}/${results.totalTests})`
                              : `Tests Incomplete (${results.passedCount}/${results.totalTests} Passed)`}
                          </CardTitle>
                        </div>
                        <Badge variant="outline" className={results.allPassed ? 'text-emerald-400 border-emerald-500/30' : 'text-rose-400 border-rose-500/30'}>
                          Score: {results.score}%
                        </Badge>
                      </div>
                    </CardHeader>
                    <CardContent className="space-y-2 pt-1 text-xs">
                      {results.error && (
                        <div className="p-3 rounded-lg bg-rose-500/15 border border-rose-500/30 text-rose-300 font-mono">
                          {results.error}
                        </div>
                      )}

                      <div className="space-y-1.5">
                        {results.testResults?.map((tr) => (
                          <div
                            key={tr.testIndex}
                            className={`p-2.5 rounded-lg border flex items-start justify-between gap-3 font-mono text-xs
                              ${tr.passed
                                ? 'bg-emerald-500/5 border-emerald-500/20 text-emerald-300'
                                : 'bg-rose-500/5 border-rose-500/20 text-rose-300'}`}
                          >
                            <div className="space-y-1">
                              <div className="flex items-center gap-2">
                                <span className="font-semibold">Case #{tr.testIndex}:</span>
                                <span>{tr.description || (tr.isHidden ? 'Hidden validation test' : '')}</span>
                              </div>
                              {tr.error && (
                                <p className="text-rose-400 text-[11px]">Runtime error: {tr.error}</p>
                              )}
                              {tr.stdout && (
                                <div className="p-1.5 rounded bg-black/40 border border-border/50 text-[11px] text-amber-200 whitespace-pre-wrap">
                                  console.log: {tr.stdout}
                                </div>
                              )}
                              {!tr.isHidden && (
                                <div className="text-[11px] text-muted-foreground">
                                  <span>Expected: <code>{JSON.stringify(tr.expectedOutput)}</code></span>
                                  {tr.actualOutput !== undefined && (
                                    <span className="ml-3">Got: <code>{JSON.stringify(tr.actualOutput)}</code></span>
                                  )}
                                </div>
                              )}
                            </div>
                            <span className="text-[10px] text-muted-foreground whitespace-nowrap">
                              {tr.executionTimeMs}ms
                            </span>
                          </div>
                        ))}
                      </div>
                    </CardContent>
                  </Card>
                )}
              </>
            ) : (
              <div className="text-center p-12 border rounded-xl bg-card text-muted-foreground">
                Select a challenge to start code execution
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
