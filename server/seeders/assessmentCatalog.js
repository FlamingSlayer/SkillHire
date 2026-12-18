const Assessment = require('../models/Assessment');
const AssessmentQuestion = require('../models/AssessmentQuestion');
const Skill = require('../models/Skill');

const ASSESSMENT_CATALOG = [
  {
    skillName: 'JavaScript',
    title: 'JavaScript Fundamentals',
    description: 'Assess closures, strict equality, event loop async semantics, and core JS runtime behavior.',
    timeLimit: 15,
    passingScore: 70,
    questions: [
      {
        questionText: 'What is the output of typeof null?',
        options: [
          { text: '"null"', isCorrect: false },
          { text: '"object"', isCorrect: true },
          { text: '"undefined"', isCorrect: false },
          { text: '"boolean"', isCorrect: false },
        ],
        difficulty: 'easy',
      },
      {
        questionText: 'Which method appends an element to the end of an array and returns the new length?',
        options: [
          { text: 'unshift()', isCorrect: false },
          { text: 'shift()', isCorrect: false },
          { text: 'push()', isCorrect: true },
          { text: 'pop()', isCorrect: false },
        ],
        difficulty: 'easy',
      },
      {
        questionText: 'What does strict equality ("===") compare in JavaScript?',
        options: [
          { text: 'Value only after coercion', isCorrect: false },
          { text: 'Type only', isCorrect: false },
          { text: 'Both value and type without coercion', isCorrect: true },
          { text: 'Prototype chain length', isCorrect: false },
        ],
        difficulty: 'easy',
      },
      {
        questionText: 'What is a closure in JavaScript?',
        options: [
          { text: 'A block that terminates execution', isCorrect: false },
          { text: 'A function retaining lexical access to its outer scope after the outer function returns', isCorrect: true },
          { text: 'A garbage collection hook', isCorrect: false },
          { text: 'An isolated worker thread', isCorrect: false },
        ],
        difficulty: 'medium',
      },
      {
        questionText: 'Which queue has higher priority after the call stack empties in the Node/browser event loop?',
        options: [
          { text: 'setTimeout macrotask queue', isCorrect: false },
          { text: 'Promise microtask queue', isCorrect: true },
          { text: 'I/O callback queue', isCorrect: false },
          { text: 'requestAnimationFrame', isCorrect: false },
        ],
        difficulty: 'medium',
      },
    ],
  },
  {
    skillName: 'React',
    title: 'React.js Essentials',
    description: 'Hooks lifecycle, state updates, reconciliation keys, and JSX rendering fundamentals.',
    timeLimit: 15,
    passingScore: 70,
    questions: [
      {
        questionText: 'Which hook is intended for synchronizing with external systems or side effects?',
        options: [
          { text: 'useState', isCorrect: false },
          { text: 'useEffect', isCorrect: true },
          { text: 'useMemo', isCorrect: false },
          { text: 'useId', isCorrect: false },
        ],
        difficulty: 'easy',
      },
      {
        questionText: 'Why must list items in React carry stable unique keys instead of array indices when items reorder?',
        options: [
          { text: 'Keys enable CSS grid sorting', isCorrect: false },
          { text: 'Keys allow React reconciliation to preserve component identity and state across moves', isCorrect: true },
          { text: 'Keys encrypt component props', isCorrect: false },
          { text: 'React throws a compile error without numeric keys', isCorrect: false },
        ],
        difficulty: 'medium',
      },
      {
        questionText: 'When calling setState twice synchronously based on previous state, which pattern prevents stale updates?',
        options: [
          { text: 'setCount(count + 1); setCount(count + 1);', isCorrect: false },
          { text: 'setCount((prev) => prev + 1);', isCorrect: true },
          { text: 'Mutating state directly before calling setState', isCorrect: false },
          { text: 'Wrapping in try/catch', isCorrect: false },
        ],
        difficulty: 'medium',
      },
      {
        questionText: 'Which hook persists a mutable value across renders without triggering a re-render on update?',
        options: [
          { text: 'useRef', isCorrect: true },
          { text: 'useReducer', isCorrect: false },
          { text: 'useState', isCorrect: false },
          { text: 'useTransition', isCorrect: false },
        ],
        difficulty: 'easy',
      },
      {
        questionText: 'What does React.lazy() paired with <Suspense> accomplish?',
        options: [
          { text: 'Compiles TypeScript at runtime', isCorrect: false },
          { text: 'Splits bundle code so route/component chunks load on demand with a fallback UI', isCorrect: true },
          { text: 'Runs components inside Web Workers', isCorrect: false },
          { text: 'Caches REST responses in IndexedDB', isCorrect: false },
        ],
        difficulty: 'easy',
      },
    ],
  },
  {
    skillName: 'Node.js',
    title: 'Node.js & Express API Architecture',
    description: 'Middleware pipelines, streams, async error handling, and production API hardening.',
    timeLimit: 15,
    passingScore: 70,
    questions: [
      {
        questionText: 'How does Express identify an error-handling middleware function?',
        options: [
          { text: 'Its route path starts with /error', isCorrect: false },
          { text: 'It accepts four arguments: (err, req, res, next)', isCorrect: true },
          { text: 'It returns a Promise.reject()', isCorrect: false },
          { text: 'It uses app.error()', isCorrect: false },
        ],
        difficulty: 'easy',
      },
      {
        questionText: 'Which Node module compares HMAC digests in constant time to prevent timing attacks?',
        options: [
          { text: 'crypto.timingSafeEqual', isCorrect: true },
          { text: 'crypto.randomUUID', isCorrect: false },
          { text: 'util.isDeepStrictEqual', isCorrect: false },
          { text: 'buffer.compare', isCorrect: false },
        ],
        difficulty: 'medium',
      },
      {
        questionText: 'Why must a raw-body webhook route be registered before express.json()?',
        options: [
          { text: 'express.json() closes the socket automatically', isCorrect: false },
          { text: 'Webhook HMAC signatures must hash the exact raw request bytes before JSON parsing', isCorrect: true },
          { text: 'express.json() blocks POST requests', isCorrect: false },
          { text: 'CORS headers require raw streams', isCorrect: false },
        ],
        difficulty: 'medium',
      },
      {
        questionText: 'Which Express setting lets express-rate-limit read client IP behind Nginx or a cloud load balancer?',
        options: [
          { text: 'app.set("trust proxy", 1)', isCorrect: true },
          { text: 'app.disable("etag")', isCorrect: false },
          { text: 'app.enable("strict routing")', isCorrect: false },
          { text: 'cors({ origin: "*" })', isCorrect: false },
        ],
        difficulty: 'medium',
      },
      {
        questionText: 'What does Buffer.from(str, "utf8").toString("base64") do?',
        options: [
          { text: 'Encrypts str with AES-256', isCorrect: false },
          { text: 'Encodes UTF-8 string bytes into ASCII Base64 representation', isCorrect: true },
          { text: 'Compresses str with gzip', isCorrect: false },
          { text: 'Computes SHA-256 hash', isCorrect: false },
        ],
        difficulty: 'easy',
      },
    ],
  },
  {
    skillName: 'Python',
    title: 'Python Backend & Data Structures',
    description: 'Evaluates Python comprehensions, mutability traps, generators, and time complexity.',
    timeLimit: 15,
    passingScore: 70,
    questions: [
      {
        questionText: 'What is the average time complexity of key lookup in a Python dict?',
        options: [
          { text: 'O(log n)', isCorrect: false },
          { text: 'O(1)', isCorrect: true },
          { text: 'O(n)', isCorrect: false },
          { text: 'O(n log n)', isCorrect: false },
        ],
        difficulty: 'easy',
      },
      {
        questionText: 'Why is using def fn(items=[]): considered a bug risk in Python?',
        options: [
          { text: 'Lists are immutable in function headers', isCorrect: false },
          { text: 'Default mutable arguments are evaluated once at function definition and shared across calls', isCorrect: true },
          { text: 'Python raises SyntaxError in Python 3', isCorrect: false },
          { text: 'It forces shallow copy on return', isCorrect: false },
        ],
        difficulty: 'medium',
      },
      {
        questionText: 'What distinguishes a generator expression (x*2 for x in nums) from a list comprehension?',
        options: [
          { text: 'Generators yield values lazily without materializing the whole sequence in memory', isCorrect: true },
          { text: 'Generators support negative slice indexing', isCorrect: false },
          { text: 'Generators run across multiple CPU cores', isCorrect: false },
          { text: 'List comprehensions cannot filter elements', isCorrect: false },
        ],
        difficulty: 'medium',
      },
      {
        questionText: 'Which data structure in Python enforces unique elements with fast membership testing?',
        options: [
          { text: 'tuple', isCorrect: false },
          { text: 'set', isCorrect: true },
          { text: 'list', isCorrect: false },
          { text: 'deque', isCorrect: false },
        ],
        difficulty: 'easy',
      },
      {
        questionText: 'What does *args capture in a Python function signature?',
        options: [
          { text: 'Keyword arguments as a dict', isCorrect: false },
          { text: 'Extra positional arguments as a tuple', isCorrect: true },
          { text: 'Type annotations', isCorrect: false },
          { text: 'Global variables', isCorrect: false },
        ],
        difficulty: 'easy',
      },
    ],
  },
  {
    skillName: 'TypeScript',
    title: 'TypeScript Type System',
    description: 'Type narrowing, generics, utility types, and strict null safety.',
    timeLimit: 15,
    passingScore: 70,
    questions: [
      {
        questionText: 'How does unknown differ from any in TypeScript?',
        options: [
          { text: 'unknown forces type narrowing before performing operations on the value', isCorrect: true },
          { text: 'unknown disables strictNullChecks', isCorrect: false },
          { text: 'any is checked strictly at runtime', isCorrect: false },
          { text: 'They behave identically in strict mode', isCorrect: false },
        ],
        difficulty: 'medium',
      },
      {
        questionText: 'Which built-in utility type constructs a type with all properties of T set to optional?',
        options: [
          { text: 'Required<T>', isCorrect: false },
          { text: 'Partial<T>', isCorrect: true },
          { text: 'Pick<T, K>', isCorrect: false },
          { text: 'Record<K, V>', isCorrect: false },
        ],
        difficulty: 'easy',
      },
      {
        questionText: 'What does ReadOnly<T> enforce?',
        options: [
          { text: 'Deep immutability at runtime', isCorrect: false },
          { text: 'Compile-time error when reassigning top-level properties of T', isCorrect: true },
          { text: 'Object.freeze execution on build', isCorrect: false },
          { text: 'Private class fields', isCorrect: false },
        ],
        difficulty: 'medium',
      },
      {
        questionText: 'Which feature narrows a discriminated union safely inside a switch statement?',
        options: [
          { text: 'A shared literal discriminant property checked alongside exhaustive never assertion', isCorrect: true },
          { text: 'Type casting with as any', isCorrect: false },
          { text: 'Optional chaining only', isCorrect: false },
          { text: 'Namespace merging', isCorrect: false },
        ],
        difficulty: 'medium',
      },
      {
        questionText: 'What does keyof User produce?',
        options: [
          { text: 'An array of User property values', isCorrect: false },
          { text: 'A union type of User property names', isCorrect: true },
          { text: 'A runtime JSON schema', isCorrect: false },
          { text: 'A generic constructor signature', isCorrect: false },
        ],
        difficulty: 'easy',
      },
    ],
  },
  {
    skillName: 'MongoDB',
    title: 'MongoDB & Mongoose Data Modeling',
    description: 'Indexes, atomic updates, aggregation pipelines, and schema validation.',
    timeLimit: 15,
    passingScore: 70,
    questions: [
      {
        questionText: 'How can you prevent concurrent double-spending when deducting a wallet balance in MongoDB?',
        options: [
          { text: 'Read balance in JS, check if sufficient, then call save()', isCorrect: false },
          { text: 'Use an atomic findOneAndUpdate filter with { walletBalance: { $gte: amount } } and $inc', isCorrect: true },
          { text: 'Add a setTimeout before writing', isCorrect: false },
          { text: 'Store balances in an array', isCorrect: false },
        ],
        difficulty: 'medium',
      },
      {
        questionText: 'Why should an index start with the equality filter field before range/sort fields (ESR rule)?',
        options: [
          { text: 'MongoDB cannot store B-trees otherwise', isCorrect: false },
          { text: 'It narrows scanned index keys first and avoids in-memory sorts', isCorrect: true },
          { text: 'It disables write locks', isCorrect: false },
          { text: 'Mongoose requires alphabetical indexes', isCorrect: false },
        ],
        difficulty: 'medium',
      },
      {
        questionText: 'What does { unique: true, sparse: true } achieve on a field like orderId?',
        options: [
          { text: 'Allows multiple documents omitting orderId while rejecting duplicate non-null orderIds', isCorrect: true },
          { text: 'Deletes documents missing orderId automatically', isCorrect: false },
          { text: 'Encrypts orderId with SHA-1', isCorrect: false },
          { text: 'Stores only the first character', isCorrect: false },
        ],
        difficulty: 'medium',
      },
      {
        questionText: 'What does .lean() do on a Mongoose find query?',
        options: [
          { text: 'Skips validation indexes', isCorrect: false },
          { text: 'Returns plain JS objects instead of hydrated Mongoose Documents for lower memory/CPU overhead', isCorrect: true },
          { text: 'Compresses returned JSON with brotli', isCorrect: false },
          { text: 'Deletes virtual properties from the database', isCorrect: false },
        ],
        difficulty: 'easy',
      },
      {
        questionText: 'Which aggregation stage groups documents by a key and accumulates sums or averages?',
        options: [
          { text: '$project', isCorrect: false },
          { text: '$group', isCorrect: true },
          { text: '$unwind', isCorrect: false },
          { text: '$lookup', isCorrect: false },
        ],
        difficulty: 'easy',
      },
    ],
  },
  {
    skillName: 'SQL',
    title: 'SQL Queries & Relational Design',
    description: 'Joins, aggregations, transactions, ACID guarantees, and indexing.',
    timeLimit: 15,
    passingScore: 70,
    questions: [
      {
        questionText: 'Which clause filters rows after GROUP BY aggregation?',
        options: [
          { text: 'WHERE', isCorrect: false },
          { text: 'HAVING', isCorrect: true },
          { text: 'DISTINCT', isCorrect: false },
          { text: 'ORDER BY', isCorrect: false },
        ],
        difficulty: 'easy',
      },
      {
        questionText: 'What does a LEFT JOIN return when there is no matching row in the right table?',
        options: [
          { text: 'Omits the left table row', isCorrect: false },
          { text: 'Returns the left row with NULL values for right-table columns', isCorrect: true },
          { text: 'Throws a foreign-key violation', isCorrect: false },
          { text: 'Duplicates all rows', isCorrect: false },
        ],
        difficulty: 'easy',
      },
      {
        questionText: 'What does Atomicity in ACID guarantee?',
        options: [
          { text: 'Queries use single CPU cores', isCorrect: false },
          { text: 'All statements in a transaction either commit together or roll back completely on failure', isCorrect: true },
          { text: 'Tables are normalized to 3NF', isCorrect: false },
          { text: 'Disk indexes never fragment', isCorrect: false },
        ],
        difficulty: 'easy',
      },
      {
        questionText: 'Why can adding too many indexes hurt write-heavy tables?',
        options: [
          { text: 'Every INSERT, UPDATE, or DELETE must also update each secondary index structure', isCorrect: true },
          { text: 'Indexes disable PRIMARY KEY constraints', isCorrect: false },
          { text: 'SELECT queries become slower', isCorrect: false },
          { text: 'Foreign keys stop cascading', isCorrect: false },
        ],
        difficulty: 'medium',
      },
      {
        questionText: 'Which SQL constraint prevents inserting a child row without a valid parent row?',
        options: [
          { text: 'CHECK', isCorrect: false },
          { text: 'FOREIGN KEY', isCorrect: true },
          { text: 'UNIQUE', isCorrect: false },
          { text: 'DEFAULT', isCorrect: false },
        ],
        difficulty: 'easy',
      },
    ],
  },
  {
    skillName: 'HTML/CSS',
    title: 'Modern HTML & Responsive CSS',
    description: 'Semantic accessibility, Flexbox/Grid layout, specificity, and responsive design.',
    timeLimit: 15,
    passingScore: 70,
    questions: [
      {
        questionText: 'Why are semantic landmarks (<main>, <nav>, <header>) critical for accessibility?',
        options: [
          { text: 'Screen readers and assistive tech navigate page regions directly using landmark semantics', isCorrect: true },
          { text: 'Browsers refuse to parse <div> tags in strict HTML5', isCorrect: false },
          { text: 'CSS Grid only works inside <main>', isCorrect: false },
          { text: 'JavaScript event listeners attach faster', isCorrect: false },
        ],
        difficulty: 'easy',
      },
      {
        questionText: 'Which selector has the highest CSS specificity?',
        options: [
          { text: '.card.active', isCorrect: false },
          { text: '#main-header', isCorrect: true },
          { text: 'header nav ul li', isCorrect: false },
          { text: '[type="text"]', isCorrect: false },
        ],
        difficulty: 'easy',
      },
      {
        questionText: 'What does box-sizing: border-box change?',
        options: [
          { text: 'Adds margin inside element width', isCorrect: false },
          { text: 'Includes padding and border inside declared width and height', isCorrect: true },
          { text: 'Forces inline elements to stack', isCorrect: false },
          { text: 'Removes default outline focus rings', isCorrect: false },
        ],
        difficulty: 'easy',
      },
      {
        questionText: 'Which CSS Grid rule creates responsive columns that wrap automatically with a 260px minimum width?',
        options: [
          { text: 'grid-template-columns: repeat(auto-fit, minmax(260px, 1fr))', isCorrect: true },
          { text: 'flex-direction: column-reverse', isCorrect: false },
          { text: 'display: inline-table', isCorrect: false },
          { text: 'position: sticky', isCorrect: false },
        ],
        difficulty: 'medium',
      },
      {
        questionText: 'Why should interactive icon-only buttons include an aria-label?',
        options: [
          { text: 'SVG icons increase CLS without it', isCorrect: false },
          { text: 'Assistive technologies need an accessible name when no visible button text exists', isCorrect: true },
          { text: 'CSS hover states require aria-label', isCorrect: false },
          { text: 'Form submission ignores unlabeled buttons', isCorrect: false },
        ],
        difficulty: 'easy',
      },
    ],
  },
];

const ensureDefaultAssessments = async () => {
  const skills = await Skill.find({});
  const skillByName = {};
  skills.forEach((s) => {
    skillByName[s.name.toLowerCase()] = s._id;
  });

  for (const item of ASSESSMENT_CATALOG) {
    const skillId = skillByName[item.skillName.toLowerCase()];
    if (!skillId) continue;

    const existing = await Assessment.findOne({ title: item.title });
    if (existing) continue;

    const assessment = await Assessment.create({
      skillId,
      title: item.title,
      description: item.description,
      type: 'mcq',
      timeLimit: item.timeLimit,
      passingScore: item.passingScore,
      totalQuestions: item.questions.length,
    });

    await AssessmentQuestion.insertMany(
      item.questions.map((q, idx) => ({
        assessmentId: assessment._id,
        questionText: q.questionText,
        options: q.options,
        points: 1,
        difficulty: q.difficulty || 'medium',
        order: idx,
      }))
    );
  }
};

module.exports = {
  ASSESSMENT_CATALOG,
  ensureDefaultAssessments,
};
