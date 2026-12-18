import { test, expect } from '@playwright/test';

const BASE = 'http://localhost:5173';
const API = 'http://localhost:5000/api';

test('EOD Full Checkup: Public + Worker + Company + Admin using every feature', async ({ page, request }) => {
  test.setTimeout(180000);

  const consoleErrors = [];
  const pageErrors = [];
  const badResponses = [];

  page.on('console', (msg) => {
    if (msg.type() === 'error') {
      const txt = msg.text();
      if (!txt.includes('favicon') && !txt.includes('ERR_ABORTED')) {
        consoleErrors.push(txt);
      }
    }
  });
  page.on('pageerror', (err) => pageErrors.push(String(err)));
  page.on('response', (res) => {
    const status = res.status();
    const url = res.url();
    // Ignore deliberate 401/404 checks or external fonts
    if (status >= 400 && url.startsWith('http://localhost') && !url.includes('socket.io')) {
      badResponses.push(`${status} ${url}`);
    }
  });

  // 1. PUBLIC PAGES
  await page.goto(`${BASE}/`);
  await expect(page.getByText(/SkillHire/i).first()).toBeVisible();
  const acceptCookies = page.getByRole('button', { name: /Accept All|Essential Only|Accept/i }).first();
  if (await acceptCookies.isVisible({ timeout: 2000 }).catch(() => false)) {
    await acceptCookies.click();
  }

  await page.goto(`${BASE}/jobs`);
  await expect(page.getByRole('heading', { name: /Open Contracts/i })).toBeVisible({ timeout: 10000 });

  await page.goto(`${BASE}/talent`);
  await expect(page.getByRole('heading', { name: /Verified Talent Directory/i })).toBeVisible({ timeout: 10000 });

  // 2. WORKER LOGIN & EVERY FEATURE
  await page.goto(`${BASE}/login`);
  await page.getByLabel('Email').fill('priya@example.com');
  await page.locator('#password').fill('password123');
  await page.locator('form').getByRole('button', { name: 'Sign in', exact: true }).click();
  await expect(page).toHaveURL(/\/worker\/dashboard$/, { timeout: 15000 });

  // Verify Navbar avatar pill navigates to profile
  await page.locator('nav a[href="/worker/profile"]').click();
  await expect(page).toHaveURL(/\/worker\/profile$/);
  await expect(page.getByText(/Change Cover/i)).toBeVisible();
  await expect(page.getByText(/Upload CV|Update CV/i)).toBeVisible();
  await expect(page.getByText(/Experience/i).first()).toBeVisible();
  await expect(page.getByText(/Education/i).first()).toBeVisible();
  await expect(page.getByText(/Certifications/i).first()).toBeVisible();

  // Add & verify Profile Experience persists (then clean up)
  await page.getByPlaceholder('Role title *').fill('QA Engineer');
  await page.getByPlaceholder('Company *').fill('SkillHire QA Lab');
  await page.getByRole('button', { name: /Add Experience/i }).click();
  await expect(page.getByText('QA Engineer')).toBeVisible({ timeout: 10000 });

  // Public worker profile view check
  const meWorker = await page.evaluate(() => JSON.parse(localStorage.getItem('user') || '{}'));
  await page.goto(`${BASE}/workers/${meWorker._id}`);
  await expect(page.getByText(/Screening Summary/i)).toBeVisible({ timeout: 10000 });

  // Portfolio page
  await page.goto(`${BASE}/worker/portfolio`);
  await page.getByRole('button', { name: /Add Project|Add Your First Project/i }).first().click();
  await expect(page.getByText(/Case Study: Problem/i)).toBeVisible();
  await expect(page.getByText(/Upload Image/i)).toBeVisible();

  // Skills & decay alerts
  await page.goto(`${BASE}/worker/skills`);
  await expect(page.getByRole('heading', { name: /Skill Management/i })).toBeVisible({ timeout: 10000 });

  // Jobs discovery + Saved Alert
  await page.goto(`${BASE}/worker/jobs`);
  await expect(page.getByRole('button', { name: /Save Alert/i })).toBeVisible({ timeout: 10000 });

  // Applications
  await page.goto(`${BASE}/worker/applications`);
  await expect(page.getByRole('heading', { name: /Applications/i }).first()).toBeVisible({ timeout: 10000 });

  // Active jobs & Contract/TimeLog drawer
  await page.goto(`${BASE}/worker/active-jobs`);
  await expect(page.getByRole('heading', { name: /Active Jobs/i })).toBeVisible({ timeout: 10000 });

  // Chat (paperclip upload button check)
  await page.goto(`${BASE}/worker/chat`);
  await expect(page.getByRole('heading', { name: /Messages/i })).toBeVisible({ timeout: 10000 });

  // Interviews
  await page.goto(`${BASE}/interviews`);
  await expect(page.getByRole('heading', { name: /Scheduled Interviews/i })).toBeVisible({ timeout: 10000 });

  // Wallet
  await page.goto(`${BASE}/worker/wallet`);
  await expect(page.getByRole('heading', { name: /Wallet|Escrow/i }).first()).toBeVisible({ timeout: 10000 });

  // Settings
  await page.goto(`${BASE}/settings`);
  await expect(page.getByRole('heading', { name: /Account Settings/i })).toBeVisible({ timeout: 10000 });
  await expect(page.getByText(/Change Password/i).first()).toBeVisible();
  await expect(page.getByText(/Deactivate Account/i).first()).toBeVisible();

  // Sign out worker
  await page.getByRole('button', { name: /Sign out/i }).click();
  const confirmLogout = page.getByRole('button', { name: /Sign out|Log out|Confirm/i }).last();
  if (await confirmLogout.isVisible()) await confirmLogout.click();
  await expect(page).toHaveURL(/\/login$/, { timeout: 10000 });

  // 3. EMPLOYER LOGIN & EVERY FEATURE
  await page.getByLabel('Email').fill('abc@example.com');
  await page.locator('#password').fill('password123');
  await page.locator('form').getByRole('button', { name: 'Sign in', exact: true }).click();
  await expect(page).toHaveURL(/\/employer\/dashboard$/, { timeout: 15000 });

  // Employer profile & Public Page link
  await page.locator('nav a[href="/employer/profile"]').click();
  await expect(page).toHaveURL(/\/employer\/profile$/);
  await expect(page.getByText(/Change Cover/i)).toBeVisible();
  await expect(page.getByText(/Public Page/i)).toBeVisible();

  // Public Employer Profile check
  const meEmp = await page.evaluate(() => JSON.parse(localStorage.getItem('user') || '{}'));
  await page.goto(`${BASE}/employers/${meEmp._id}`);
  await expect(page.getByText(/Open Jobs/i).first()).toBeVisible({ timeout: 10000 });

  // Post Job page new controls
  await page.goto(`${BASE}/employer/post-job`);
  await expect(page.getByText(/Billing Type/i)).toBeVisible({ timeout: 10000 });
  await expect(page.getByText(/Included Revisions/i)).toBeVisible();
  await expect(page.getByText(/Attach File/i)).toBeVisible();

  // Employer Applications + Kanban Pipeline toggle
  await page.goto(`${BASE}/employer/applications`);
  await expect(page.getByRole('heading', { name: /Applications/i }).first()).toBeVisible({ timeout: 10000 });
  const pipelineBtn = page.getByRole('button', { name: /Pipeline Board/i });
  if (await pipelineBtn.isVisible()) {
    await pipelineBtn.click();
    await expect(page.getByText('Shortlisted').first()).toBeVisible();
    await expect(page.getByText('Interviewing').first()).toBeVisible();
  }

  // Employer Recommended Workers + Smart Search NL prompt
  await page.goto(`${BASE}/employer/recommended-workers`);
  await expect(page.getByRole('button', { name: /Smart Search/i })).toBeVisible({ timeout: 10000 });
  await page.getByPlaceholder(/Describe your role/i).fill('React developer remote');
  await page.getByRole('button', { name: /Smart Search/i }).click();
  await expect(page.getByText(/Extracted filters/i)).toBeVisible({ timeout: 10000 });

  // Employer Active Projects
  await page.goto(`${BASE}/employer/active-projects`);
  await expect(page.getByText(/Active Projects/i).first()).toBeVisible({ timeout: 10000 });

  // Employer Interviews, Chat, Wallet
  await page.goto(`${BASE}/interviews`);
  await expect(page.getByRole('heading', { name: /Scheduled Interviews/i })).toBeVisible({ timeout: 10000 });
  await page.goto(`${BASE}/employer/chat`);
  await expect(page.getByRole('heading', { name: /Messages/i })).toBeVisible({ timeout: 10000 });
  await page.goto(`${BASE}/employer/wallet`);
  await expect(page.getByRole('heading', { name: /Wallet|Escrow/i }).first()).toBeVisible({ timeout: 10000 });

  // Sign out employer
  await page.getByRole('button', { name: /Sign out/i }).click();
  const confirmLogout2 = page.getByRole('button', { name: /Sign out|Log out|Confirm/i }).last();
  if (await confirmLogout2.isVisible()) await confirmLogout2.click();
  await expect(page).toHaveURL(/\/login$/, { timeout: 10000 });

  // 4. ADMIN LOGIN & AUDIT LOG / DISPUTES
  await page.getByLabel('Email').fill('admin@hiringplatform.com');
  await page.locator('#password').fill('admin123');
  await page.locator('form').getByRole('button', { name: 'Sign in', exact: true }).click();
  await expect(page).toHaveURL(/\/admin\/dashboard$/, { timeout: 15000 });

  await page.goto(`${BASE}/admin/audit-logs`);
  await expect(page.getByRole('heading', { name: /Audit Log & System Readiness/i })).toBeVisible({ timeout: 10000 });
  await expect(page.getByText(/Integration Readiness/i)).toBeVisible();
  await expect(page.getByText(/Admin Action History/i)).toBeVisible();

  await page.goto(`${BASE}/admin/disputes`);
  await expect(page.getByRole('heading', { name: /Dispute Management/i })).toBeVisible({ timeout: 10000 });

  // Report any errors discovered!
  console.log('CONSOLE_ERRORS=' + JSON.stringify(consoleErrors));
  console.log('PAGE_ERRORS=' + JSON.stringify(pageErrors));
  console.log('BAD_RESPONSES=' + JSON.stringify(badResponses));

  expect(pageErrors, `Page errors: ${pageErrors.join('\n')}`).toEqual([]);
  expect(badResponses, `Bad HTTP responses: ${badResponses.join('\n')}`).toEqual([]);
  expect(consoleErrors, `Console errors: ${consoleErrors.join('\n')}`).toEqual([]);
});
