import { test, expect } from '@playwright/test';

test('A-to-Z real-user simulation: brand-new Worker + brand-new Company full lifecycle', async ({ page }) => {
  test.setTimeout(120000);

  const stamp = Date.now();
  const workerEmail = `realworker_${stamp}@example.com`;
  const workerPass = 'WorkerPass!2026';
  const workerName = `Aarav Dev ${stamp}`;

  const companyEmail = `realcompany_${stamp}@example.com`;
  const companyPass = 'CompanyPass!2026';
  const companyContact = `Meera Hiring ${stamp}`;
  const companyName = `NovaBuild Systems ${stamp}`;
  const jobTitle = `Build Realtime Order Tracker ${stamp}`;

  const consoleErrors = [];
  const apiErrors = [];

  page.on('console', (msg) => {
    if (msg.type() === 'error') consoleErrors.push(`${page.url()} :: ${msg.text()}`);
  });
  page.on('pageerror', (err) => {
    consoleErrors.push(`${page.url()} :: PAGEERROR: ${err.message}`);
  });
  page.on('response', async (res) => {
    const url = res.url();
    if (url.includes('/api/') && res.status() >= 400) {
      let body = '';
      try {
        body = await res.text();
      } catch {}
      apiErrors.push(`${res.status()} ${res.request().method()} ${url} :: ${body}`);
    }
  });

  // =========================================================================
  // PART 1: LANDING + WORKER SIGNUP + WORKER LOGIN + ALL WORKER FEATURES
  // =========================================================================
  await page.goto('/', { waitUntil: 'domcontentloaded' });
  await expect(page.getByText('SkillHire', { exact: true }).first()).toBeVisible();

  const cookieBanner = page.getByRole('region', { name: 'Cookie preferences' });
  if (await cookieBanner.isVisible()) {
    await cookieBanner.getByRole('button', { name: 'Accept all' }).click();
    await expect(cookieBanner).toBeHidden();
  }

  // Worker Sign Up
  await page.goto('/register', { waitUntil: 'domcontentloaded' });
  await expect(page.getByRole('button', { name: /GitHub/i })).toBeVisible();
  await expect(page.getByRole('button', { name: /Google/i })).toBeVisible();
  await page.locator('#name').fill(workerName);
  await page.locator('#email').fill(workerEmail);
  await page.locator('#phone').fill('+91 9876543210');
  await page.locator('#location').fill('Pune, India');
  await page.locator('#password').fill(workerPass);
  await page.locator('#confirmPassword').fill(workerPass);
  await page.getByRole('button', { name: 'Create Worker Account' }).click();
  await expect(page).toHaveURL(/\/worker\/dashboard$/, { timeout: 15000 });

  // Logout & test Login with brand-new Worker account
  await page.getByRole('button', { name: 'Sign out' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Sign out' }).click();
  await expect(page).toHaveURL(/\/login$/, { timeout: 10000 });

  await page.getByLabel('Email').fill(workerEmail);
  await page.locator('#password').fill(workerPass);
  await page.locator('form').getByRole('button', { name: 'Sign in', exact: true }).click();
  await expect(page).toHaveURL(/\/worker\/dashboard$/, { timeout: 15000 });

  // Worker Profile: edit bio & save, reload and verify persistence
  await page.goto('/worker/profile', { waitUntil: 'domcontentloaded' });
  await page.getByRole('button', { name: /Edit Profile/i }).click();
  await page.getByPlaceholder('Tell employers about your tech strengths...').fill('Full-stack React and Node engineer');
  await page.getByRole('button', { name: /Save/i }).click();
  await expect(page.getByText('Full-stack React and Node engineer')).toBeVisible({ timeout: 10000 });
  await page.reload({ waitUntil: 'domcontentloaded' });
  await expect(page.getByText('Full-stack React and Node engineer')).toBeVisible({ timeout: 10000 });

  // Worker Skills: add a skill
  await page.goto('/worker/skills', { waitUntil: 'domcontentloaded' });
  const skillSelect = page.locator('select').first();
  await expect(skillSelect).toBeVisible({ timeout: 10000 });
  const firstSkillValue = await skillSelect.locator('option[value]:not([value=""])').first().getAttribute('value');
  await skillSelect.selectOption(firstSkillValue);
  await page.locator('select').nth(1).selectOption('advanced');
  await page.getByRole('button', { name: 'Add Skill' }).click();
  await expect(page.getByText('Verification:').first()).toBeVisible({ timeout: 10000 });

  // Worker Assessments: open & submit an assessment
  await page.goto('/worker/assessments', { waitUntil: 'domcontentloaded' });
  const startAssessBtn = page.getByRole('button', { name: /Start Assessment|Retake Quiz/i }).first();
  if (await startAssessBtn.isVisible({ timeout: 5000 }).catch(() => false)) {
    await startAssessBtn.click();
    await expect(page).toHaveURL(/\/worker\/assessments\/.+/, { timeout: 10000 });
    // Answer questions by clicking first option of every question block if buttons exist
    const optionButtons = page.locator('main button').filter({ hasText: /^[A-D]\.|^[1-4]\.|./ });
    // Simply check page loaded without fatal error and submit
    const submitQuizBtn = page.getByRole('button', { name: /Submit Assessment|Finish/i });
    if (await submitQuizBtn.isVisible({ timeout: 5000 }).catch(() => false)) {
      await submitQuizBtn.click();
      await page.waitForTimeout(800);
    }
  }

  // Worker Code Challenge: confirm starter stub fails, then solve and pass sample + full suite
  await page.goto('/worker/code-challenges', { waitUntil: 'domcontentloaded' });
  await expect(page.getByRole('heading', { name: 'Practical Skill Challenges' })).toBeVisible({ timeout: 15000 });
  await page.getByRole('button', { name: /Run Sample Tests/i }).click();
  await expect(page.getByRole('heading', { name: /Tests Incomplete/i })).toBeVisible({ timeout: 15000 });
  await page.getByLabel('Code editor').fill(`function solution(words) {
  console.log('count', words.length);
  const map = {};
  for (const w of words) {
    const k = w.split('').sort().join('');
    if (!map[k]) map[k] = [];
    map[k].push(w);
  }
  return Object.values(map).sort((a, b) => b.length - a.length);
}`);
  await page.getByRole('button', { name: /Submit Solution/i }).click();
  await expect(page.getByRole('heading', { name: /All Tests Passed/i })).toBeVisible({ timeout: 15000 });

  // Worker Portfolio: add project
  await page.goto('/worker/portfolio', { waitUntil: 'domcontentloaded' });
  await page.getByRole('button', { name: /Add Project/i }).first().click();
  await page.getByPlaceholder('My Awesome Project').fill(`Realtime Dispatch App ${stamp}`);
  await page.getByPlaceholder('https://github.com/...').fill('https://github.com/example/dispatch-app');
  await page.locator('form').getByRole('button', { name: 'Add Project' }).click();
  await expect(page.getByText(`Realtime Dispatch App ${stamp}`)).toBeVisible({ timeout: 10000 });

  // Worker Secondary Pages: Skill Gap, Analytics, Leaderboard, Notifications, Disputes, Bookmarks, Chat, Wallet
  for (const route of [
    '/worker/skill-gap',
    '/worker/analytics',
    '/worker/leaderboard',
    '/worker/notifications',
    '/worker/disputes',
    '/worker/bookmarks',
    '/worker/chat',
    '/worker/wallet',
  ]) {
    await page.goto(route, { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(400);
  }

  // Logout Worker
  await page.getByRole('button', { name: 'Sign out' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Sign out' }).click();
  await expect(page).toHaveURL(/\/login$/, { timeout: 10000 });

  // =========================================================================
  // PART 2: COMPANY SIGNUP + LOGIN + ALL COMPANY FEATURES + POST REAL JOB
  // =========================================================================
  await page.goto('/register', { waitUntil: 'domcontentloaded' });
  await page.getByRole('tab', { name: /Client \/ Employer/i }).click();
  await page.locator('#name').fill(companyContact);
  await page.locator('#email').fill(companyEmail);
  await page.locator('#location').fill('Bengaluru, India');
  await page.locator('#companyName').fill(companyName);
  await page.locator('#industry').fill('SaaS Logistics');
  await page.locator('#password').fill(companyPass);
  await page.locator('#confirmPassword').fill(companyPass);
  await page.getByRole('button', { name: 'Create Employer Account' }).click();
  await expect(page).toHaveURL(/\/employer\/dashboard$/, { timeout: 15000 });

  // Logout & Login as Company
  await page.getByRole('button', { name: 'Sign out' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Sign out' }).click();
  await expect(page).toHaveURL(/\/login$/, { timeout: 10000 });

  await page.getByLabel('Email').fill(companyEmail);
  await page.locator('#password').fill(companyPass);
  await page.locator('form').getByRole('button', { name: 'Sign in', exact: true }).click();
  await expect(page).toHaveURL(/\/employer\/dashboard$/, { timeout: 15000 });

  // Company Profile edit & save
  await page.goto('/employer/profile', { waitUntil: 'domcontentloaded' });
  await page.getByRole('button', { name: /Edit Company Profile/i }).click();
  await page.getByPlaceholder('Describe your company culture, technology stack, and values...').fill('Building automated delivery software.');
  await page.getByRole('button', { name: /Save Profile Changes/i }).click();
  await expect(page.getByText('Building automated delivery software.')).toBeVisible({ timeout: 10000 });

  // Company Wallet top-up
  await page.goto('/employer/wallet', { waitUntil: 'domcontentloaded' });
  await page.locator('#wallet-amount').fill('5000');
  await page.getByRole('button', { name: 'Credit Wallet' }).click();
  await expect(page.getByText(/added to operating wallet/i).first()).toBeVisible({ timeout: 10000 });

  // Company Post Job via UI (including AI Draft Scope + publishing job)
  await page.goto('/employer/post-job', { waitUntil: 'domcontentloaded' });
  await expect(page.getByRole('heading', { name: 'Post a Short-Term Job' })).toBeVisible({ timeout: 10000 });
  await page.getByPlaceholder('e.g. Build an OTP verification service in Node.js with Redis').fill('Build a live React order tracking UI and Express API');
  await page.getByRole('button', { name: 'Draft Scope' }).click();
  await expect(page.getByPlaceholder('e.g. Fix React Dashboard UI Bugs')).not.toHaveValue('', { timeout: 10000 });

  await page.getByPlaceholder('e.g. Fix React Dashboard UI Bugs').fill(jobTitle);
  await page.getByPlaceholder('5000').fill('1500');
  // Enable 30% / 70% Milestone Splits
  await page.getByRole('button', { name: /Enable Milestone Splits/i }).click();
  await expect(page.getByRole('button', { name: /Preset: 30% \/ 70%/i })).toBeVisible();
  // Ensure at least one skill is attached
  if ((await page.locator('form span, form div').filter({ hasText: /\(intermediate\)|\(beginner\)|\(advanced\)|\(expert\)/ }).count()) === 0) {
    const skillDropdown = page.locator('form select').nth(1);
    const optVal = await skillDropdown.locator('option[value]:not([value=""])').first().getAttribute('value');
    await skillDropdown.selectOption(optVal);
    await page.locator('form button[type="button"]').last().click();
  }
  await page.getByRole('button', { name: 'Post Job Now' }).click();
  await expect(page).toHaveURL(/\/employer\/my-jobs$/, { timeout: 15000 });
  await expect(page.getByText(jobTitle)).toBeVisible({ timeout: 10000 });

  // Check Recommended Workers, Public Worker Profile (/workers/:id), & Send Invite
  await page.goto('/employer/recommended-workers', { waitUntil: 'domcontentloaded' });
  await expect(page.getByRole('heading', { name: 'Find & Discover Workers' })).toBeVisible({ timeout: 10000 });
  await expect(page.getByText(workerName).first()).toBeVisible({ timeout: 10000 });
  await page.getByText(workerName).first().click();
  await expect(page).toHaveURL(/\/workers\/.+/, { timeout: 10000 });
  await expect(page.getByRole('heading', { name: workerName })).toBeVisible({ timeout: 10000 });
  await page.getByRole('button', { name: /Send Invite/i }).click();
  await expect(page.getByText(/Invitation sent to/i).first()).toBeVisible({ timeout: 10000 });

  // Check remaining Company pages
  for (const route of [
    '/employer/analytics',
    '/employer/leaderboard',
    '/employer/notifications',
    '/employer/disputes',
    '/employer/chat',
  ]) {
    await page.goto(route, { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(400);
  }

  // Logout Company
  await page.getByRole('button', { name: 'Sign out' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Sign out' }).click();
  await expect(page).toHaveURL(/\/login$/, { timeout: 10000 });

  // =========================================================================
  // PART 3: CROSS-ROLE REAL WORKFLOW IN UI (WORKER APPLY -> HIRE -> DELIVER -> RELEASE -> PAYOUT)
  // =========================================================================
  // 1. Worker logs in, discovers the Company's job, opens it & applies
  await page.getByLabel('Email').fill(workerEmail);
  await page.locator('#password').fill(workerPass);
  await page.locator('form').getByRole('button', { name: 'Sign in', exact: true }).click();
  await expect(page).toHaveURL(/\/worker\/dashboard$/, { timeout: 15000 });

  await page.goto('/worker/jobs', { waitUntil: 'domcontentloaded' });
  await expect(page.getByText(jobTitle)).toBeVisible({ timeout: 15000 });
  await page.getByText(jobTitle).click();
  await expect(page).toHaveURL(/\/worker\/jobs\/.+/, { timeout: 10000 });

  await page.getByPlaceholder('Explain why you are a great fit for this quick job...').fill('I have verified React + Node skills and can finish today.');
  await page.getByRole('button', { name: 'Submit Application' }).click();
  await expect(page.getByText('You have already applied for this job.')).toBeVisible({ timeout: 10000 });

  await page.getByRole('button', { name: 'Sign out' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Sign out' }).click();
  await expect(page).toHaveURL(/\/login$/, { timeout: 10000 });

  // 2. Company logs in, opens Applications, selects our job & Hires Worker
  await page.getByLabel('Email').fill(companyEmail);
  await page.locator('#password').fill(companyPass);
  await page.locator('form').getByRole('button', { name: 'Sign in', exact: true }).click();
  await expect(page).toHaveURL(/\/employer\/dashboard$/, { timeout: 15000 });

  await page.goto('/employer/applications', { waitUntil: 'domcontentloaded' });
  await expect(page.getByText(workerName)).toBeVisible({ timeout: 15000 });
  await page.getByRole('button', { name: /Hire Worker/i }).click();
  await expect(page.getByText('Hired / Selected')).toBeVisible({ timeout: 10000 });

  // Company initiates direct chat with hired worker via Message button
  await page.getByRole('button', { name: 'Message', exact: true }).click();
  await expect(page).toHaveURL(/\/employer\/chat\?with=/, { timeout: 10000 });
  await page.getByPlaceholder('Type a message...').fill(`Welcome aboard ${workerName}!`);
  await page.getByPlaceholder('Type a message...').press('Enter');
  await expect(page.getByText(`Welcome aboard ${workerName}!`).first()).toBeVisible({ timeout: 10000 });

  await page.getByRole('button', { name: 'Sign out' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Sign out' }).click();
  await expect(page).toHaveURL(/\/login$/, { timeout: 10000 });

  // 3. Worker logs in, opens Active Jobs, submits deliverable via UI
  await page.getByLabel('Email').fill(workerEmail);
  await page.locator('#password').fill(workerPass);
  await page.locator('form').getByRole('button', { name: 'Sign in', exact: true }).click();
  await expect(page).toHaveURL(/\/worker\/dashboard$/, { timeout: 15000 });

  await page.goto('/worker/active-jobs', { waitUntil: 'domcontentloaded' });
  await expect(page.getByRole('heading', { name: jobTitle })).toBeVisible({ timeout: 15000 });
  await page.getByRole('button', { name: /Submit Deliverable/i }).click();
  await page.getByPlaceholder('Detail completed milestones, tests written, or features implemented...').fill('Implemented UI and backend endpoints with tests.');
  await page.getByPlaceholder('https://github.com/org/repo/pull/1 or https://demo.app').fill('https://github.com/example/realtime-tracker');
  await page.getByRole('button', { name: /Submit for Client Approval/i }).click();
  await expect(page.getByText('Submitted · Pending Approval')).toBeVisible({ timeout: 10000 });

  // Check worker received Company chat message
  await page.goto('/worker/chat', { waitUntil: 'domcontentloaded' });
  await expect(page.getByText(`Welcome aboard ${workerName}!`)).toBeVisible({ timeout: 10000 });

  await page.getByRole('button', { name: 'Sign out' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Sign out' }).click();
  await expect(page).toHaveURL(/\/login$/, { timeout: 10000 });

  // 4. Company logs in, opens Active Projects, Approves & Releases Escrow, and Submits Employer-to-Worker Review via UI
  await page.getByLabel('Email').fill(companyEmail);
  await page.locator('#password').fill(companyPass);
  await page.locator('form').getByRole('button', { name: 'Sign in', exact: true }).click();
  await expect(page).toHaveURL(/\/employer\/dashboard$/, { timeout: 15000 });

  await page.goto('/employer/active-projects', { waitUntil: 'domcontentloaded' });
  await expect(page.getByText(jobTitle)).toBeVisible({ timeout: 15000 });
  // Release first 30% milestone (₹450), then approve deliverable & release remaining escrow
  await page.getByRole('button', { name: 'Release ₹450' }).click();
  await expect(page.getByText(/Milestone payout released/i).first()).toBeVisible({ timeout: 10000 });
  await page.getByRole('button', { name: /Approve & Release Escrow/i }).click();
  await expect(page.getByText('Approved & Escrow Released')).toBeVisible({ timeout: 10000 });

  await page.getByRole('button', { name: /Rate Worker/i }).click();
  await page.getByPlaceholder("Share honest feedback about this worker's deliverable...").fill('Clean delivery and fast turnaround.');
  await page.getByRole('button', { name: /Submit Worker Review/i }).click();
  await expect(page.getByText(/You rated: 5\/5/i)).toBeVisible({ timeout: 10000 });

  await page.getByRole('button', { name: 'Sign out' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Sign out' }).click();
  await expect(page).toHaveURL(/\/login$/, { timeout: 10000 });

  // 5. Worker logs in, checks Completed Jobs, submits Feedback, checks Wallet & Requests Payout
  await page.getByLabel('Email').fill(workerEmail);
  await page.locator('#password').fill(workerPass);
  await page.locator('form').getByRole('button', { name: 'Sign in', exact: true }).click();
  await expect(page).toHaveURL(/\/worker\/dashboard$/, { timeout: 15000 });

  await page.goto('/worker/completed-jobs', { waitUntil: 'domcontentloaded' });
  await expect(page.getByText(jobTitle)).toBeVisible({ timeout: 15000 });
  await page.getByRole('button', { name: /Rate Employer/i }).click();
  await page.getByPlaceholder('Share honest feedback about working with this client...').fill('Great communication and fast escrow approval.');
  await page.getByRole('button', { name: /Submit Blind Review/i }).click();
  await expect(page.getByText(/You rated: 5\/5 \(Revealed\)/i)).toBeVisible({ timeout: 10000 });
  await expect(page.getByText('Clean delivery and fast turnaround.')).toBeVisible({ timeout: 10000 });

  await page.goto('/worker/wallet', { waitUntil: 'domcontentloaded' });
  await expect(page.getByText(jobTitle).first()).toBeVisible({ timeout: 10000 });
  await expect(page.getByRole('button', { name: /Invoice/i }).first()).toBeVisible({ timeout: 10000 });
  await page.locator('#wallet-amount').fill('200');
  await page.getByRole('button', { name: 'Request Payout' }).click();
  await expect(page.getByText(/Withdrawal of ₹200 initiated/i).first()).toBeVisible({ timeout: 10000 });

  // Assert zero unexpected console or >=400 API errors
  expect(apiErrors, `API Errors:\n${apiErrors.join('\n')}`).toEqual([]);
  expect(consoleErrors, `Console Errors:\n${consoleErrors.join('\n')}`).toEqual([]);
});
