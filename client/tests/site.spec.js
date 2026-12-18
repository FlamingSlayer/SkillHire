import { test, expect } from '@playwright/test';

const workerRoutes = [
  '/worker/dashboard','/worker/profile','/worker/skills','/worker/assessments','/worker/jobs',
  '/worker/applications','/worker/active-jobs','/worker/completed-jobs','/worker/proof-of-work',
  '/worker/portfolio','/worker/analytics','/worker/bookmarks','/worker/skill-gap','/worker/code-challenges',
  '/worker/wallet','/worker/chat','/worker/notifications','/worker/leaderboard','/worker/disputes'
];
const employerRoutes = [
  '/employer/dashboard','/employer/profile','/employer/post-job','/employer/my-jobs',
  '/employer/applications','/employer/active-projects','/employer/recommended-workers',
  '/employer/wallet','/employer/analytics','/employer/chat','/employer/notifications',
  '/employer/leaderboard','/employer/disputes'
];
const adminRoutes = [
  '/admin/dashboard','/admin/users','/admin/jobs','/admin/skills','/admin/assessments',
  '/admin/reports','/admin/disputes','/admin/notifications','/admin/leaderboard'
];

async function login(page, request, email, password) {
  const response = await request.post('http://127.0.0.1:5000/api/auth/login', {
    data: { email, password },
  });
  expect(response.ok(), await response.text()).toBeTruthy();
  const { accessToken, refreshToken, user } = (await response.json()).data;
  await page.addInitScript(({ accessToken, refreshToken, user }) => {
    localStorage.setItem('accessToken', accessToken);
    localStorage.setItem('refreshToken', refreshToken);
    localStorage.setItem('user', JSON.stringify(user));
  }, { accessToken, refreshToken, user });
}

async function exerciseRoutes(page, routes) {
  const findings = [];
  await page.goto(routes[0], { waitUntil: 'domcontentloaded', timeout: 30000 });

  for (const route of routes) {
    const errors = [];
    const onError = message => {
      if (message.type() === 'error') errors.push(message.text());
    };
    const onPageError = err => {
      errors.push(`PAGEERROR: ${err.message}`);
    };
    page.on('console', onError);
    page.on('pageerror', onPageError);
    if (new URL(page.url()).pathname !== route) {
      await page.evaluate(path => {
        window.history.pushState({}, '', path);
        window.dispatchEvent(new PopStateEvent('popstate'));
      }, route);
    }
    await page.waitForTimeout(500);
    page.off('console', onError);
    page.off('pageerror', onPageError);

    const bodyText = (await page.locator('body').innerText()).trim();
    const redirectedToRoot = new URL(page.url()).pathname === '/';
    const isBlankScreen = bodyText.length < 20;
    const hasFatalError = /Application error|Something went wrong|Cannot (read|find)|Internal Server Error/i.test(bodyText);
    const consoleErrors = errors.filter(text => !text.includes('favicon') && !text.includes('Failed to load resource'));

    if (redirectedToRoot || isBlankScreen || hasFatalError || consoleErrors.length) {
      findings.push({ route, redirectedToRoot, isBlankScreen, hasFatalError, consoleErrors });
    }
  }
  return findings;
}

test('landing page, navigation, and invalid login validation', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByText('SkillHire', { exact: true }).first()).toBeVisible();

  const themeToggle = page.locator('header button[aria-label^="Switch to"]');
  const initialTheme = await themeToggle.getAttribute('aria-pressed');
  await themeToggle.click();
  await expect(themeToggle).toHaveAttribute('aria-pressed', initialTheme === 'true' ? 'false' : 'true');

  const cookieBanner = page.getByRole('region', { name: 'Cookie preferences' });
  if (await cookieBanner.isVisible()) {
    await cookieBanner.getByRole('button', { name: 'Essential only' }).click();
    await expect(cookieBanner).toBeHidden();
  }

  await page.setViewportSize({ width: 390, height: 844 });
  await page.getByRole('button', { name: 'Open navigation menu' }).click();
  await page.locator('header').getByRole('link', { name: 'Terms and Conditions' }).click();
  await expect(page).toHaveURL(/\/terms$/);
  await page.setViewportSize({ width: 1280, height: 800 });

  await page.goto('/');
  await page.getByRole('link', { name: 'Sign in' }).first().click();
  await expect(page).toHaveURL(/\/login$/);

  await page.locator('form').getByRole('button', { name: 'Sign in', exact: true }).click();
  await expect(page.getByText('Please enter a valid email address.')).toBeVisible();

  await page.getByLabel('Email').fill('wrong@example.com');
  await page.locator('#password').fill('wrongpassword');
  await page.locator('form').getByRole('button', { name: 'Sign in', exact: true }).click();
  await expect(page.getByRole('alert')).toBeVisible({ timeout: 10000 });

  await page.getByLabel('Email').fill('priya@example.com');
  await page.locator('#password').fill('password123');
  await page.locator('form').getByRole('button', { name: 'Sign in', exact: true }).click();
  await expect(page).toHaveURL(/\/worker\/dashboard$/, { timeout: 15000 });
});

test('worker role routes and actions', async ({ page, request }) => {
  await login(page, request, 'priya@example.com', 'password123');
  const findings = await exerciseRoutes(page, workerRoutes);
  expect(findings, JSON.stringify(findings, null, 2)).toEqual([]);
});

test('employer role routes and actions', async ({ page, request }) => {
  await login(page, request, 'abc@example.com', 'password123');
  const findings = await exerciseRoutes(page, employerRoutes);
  expect(findings, JSON.stringify(findings, null, 2)).toEqual([]);
});

test('admin role routes and actions', async ({ page, request }) => {
  await login(page, request, 'admin@hiringplatform.com', 'admin123');
  const findings = await exerciseRoutes(page, adminRoutes);
  expect(findings, JSON.stringify(findings, null, 2)).toEqual([]);
});
