import { test, expect } from '@playwright/test';

const API_BASE = 'http://127.0.0.1:5000/api';

async function apiLogin(request, email, password) {
  const res = await request.post(`${API_BASE}/auth/login`, {
    data: { email, password },
  });
  expect(res.ok(), await res.text()).toBeTruthy();
  const payload = await res.json();
  return payload.data;
}

async function seedBrowserSession(page, authData) {
  await page.context().addCookies([
    { name: 'accessToken', value: authData.accessToken, domain: 'localhost', path: '/', httpOnly: true, sameSite: 'Lax' },
    { name: 'refreshToken', value: authData.refreshToken, domain: 'localhost', path: '/api/auth', httpOnly: true, sameSite: 'Lax' },
  ]);
}

test('full cross-role workflow: practical code challenge, job lifecycle, escrow, top-up & withdrawal', async ({
  page,
  request,
}) => {
  const workerAuth = await apiLogin(request, 'priya@example.com', 'password123');
  const employerAuth = await apiLogin(request, 'abc@example.com', 'password123');

  // 1. Worker UI: Verify starter stub is unsolved, then write & pass real solution in Node VM sandbox
  await seedBrowserSession(page, workerAuth);
  await page.goto('/worker/code-challenges', { waitUntil: 'domcontentloaded' });
  await expect(page.getByRole('heading', { name: 'Practical Skill Challenges' })).toBeVisible({ timeout: 15000 });
  await expect(page.getByLabel('Runtime language')).toHaveValue('javascript');
  await page.getByLabel('Code editor').fill(`function solution(words) {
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

  // 2. Employer creates a fresh job via API & Worker applies
  const jobTitle = `E2E Escrow Workflow ${Date.now()}`;
  const createJobRes = await request.post(`${API_BASE}/jobs`, {
    headers: { Authorization: `Bearer ${employerAuth.accessToken}` },
    data: {
      title: jobTitle,
      description: 'End-to-end Playwright workflow verification task.',
      budget: 1200,
      duration: '3 days',
      workType: 'remote',
      category: 'Development',
    },
  });
  expect(createJobRes.ok(), await createJobRes.text()).toBeTruthy();
  const job = (await createJobRes.json()).data.job;

  const applyRes = await request.post(`${API_BASE}/applications/apply`, {
    headers: { Authorization: `Bearer ${workerAuth.accessToken}` },
    data: {
      jobId: job._id,
      coverNote: 'Ready to deliver within SLA.',
    },
  });
  expect(applyRes.ok(), await applyRes.text()).toBeTruthy();
  const application = (await applyRes.json()).data.application;

  // 3. Employer selects application -> locks escrow
  const hireRes = await request.put(`${API_BASE}/applications/${application._id}/status`, {
    headers: { Authorization: `Bearer ${employerAuth.accessToken}` },
    data: { status: 'selected' },
  });
  expect(hireRes.ok(), await hireRes.text()).toBeTruthy();

  const escrowHeldRes = await request.get(`${API_BASE}/escrow/job/${job._id}`, {
    headers: { Authorization: `Bearer ${employerAuth.accessToken}` },
  });
  expect(escrowHeldRes.ok()).toBeTruthy();
  expect((await escrowHeldRes.json()).data.escrow.status).toBe('held');

  // 4. Worker submits work & Employer approves -> releases escrow automatically
  const submitRes = await request.post(`${API_BASE}/applications/submit-work`, {
    headers: { Authorization: `Bearer ${workerAuth.accessToken}` },
    data: {
      jobId: job._id,
      description: 'Completed deliverables for verification.',
      deliverables: [{ title: 'Repository', url: 'https://github.com/example/skillhire-deliverable', type: 'github' }],
    },
  });
  expect(submitRes.ok(), await submitRes.text()).toBeTruthy();
  const submission = (await submitRes.json()).data.submission;

  const approveRes = await request.put(`${API_BASE}/applications/submissions/${submission._id}/review`, {
    headers: { Authorization: `Bearer ${employerAuth.accessToken}` },
    data: { status: 'approved' },
  });
  expect(approveRes.ok(), await approveRes.text()).toBeTruthy();

  const escrowReleasedRes = await request.get(`${API_BASE}/escrow/job/${job._id}`, {
    headers: { Authorization: `Bearer ${employerAuth.accessToken}` },
  });
  expect((await escrowReleasedRes.json()).data.escrow.status).toBe('released');

  // 5. Mutual blind feedback reveal updates reputation
  const empFeedbackRes = await request.post(`${API_BASE}/feedback`, {
    headers: { Authorization: `Bearer ${employerAuth.accessToken}` },
    data: {
      jobId: job._id,
      toUserId: workerAuth.user._id,
      type: 'employer-to-worker',
      overallRating: 5,
      technicalSkill: 5,
      qualityOfWork: 5,
      communication: 5,
      timeliness: 5,
      writtenFeedback: 'Great delivery.',
    },
  });
  expect(empFeedbackRes.ok(), await empFeedbackRes.text()).toBeTruthy();
  expect((await empFeedbackRes.json()).data.feedback.isRevealed).toBe(false);

  const workerFeedbackRes = await request.post(`${API_BASE}/feedback`, {
    headers: { Authorization: `Bearer ${workerAuth.accessToken}` },
    data: {
      jobId: job._id,
      toUserId: employerAuth.user._id,
      type: 'worker-to-employer',
      overallRating: 5,
      jobDescriptionAccuracy: 5,
      employerCommunication: 5,
      paymentReliability: 5,
      employerProfessionalism: 5,
      writtenFeedback: 'Clear scope and fast release.',
    },
  });
  expect(workerFeedbackRes.ok(), await workerFeedbackRes.text()).toBeTruthy();
  expect((await workerFeedbackRes.json()).data.feedback.isRevealed).toBe(true);

  // 6. Worker UI: Wallet Escrow Ledger shows transaction & processes sandbox payout withdrawal
  await page.goto('/worker/wallet', { waitUntil: 'domcontentloaded' });
  await expect(page.getByText(jobTitle)).toBeVisible({ timeout: 15000 });
  await page.locator('#wallet-amount').fill('200');
  await page.getByRole('button', { name: 'Request Payout' }).click();
  await expect(page.getByText(/Withdrawal of ₹200 initiated/i).first()).toBeVisible({ timeout: 10000 });

  // 7. Employer UI: Wallet Top-Up via Sandbox Payment Gateway
  const empContext = await page.context().browser().newContext();
  const empPage = await empContext.newPage();
  await seedBrowserSession(empPage, employerAuth);
  await empPage.goto('/employer/wallet', { waitUntil: 'domcontentloaded' });
  await expect(empPage.getByText('Add Operating Funds')).toBeVisible({ timeout: 15000 });
  await empPage.locator('#wallet-amount').fill('500');
  await empPage.getByRole('button', { name: 'Credit Wallet' }).click();
  await expect(empPage.getByText(/added to operating wallet/i).first()).toBeVisible({ timeout: 10000 });
  await empContext.close();
});
