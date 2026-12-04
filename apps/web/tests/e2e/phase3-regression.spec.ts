import { test, expect } from '@playwright/test';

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

const MEMBER_SECTION_ASSERTIONS: { path: string; heading: RegExp }[] = [
  { path: '/member/shg', heading: /SHG|Sangham/i },
  { path: '/member/services', heading: /Services/i },
  { path: '/member/loans', heading: /Loan/i },
  { path: '/member/payments', heading: /Payment/i },
  { path: '/member/meetings', heading: /Meeting/i },
  { path: '/member/schemes', heading: /Scheme/i },
  { path: '/member/business', heading: /Business/i },
  { path: '/member/training', heading: /Training/i },
  { path: '/member/grievances', heading: /Grievance/i },
  { path: '/member/notifications', heading: /Notification/i },
  { path: '/member/profile', heading: /Profile|Consent/i },
];

async function loginAs(page: import('@playwright/test').Page, username: string) {
  await page.goto('/login');
  await page.fill('#username', username);
  await page.fill('#password', 'SakhiDemo@2026!');
  await page.getByRole('button', { name: 'Sign In' }).click();
}

test.describe('Phase 3 Modular Route & Shell Regression', () => {
  test('renders all dynamically split Admin views, NotificationBell, and UserMenu logout cleanly', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1366, height: 768 });
    await loginAs(page, 'superadmin');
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

  test('renders all dynamically split Member sections on mobile viewport without overflow', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await loginAs(page, 'member_lakshmi');
    await expect(page).toHaveURL(/\/member/);
    await expect(page.getByText('Accumulated Savings')).toBeVisible({ timeout: 15000 });

    for (const section of MEMBER_SECTION_ASSERTIONS) {
      await page.goto(section.path);
      await expect(page.locator('main').getByText(section.heading).first()).toBeVisible({
        timeout: 15000,
      });
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - window.innerWidth,
      );
      expect(overflow).toBeLessThanOrEqual(2);
    }
  });
});
