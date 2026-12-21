const Assessment = require('../models/Assessment');
const AssessmentQuestion = require('../models/AssessmentQuestion');
const Skill = require('../models/Skill');
const coreWebBank = require('./banks/coreWeb');
const backendDataBank = require('./banks/backendData');
const devopsToolsCatalog = require('./banks/devopsTools');
const frontendTestingCatalog = require('./banks/frontendTesting');
const jvmWebLanguagesCatalog = require('./banks/jvmWebLanguages');
const vueDataCachingCatalog = require('./banks/vueDataCaching');
const mobileQaCatalog = require('./banks/mobileQa');

const EXTRA_BANKS = { ...coreWebBank, ...backendDataBank };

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
  {
    skillName: 'Git',
    title: 'Git & GitHub Workflows',
    description: 'Branching, rebasing, conflict resolution, pull requests, debugging history, and repository security.',
    timeLimit: 25,
    passingScore: 70,
    questions: [
      {
        questionText: 'Which command creates a new branch and immediately switches to it in modern Git?',
        options: [
          { text: 'git switch -c feature/auth', isCorrect: true },
          { text: 'git branch -m feature/auth', isCorrect: false },
          { text: 'git commit -b feature/auth', isCorrect: false },
          { text: 'git init feature/auth', isCorrect: false },
        ],
        difficulty: 'easy',
      },
      {
        questionText: 'What is the safest command to undo a commit that has already been pushed to a shared main branch?',
        options: [
          { text: 'git revert <commit>', isCorrect: true },
          { text: 'git reset --hard <commit> && git push --force', isCorrect: false },
          { text: 'git rebase -i HEAD~2', isCorrect: false },
          { text: 'git clean -fd', isCorrect: false },
        ],
        difficulty: 'easy',
      },
      {
        questionText: 'What does `git fetch` do compared to `git pull`?',
        options: [
          { text: 'Downloads remote refs/objects without modifying your working branch', isCorrect: true },
          { text: 'Deletes untracked local files before merging', isCorrect: false },
          { text: 'Automatically rebases your local commits onto main', isCorrect: false },
          { text: 'Pushes local tags to origin', isCorrect: false },
        ],
        difficulty: 'easy',
      },
      {
        questionText: 'Which command lets you temporarily save uncommitted tracked changes and clean your working tree?',
        options: [
          { text: 'git stash', isCorrect: true },
          { text: 'git tag -a', isCorrect: false },
          { text: 'git cherry-pick', isCorrect: false },
          { text: 'git reflog', isCorrect: false },
        ],
        difficulty: 'easy',
      },
      {
        questionText: 'What is the purpose of a GitHub Pull Request (PR) review workflow?',
        options: [
          { text: 'To propose changes from a branch for peer review, CI checks, and discussion before merging', isCorrect: true },
          { text: 'To bypass branch protection rules on main', isCorrect: false },
          { text: 'To encrypt repository commits at rest', isCorrect: false },
          { text: 'To replace local `git add` and `git commit` commands', isCorrect: false },
        ],
        difficulty: 'easy',
      },
      {
        questionText: 'Which command shows a concise one-line-per-commit history with a branch graph?',
        options: [
          { text: 'git log --oneline --graph --decorate', isCorrect: true },
          { text: 'git status --graph', isCorrect: false },
          { text: 'git show --all-branches', isCorrect: false },
          { text: 'git diff --stat --graph', isCorrect: false },
        ],
        difficulty: 'easy',
      },
      {
        questionText: 'How do you unstage a file `app.js` without discarding your local edits to it?',
        options: [
          { text: 'git restore --staged app.js', isCorrect: true },
          { text: 'git rm app.js', isCorrect: false },
          { text: 'git reset --hard HEAD', isCorrect: false },
          { text: 'git clean -f app.js', isCorrect: false },
        ],
        difficulty: 'easy',
      },
      {
        questionText: 'What does `git diff --staged` display?',
        options: [
          { text: 'Changes added to the staging area compared to the last commit (HEAD)', isCorrect: true },
          { text: 'Differences between two remote repositories', isCorrect: false },
          { text: 'Only untracked files in the working directory', isCorrect: false },
          { text: 'Deleted branches on origin', isCorrect: false },
        ],
        difficulty: 'easy',
      },
      {
        questionText: 'Why is `git push --force-with-lease` preferred over `git push --force`?',
        options: [
          { text: 'It refuses to overwrite remote commits you have not fetched yet', isCorrect: true },
          { text: 'It skips running pre-push Git hooks', isCorrect: false },
          { text: 'It compresses objects to save bandwidth', isCorrect: false },
          { text: 'It merges conflicts automatically on the server', isCorrect: false },
        ],
        difficulty: 'medium',
      },
      {
        questionText: 'How can you find a commit hash after accidentally running `git reset --hard`?',
        options: [
          { text: 'Check `git reflog` for the previous HEAD position', isCorrect: true },
          { text: 'Run `git status --ignored`', isCorrect: false },
          { text: 'Run `git diff --cached`', isCorrect: false },
          { text: 'Re-clone the repository with `--depth 1`', isCorrect: false },
        ],
        difficulty: 'medium',
      },
      {
        questionText: 'When should you avoid running `git rebase` on a branch?',
        options: [
          { text: 'When it is a shared public branch other developers actively pull from', isCorrect: true },
          { text: 'When your feature branch has fewer than 5 commits', isCorrect: false },
          { text: 'When working offline', isCorrect: false },
          { text: 'When you have already added a .gitignore file', isCorrect: false },
        ],
        difficulty: 'medium',
      },
      {
        questionText: 'What does `git cherry-pick <commit>` accomplish?',
        options: [
          { text: 'Applies the changes introduced by a single commit onto the current branch', isCorrect: true },
          { text: 'Deletes a commit from all branches permanently', isCorrect: false },
          { text: 'Squashes every commit in the repository into one', isCorrect: false },
          { text: 'Creates a pull request on GitHub automatically', isCorrect: false },
        ],
        difficulty: 'medium',
      },
      {
        questionText: 'Which file pattern stops future tracking of `.env` files, and what if `.env` was already committed?',
        options: [
          { text: 'Add `.env` to `.gitignore` and run `git rm --cached .env`', isCorrect: true },
          { text: 'Add `.env` to `.gitattributes` only', isCorrect: false },
          { text: 'Rename `.env` to `env.txt` and push', isCorrect: false },
          { text: 'Adding `.env` to `.gitignore` automatically removes it from history', isCorrect: false },
        ],
        difficulty: 'medium',
      },
      {
        questionText: 'What happens during a "squash and merge" of a Pull Request on GitHub?',
        options: [
          { text: 'All PR commits are combined into a single commit on the base branch', isCorrect: true },
          { text: 'The base branch history is deleted and replaced by the PR branch', isCorrect: false },
          { text: 'Each commit is duplicated with a `-copy` suffix', isCorrect: false },
          { text: 'Merge conflicts are silently discarded', isCorrect: false },
        ],
        difficulty: 'medium',
      },
      {
        questionText: 'What is the difference between a lightweight tag and an annotated tag (`git tag -a`)?',
        options: [
          { text: 'Annotated tags store tagger metadata, date, message, and can be GPG-signed', isCorrect: true },
          { text: 'Lightweight tags can only be placed on merge commits', isCorrect: false },
          { text: 'Annotated tags automatically deploy releases to npm', isCorrect: false },
          { text: 'Lightweight tags are encrypted by default', isCorrect: false },
        ],
        difficulty: 'medium',
      },
      {
        questionText: 'What does `git stash pop` do compared to `git stash apply`?',
        options: [
          { text: '`pop` restores the stash and removes it from the stash stack; `apply` keeps it', isCorrect: true },
          { text: '`apply` deletes all untracked files first', isCorrect: false },
          { text: '`pop` pushes the stash to origin automatically', isCorrect: false },
          { text: 'They are completely identical aliases', isCorrect: false },
        ],
        difficulty: 'medium',
      },
      {
        questionText: 'During a merge conflict, what do `<<<<<<< HEAD` and `>>>>>>> branch` markers represent?',
        options: [
          { text: 'The conflicting sections from your current branch (HEAD) and the incoming branch', isCorrect: true },
          { text: 'Staged vs unstaged lines in `.git/index`', isCorrect: false },
          { text: 'Encrypted blobs from GitHub Actions', isCorrect: false },
          { text: 'Commits missing a GPG signature', isCorrect: false },
        ],
        difficulty: 'medium',
      },
      {
        questionText: 'How do you amend the message of the most recent local commit without adding new staged changes?',
        options: [
          { text: 'git commit --amend --only -m "New message"', isCorrect: true },
          { text: 'git rebase --edit-msg', isCorrect: false },
          { text: 'git push --rename-head "New message"', isCorrect: false },
          { text: 'git log --update "New message"', isCorrect: false },
        ],
        difficulty: 'medium',
      },
      {
        questionText: 'What does `git clone --depth 1 <url>` create?',
        options: [
          { text: 'A shallow clone containing only the latest commit snapshot to save time/space', isCorrect: true },
          { text: 'A bare mirror with all branch reflogs', isCorrect: false },
          { text: 'A clone with only `.github/workflows` files', isCorrect: false },
          { text: 'A repository without a working tree', isCorrect: false },
        ],
        difficulty: 'medium',
      },
      {
        questionText: 'How can you keep a local branch list clean from remote branches that were already deleted on GitHub?',
        options: [
          { text: 'git fetch --prune', isCorrect: true },
          { text: 'git branch --clean', isCorrect: false },
          { text: 'git pull --delete-local', isCorrect: false },
          { text: 'git gc --remote', isCorrect: false },
        ],
        difficulty: 'medium',
      },
      {
        questionText: 'What does a GitHub `CODEOWNERS` file automate?',
        options: [
          { text: 'Automatically requests PR reviews from specific users/teams for matching file paths', isCorrect: true },
          { text: 'Transfers repository billing ownership each month', isCorrect: false },
          { text: 'Replaces `.gitignore` rules for monorepos', isCorrect: false },
          { text: 'Generates changelogs on every push', isCorrect: false },
        ],
        difficulty: 'medium',
      },
      {
        questionText: 'What is the difference between `git merge --no-ff` and a fast-forward merge?',
        options: [
          { text: '`--no-ff` always creates an explicit merge commit preserving the feature branch topology', isCorrect: true },
          { text: '`--no-ff` skips running pre-commit hooks', isCorrect: false },
          { text: 'Fast-forward deletes the target branch automatically', isCorrect: false },
          { text: '`--no-ff` only works with annotated tags', isCorrect: false },
        ],
        difficulty: 'medium',
      },
      {
        questionText: 'What does `git bisect` help you do?',
        options: [
          { text: 'Binary-search commit history to find which commit introduced a bug', isCorrect: true },
          { text: 'Split a large repository into two remotes', isCorrect: false },
          { text: 'Resolve binary merge conflicts in PNG files', isCorrect: false },
          { text: 'Compare two GitHub forks without cloning', isCorrect: false },
        ],
        difficulty: 'hard',
      },
      {
        questionText: 'If an API secret was accidentally committed and pushed to a public GitHub repo, what is the FIRST critical action?',
        options: [
          { text: 'Rotate/revoke the secret immediately, then scrub it from history with git-filter-repo', isCorrect: true },
          { text: 'Delete the line in a new commit and push normally', isCorrect: false },
          { text: 'Add the file to `.gitignore` and wait for GC', isCorrect: false },
          { text: 'Force-push an empty README file only', isCorrect: false },
        ],
        difficulty: 'hard',
      },
      {
        questionText: 'What does `git worktree add ../hotfix main` allow you to do?',
        options: [
          { text: 'Check out multiple branches simultaneously in separate directories sharing one `.git` repo', isCorrect: true },
          { text: 'Create a nested submodule inside the current folder', isCorrect: false },
          { text: 'Mirror a repo across two GitHub organizations', isCorrect: false },
          { text: 'Run two Git servers on different ports', isCorrect: false },
        ],
        difficulty: 'hard',
      },
      {
        questionText: 'During `git rebase -i`, what is the difference between `squash` and `fixup`?',
        options: [
          { text: 'Both meld into the previous commit, but `fixup` discards the commit message', isCorrect: true },
          { text: '`squash` drops the code changes and keeps only the message', isCorrect: false },
          { text: '`fixup` pushes directly to origin without confirmation', isCorrect: false },
          { text: 'There is no difference in behavior', isCorrect: false },
        ],
        difficulty: 'hard',
      },
      {
        questionText: 'What is a "detached HEAD" state in Git?',
        options: [
          { text: 'HEAD points directly to a commit SHA rather than a named branch ref', isCorrect: true },
          { text: 'The local repository has no configured `origin` remote', isCorrect: false },
          { text: '`.git/config` has been deleted', isCorrect: false },
          { text: 'Two branches share the exact same commit message', isCorrect: false },
        ],
        difficulty: 'hard',
      },
      {
        questionText: 'Why does `git rebase --onto newbase oldbase feature` exist?',
        options: [
          { text: 'To replay only the commits after `oldbase` on `feature` onto `newbase` without dragging earlier commits', isCorrect: true },
          { text: 'To delete `oldbase` from all contributors machines', isCorrect: false },
          { text: 'To convert a shallow clone into a bare repository', isCorrect: false },
          { text: 'To bypass signed-commit verification', isCorrect: false },
        ],
        difficulty: 'hard',
      },
      {
        questionText: 'What is the purpose of `git rerere` (reuse recorded resolution)?',
        options: [
          { text: 'Records how you resolved a merge conflict and reapplies it automatically if the same conflict recurs', isCorrect: true },
          { text: 'Re-runs failed GitHub Actions jobs automatically', isCorrect: false },
          { text: 'Restores deleted tags from origin', isCorrect: false },
          { text: 'Re-encodes CRLF line endings during push', isCorrect: false },
        ],
        difficulty: 'hard',
      },
      {
        questionText: 'Which GitHub Actions setting minimizes blast radius for pull requests from external forks?',
        options: [
          { text: 'Restrict `GITHUB_TOKEN` permissions to read-only and avoid exposing secrets on `pull_request`', isCorrect: true },
          { text: 'Use `pull_request_target` to execute untrusted fork code with write secrets', isCorrect: false },
          { text: 'Enable `permissions: write-all` globally on every workflow', isCorrect: false },
          { text: 'Disable branch protection rules for external contributors', isCorrect: false },
        ],
        difficulty: 'hard',
      },
    ],
  },
];

