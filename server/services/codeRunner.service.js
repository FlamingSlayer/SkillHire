const vm = require('node:vm');

const FORBIDDEN_JS_PATTERNS = [
  /\bprocess\b/,
  /\brequire\s*\(/,
  /\bimport\b/,
  /\bchild_process\b/,
  /\bfs\s*\./,
  /\bglobalThis\b/,
  /\bglobal\b/,
  /\beval\s*\(/,
  /\bFunction\s*\(/,
  /\bconstructor\b/,
  /__proto__/,
  /\bgetPrototypeOf\b/,
  /\bsetPrototypeOf\b/,
  /\bdefineProperty\b/,
  /\bReflect\b/,
  /\bProxy\b/,
  /\bWeakRef\b/,
  /\.prototype\b/,
];

const LANGUAGE_META = {
  javascript: {
    id: 'javascript',
    label: 'JavaScript (Node.js)',
    judge0Id: 63,
    extension: 'js',
    localSupported: true,
  },
  python: {
    id: 'python',
    label: 'Python 3',
    judge0Id: 71,
    extension: 'py',
    localSupported: false,
  },
  java: {
    id: 'java',
    label: 'Java (OpenJDK)',
    judge0Id: 62,
    extension: 'java',
    localSupported: false,
  },
  cpp: {
    id: 'cpp',
    label: 'C++ (GCC)',
    judge0Id: 54,
    extension: 'cpp',
    localSupported: false,
  },
};

const isJudge0Configured = () => Boolean(process.env.JUDGE0_API_URL);

const getSupportedLanguages = () => {
  const judge0Enabled = isJudge0Configured();
  return Object.values(LANGUAGE_META).map((lang) => ({
    ...lang,
    available: lang.localSupported || judge0Enabled,
    runner: lang.localSupported ? (judge0Enabled ? 'judge0-or-vm' : 'node:vm') : (judge0Enabled ? 'judge0' : 'requires-judge0'),
  }));
};

const deepEqual = (a, b, depth = 0, seen = new WeakSet()) => {
  if (depth > 30) return false;
  if (Object.is(a, b)) return true;
  if (typeof a !== typeof b || a === null || b === null) return false;
  if (typeof a === 'object') {
    if (seen.has(a)) return false;
    seen.add(a);
  }
  if (Array.isArray(a) !== Array.isArray(b)) return false;
  if (Array.isArray(a)) {
    return a.length === b.length && a.every((v, idx) => deepEqual(v, b[idx], depth + 1, seen));
  }
  if (typeof a === 'object') {
    const keysA = Object.keys(a);
    const keysB = Object.keys(b);
    if (keysA.length !== keysB.length) return false;
    return keysA.every((k) => Object.prototype.hasOwnProperty.call(b, k) && deepEqual(a[k], b[k], depth + 1, seen));
  }
  return false;
};

const validateJavaScriptSafety = (code) => {
  for (const pattern of FORBIDDEN_JS_PATTERNS) {
    if (pattern.test(code)) {
      return 'Security violation: restricted system or reflection API calls are not permitted.';
    }
  }
  return null;
};

const parseExpectedValue = (expectedOutput) => {
  try {
    return JSON.parse(expectedOutput);
  } catch {
    return expectedOutput;
  }
};

const buildJudge0Harness = (language, code, functionName, testInput) => {
  if (language === 'javascript') {
    return `
"use strict";
${code}
const __args = JSON.parse(${JSON.stringify(`[${testInput}]`)});
if (typeof ${functionName} !== 'function') {
  throw new Error('Function ${functionName} is not defined');
}
const __out = ${functionName}(...__args);
process.stdout.write(JSON.stringify({ ok: true, result: __out }));
`;
  }

  if (language === 'python') {
    return `
import json, sys
${code}
__args = json.loads(${JSON.stringify(`[${testInput}]`)})
if ${JSON.stringify(functionName)} not in globals():
    raise NameError("Function ${functionName} is not defined")
__res = globals()[${JSON.stringify(functionName)}](*__args)
print(json.dumps({"ok": True, "result": __res}))
`;
  }

  // Java & C++ accept user program reading stdin directly and printing expected JSON/text
  return code;
};

const runSingleTestInNodeVm = ({ code, functionName, testCase, index }) => {
  const startTime = Date.now();
  const sandbox = Object.create(null);
  vm.createContext(sandbox, {
    codeGeneration: { strings: false, wasm: false },
  });

  const runnerScript = `
    "use strict";
    const __logs = [];
    const console = {
      log: function (...args) {
        __logs.push(args.map((v) => (typeof v === 'object' ? JSON.stringify(v) : String(v))).join(' '));
      }
    };
    ${code}

    let __result;
    let __error = null;
    try {
      if (typeof ${functionName} !== 'function') {
        throw new Error('Function ${functionName} is not defined');
      }
      __result = ${functionName}(${testCase.input});
    } catch (err) {
      __error = err.message;
    }
    ({ __result, __error, __logs });
  `;

  try {
    const script = new vm.Script(runnerScript);
    const executionPayload = script.runInContext(sandbox, { timeout: 2000 });
    const executionTimeMs = Date.now() - startTime;
    const logs = Array.isArray(executionPayload?.__logs) ? executionPayload.__logs.slice(0, 20) : [];

    if (executionPayload?.__error) {
      return {
        testIndex: index + 1,
        description: testCase.description,
        passed: false,
        error: executionPayload.__error,
        stdout: logs.join('\n'),
        executionTimeMs,
        isHidden: testCase.isHidden,
      };
    }

    const executionResult = executionPayload?.__result;
    const expectedParsed = parseExpectedValue(testCase.expectedOutput);
    const passed = deepEqual(executionResult, expectedParsed);

    return {
      testIndex: index + 1,
      description: testCase.description,
      passed,
      actualOutput: testCase.isHidden ? (passed ? '[Passed]' : '[Failed on hidden test]') : executionResult,
      expectedOutput: testCase.isHidden ? '[Hidden]' : expectedParsed,
      stdout: testCase.isHidden ? '' : logs.join('\n'),
      executionTimeMs,
      isHidden: testCase.isHidden,
    };
  } catch (vmError) {
    return {
      testIndex: index + 1,
      description: testCase.description,
      passed: false,
      error: vmError.message || 'Execution timeout or memory limit exceeded',
      executionTimeMs: Date.now() - startTime,
      isHidden: testCase.isHidden,
    };
  }
};

const runSingleTestInJudge0 = async ({ language, code, functionName, testCase, index }) => {
  const meta = LANGUAGE_META[language];
  const baseUrl = process.env.JUDGE0_API_URL.replace(/\/+$/, '');
  const sourceCode = buildJudge0Harness(language, code, functionName, testCase.input);

  const headers = { 'Content-Type': 'application/json' };
  if (process.env.JUDGE0_API_KEY) {
    headers['X-RapidAPI-Key'] = process.env.JUDGE0_API_KEY;
    headers['X-Auth-Token'] = process.env.JUDGE0_API_KEY;
  }
  if (process.env.JUDGE0_API_HOST) {
    headers['X-RapidAPI-Host'] = process.env.JUDGE0_API_HOST;
  }

  const startTime = Date.now();
  const response = await fetch(`${baseUrl}/submissions?base64_encoded=true&wait=true`, {
    method: 'POST',
    headers,
    body: JSON.stringify({
      language_id: meta.judge0Id,
      source_code: Buffer.from(sourceCode, 'utf8').toString('base64'),
      stdin: Buffer.from(String(testCase.input || ''), 'utf8').toString('base64'),
      cpu_time_limit: 2,
      memory_limit: 128000,
    }),
  });

  if (!response.ok) {
    const errText = await response.text();
    throw new Error(`Judge0 API error (${response.status}): ${errText.slice(0, 200)}`);
  }

  const payload = await response.json();
  const executionTimeMs = payload.time ? Math.round(Number(payload.time) * 1000) : Date.now() - startTime;
  const decode = (b64) => (b64 ? Buffer.from(b64, 'base64').toString('utf8').trim() : '');

  const compileOutput = decode(payload.compile_output);
  const stderr = decode(payload.stderr);
  const stdout = decode(payload.stdout);

  if (payload.status?.id && payload.status.id !== 3) {
    return {
      testIndex: index + 1,
      description: testCase.description,
      passed: false,
      error: compileOutput || stderr || payload.status?.description || 'Execution failed',
      executionTimeMs,
      isHidden: testCase.isHidden,
    };
  }

  let actualParsed;
  try {
    const wrapped = JSON.parse(stdout);
    actualParsed = wrapped && typeof wrapped === 'object' && 'result' in wrapped ? wrapped.result : wrapped;
  } catch {
    actualParsed = stdout;
  }

  const expectedParsed = parseExpectedValue(testCase.expectedOutput);
  const passed = deepEqual(actualParsed, expectedParsed);

  return {
    testIndex: index + 1,
    description: testCase.description,
    passed,
    actualOutput: testCase.isHidden ? (passed ? '[Passed]' : '[Failed on hidden test]') : actualParsed,
    expectedOutput: testCase.isHidden ? '[Hidden]' : expectedParsed,
    executionTimeMs,
    isHidden: testCase.isHidden,
  };
};

/**
 * Execute code test suite using Judge0 (if configured) or Node VM sandbox for JavaScript
 */
const executeChallengeSuite = async ({
  code,
  functionName,
  testCases,
  language = 'javascript',
}) => {
  const normalizedLanguage = String(language || 'javascript').toLowerCase();
  const meta = LANGUAGE_META[normalizedLanguage];
  if (!meta) {
    const error = new Error(`Unsupported language "${language}". Supported: ${Object.keys(LANGUAGE_META).join(', ')}`);
    error.statusCode = 400;
    throw error;
  }

  if (normalizedLanguage === 'javascript') {
    const violation = validateJavaScriptSafety(code);
    if (violation) {
      const error = new Error(violation);
      error.statusCode = 400;
      throw error;
    }
  } else if (!isJudge0Configured()) {
    const error = new Error(
      `${meta.label} execution requires JUDGE0_API_URL to be configured. Select JavaScript to run in the built-in Node VM sandbox.`
    );
    error.statusCode = 400;
    throw error;
  }

  const useJudge0 = normalizedLanguage !== 'javascript' || (isJudge0Configured() && process.env.PREFER_JUDGE0 === 'true');
  const testResults = [];
  let passedCount = 0;

  for (let i = 0; i < testCases.length; i++) {
    const testCase = testCases[i];
    const result = useJudge0
      ? await runSingleTestInJudge0({ language: normalizedLanguage, code, functionName, testCase, index: i })
      : runSingleTestInNodeVm({ code, functionName, testCase, index: i });

    if (result.passed) passedCount++;
    testResults.push(result);
  }

  const allPassed = passedCount === testCases.length;
  const score = Math.round((passedCount / testCases.length) * 100);

  return {
    allPassed,
    passedCount,
    totalTests: testCases.length,
    score,
    testResults,
    language: normalizedLanguage,
    runner: useJudge0 ? 'judge0' : 'node:vm',
  };
};

const getStarterTemplates = (challenge) => {
  const fnName = challenge?.functionName || 'solution';
  const jsCode = challenge?.starterCode || `function ${fnName}(input) {\n  // TODO: Implement\n  return null;\n}`;
  const sigMatch = jsCode.match(new RegExp(`function\\s+${fnName}\\s*\\(([^)]*)\\)`));
  const rawParams = sigMatch?.[1]?.trim() || 'input';
  const paramsList = rawParams.split(',').map((p) => p.trim()).filter(Boolean);

  return {
    javascript: jsCode,
    python: `def ${fnName}(${paramsList.join(', ')}):\n    # TODO: Implement ${challenge?.title || fnName}\n    return None\n`,
    java: `import java.util.*;\n\npublic class Main {\n    public static void main(String[] args) {\n        Scanner sc = new Scanner(System.in);\n        // Read JSON stdin and print JSON result matching ${fnName}(${paramsList.join(', ')})\n    }\n}\n`,
    cpp: `#include <iostream>\n#include <string>\nusing namespace std;\n\nint main() {\n    // Read stdin input and print JSON result matching ${fnName}(${paramsList.join(', ')})\n    return 0;\n}\n`,
  };
};

module.exports = {
  LANGUAGE_META,
  isJudge0Configured,
  getSupportedLanguages,
  getStarterTemplates,
  deepEqual,
  executeChallengeSuite,
};
