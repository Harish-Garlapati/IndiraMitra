import { test, expect } from '@playwright/test';

const DEMO_PASS = 'SakhiDemo@2026!';

async function loginWithCredentials(page: import('@playwright/test').Page, username: string) {
  await page.goto('/login');
  await page.getByRole('textbox', { name: /Username/i }).fill(username);
  await page.locator('#password').fill(DEMO_PASS);
  await page.getByRole('button', { name: 'Sign In' }).click();
}

async function assertNoHorizontalOverflow(page: import('@playwright/test').Page) {
  const overflow = await page.evaluate(() => {
    return document.documentElement.scrollWidth - window.innerWidth;
  });
  expect(overflow).toBeLessThanOrEqual(2);
}

test.describe('SakhiSetu UI Design System & Responsive Acceptance Suite', () => {
  test('Login screen security, show/hide password & Desktop Admin workflows (1440px, 1366px, 1920px, 1024px)', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/login');

    // Public login must NOT expose demo credentials
    await expect(page.getByText('SakhiDemo@2026!')).toHaveCount(0);

    // Show/hide password toggle works
    const pwdInput = page.locator('#password');
    await expect(pwdInput).toHaveAttribute('type', 'password');
    await page.getByRole('button', { name: 'Show password' }).click();
    await expect(pwdInput).toHaveAttribute('type', 'text');
    await page.getByRole('button', { name: 'Hide password' }).click();
    await expect(pwdInput).toHaveAttribute('type', 'password');

    // Invalid login shows accessible alert
    await page.getByRole('textbox', { name: /Username/i }).fill('superadmin');
    await pwdInput.fill('WrongPassword99!');
    await page.getByRole('button', { name: 'Sign In' }).click();
    await expect(page.getByRole('alert').getByText(/Invalid username or password/i)).toBeVisible();

    // Valid Super Admin login
    await loginWithCredentials(page, 'superadmin');
    await expect(page).toHaveURL(/\/admin/);
    await expect(page.getByRole('heading', { name: 'Administrative Command Centre' })).toBeVisible();
    await assertNoHorizontalOverflow(page);

    // Check 1920px, 1366px, 1024px desktop & laptop viewports
    for (const vp of [
      { width: 1920, height: 1080 },
      { width: 1366, height: 768 },
      { width: 1024, height: 768 },
    ]) {
      await page.setViewportSize(vp);
      await assertNoHorizontalOverflow(page);
    }

    await page.setViewportSize({ width: 1440, height: 900 });

    // Cascading Geography Filter
    await page.getByLabel('Filter by District').selectOption({ label: 'Warangal (Demo)' });
    await expect(page.getByLabel('Filter by Mandal')).toBeEnabled();

    // Navigate across Admin sections & verify standardized DataTables + Headers
    await page.getByRole('link', { name: 'SHG Registry' }).click();
    await expect(page).toHaveURL(/\/admin\/shgs/);
    await expect(page.getByText('Sneha Mahila Sangham (Demo)')).toBeVisible();
    await assertNoHorizontalOverflow(page);

    await page.getByRole('link', { name: 'Loan Management' }).click();
    await expect(page.getByRole('heading', { name: 'Loan Accounts Portfolio' })).toBeVisible();
    await assertNoHorizontalOverflow(page);

    await page.getByRole('link', { name: 'Payments & Recon' }).click();
    await expect(page.getByRole('heading', { name: 'Payments & Reconciliation Engine' })).toBeVisible();

    await page.getByRole('link', { name: 'Integrations' }).click();
    await expect(page.getByText('SERP Telangana Portal Adapter')).toBeVisible();

    await page.getByRole('link', { name: 'Audit Logs' }).click();
    await expect(page.getByRole('heading', { name: 'Immutable Audit Trail' })).toBeVisible();

    // Language switch English -> Telugu -> English
    await page.getByRole('button', { name: 'Switch Language' }).click();
    await expect(page.getByText('సఖిసేతు')).toBeVisible();
    await page.getByRole('button', { name: 'Switch Language' }).click();
  });

  test('Mobile (360px, 390px) & Tablet (768px): Member PWA & Field Officer Workspace', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await loginWithCredentials(page, 'member_lakshmi');
    await expect(page).toHaveURL(/\/member/);
    await expect(page.getByText('Accumulated Savings')).toBeVisible();
    await assertNoHorizontalOverflow(page);

    // Test 360px smallest mobile & 768px tablet
    await page.setViewportSize({ width: 360, height: 740 });
    await assertNoHorizontalOverflow(page);

    await page
      .getByRole('navigation', { name: 'Mobile bottom navigation' })
      .getByRole('link', { name: 'Savings' })
      .click();
    await expect(page).toHaveURL(/\/member\/savings/);
    await expect(page.getByRole('heading', { name: 'Digital Savings Passbook' })).toBeVisible();
    await assertNoHorizontalOverflow(page);

    await page.setViewportSize({ width: 768, height: 1024 });
    await assertNoHorizontalOverflow(page);

    // Field Officer workspace on 390px mobile
    await page.setViewportSize({ width: 390, height: 844 });
    await loginWithCredentials(page, 'field_officer1');
    await expect(page).toHaveURL(/\/field/);
    await expect(page.getByText('Offline-Capable Field Collection Entry')).toBeVisible();
    await assertNoHorizontalOverflow(page);

    await page.getByRole('button', { name: /Simulate Offline Mode/i }).click();
    await page.getByRole('button', { name: /Queue Offline Collection Entry/i }).click();
    await expect(page.getByText(/PENDING SYNC/i).first()).toBeVisible();
  });
});