// Append full 30-question skill catalogs and standardize all assessments to 25-minute timer
ASSESSMENT_CATALOG.push(
  ...devopsToolsCatalog,
  ...frontendTestingCatalog,
  ...jvmWebLanguagesCatalog,
  ...vueDataCachingCatalog,
  ...mobileQaCatalog
);
ASSESSMENT_CATALOG.forEach((item) => {
  item.timeLimit = 25;
  const extras = EXTRA_BANKS[item.skillName];
  if (Array.isArray(extras) && extras.length > 0) {
    const seen = new Set(item.questions.map((q) => q.questionText));
    extras.forEach((q) => {
      if (!seen.has(q.questionText)) {
        item.questions.push(q);
        seen.add(q.questionText);
      }
    });
  }
});

let catalogSynced = false;
let syncPromise = null;

const runCatalogSync = async () => {
  const skills = await Skill.find({});
  const skillByName = {};
  skills.forEach((s) => {
    skillByName[s.name.toLowerCase()] = s._id;
  });

  for (const item of ASSESSMENT_CATALOG) {
    let skillId = skillByName[item.skillName.toLowerCase()];
    if (!skillId) {
      const created = await Skill.create({ name: item.skillName, category: 'Database' });
      skillId = created._id;
      skillByName[item.skillName.toLowerCase()] = skillId;
    }

    const existing = await Assessment.findOne({ title: item.title });
    if (existing) {
      const existingQuestions = await AssessmentQuestion.find({ assessmentId: existing._id }).select('questionText');
      const existingTexts = new Set(existingQuestions.map((q) => q.questionText));
      const missing = item.questions.filter((q) => !existingTexts.has(q.questionText));
      if (missing.length > 0) {
        await AssessmentQuestion.insertMany(
          missing.map((q, idx) => ({
            assessmentId: existing._id,
            questionText: q.questionText,
            options: q.options,
            points: 1,
            difficulty: q.difficulty || 'medium',
            order: existingQuestions.length + idx,
          }))
        );
      }
      const newTotal = existingQuestions.length + missing.length;
      if (existing.totalQuestions !== newTotal || existing.timeLimit !== item.timeLimit) {
        existing.totalQuestions = newTotal;
        existing.timeLimit = item.timeLimit;
        await existing.save();
      }
      continue;
    }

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
  catalogSynced = true;
};

const ensureDefaultAssessments = async () => {
  if (catalogSynced) return;
  if (!syncPromise) {
    syncPromise = runCatalogSync().finally(() => {
      syncPromise = null;
    });
  }
  return syncPromise;
};

module.exports = {
  ASSESSMENT_CATALOG,
  ensureDefaultAssessments,
};
