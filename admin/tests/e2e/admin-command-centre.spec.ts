import { test, expect } from '@playwright/test';

const DEMO_PASS = 'SakhiDemo@2026!';

const ADMIN_SECTION_ASSERTIONS: { path: string; heading: RegExp }[] = [
  { path: '/admin/geography', heading: /Geographical Hierarchy|Geography/i },
  { path: '/admin/organizations', heading: /Organization/i },
  { path: '/admin/members', heading: /Member/i },
  { path: '/admin/meetings', heading: /Meeting/i },
  { path: '/admin/savings', heading: /Savings/i },
  { path: '/admin/emi', heading: /EMI/i },
  { path: '/admin/bank-linkage', heading: /Bank Linkage/i },
  { path: '/admin/schemes', heading: /Scheme/i },
  { path: '/admin/businesses', heading: /Business|Enterprise/i },
  { path: '/admin/training', heading: /Training/i },
  { path: '/admin/field-staff', heading: /Field Staff/i },
  { path: '/admin/inspections', heading: /Inspection/i },
  { path: '/admin/grievances', heading: /Grievance/i },
  { path: '/admin/approvals', heading: /Approval/i },
  { path: '/admin/mis', heading: /MIS|Report/i },
  { path: '/admin/users', heading: /Users/i },
  { path: '/admin/settings', heading: /Settings/i },
];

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

test.describe('SakhiSetu Admin Command Centre Standalone E2E Suite', () => {
  test('Admin login security, role isolation, desktop responsive workflows & command centre sections', async ({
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

    // Non-admin user cannot log in to standalone Admin Command Centre
    await loginWithCredentials(page, 'member_lakshmi');
    await expect(page.getByRole('alert').getByText(/Administrator privileges/i)).toBeVisible();

    // Valid Super Admin login
    await loginWithCredentials(page, 'superadmin');
    await expect(page).toHaveURL(/\/admin/);
    await expect(page.getByRole('heading', { name: 'Administrative Command Centre' })).toBeVisible({
      timeout: 15000,
    });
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

    // Navigate across Admin views & verify DataTables + Headers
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

  test('renders all dynamically split Admin routes, NotificationBell, and UserMenu logout cleanly', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1366, height: 768 });
    await loginWithCredentials(page, 'superadmin');
    await expect(page).toHaveURL(/\/admin/);
    await expect(page.getByText('Administrative Command Centre')).toBeVisible({ timeout: 15000 });

    for (const section of ADMIN_SECTION_ASSERTIONS) {
      await page.goto(section.path);
      await expect(page.locator('main').getByText(section.heading).first()).toBeVisible({
        timeout: 15000,
      });
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - window.innerWidth,
      );
      expect(overflow).toBeLessThanOrEqual(2);
    }

    await page.getByRole('button', { name: 'Notifications' }).click();
    await expect(page.getByText('Mark all read')).toBeVisible();

    await page.getByRole('button', { name: /SUPER ADMIN/i }).click();
    await expect(page.getByText('Scope: STATE')).toBeVisible();
    await page.getByRole('menuitem', { name: /Log ?Out|Sign ?Out/i }).click();
    await expect(page).toHaveURL(/\/login/);
  });
});
