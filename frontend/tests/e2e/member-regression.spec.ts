import { test, expect } from '@playwright/test';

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
  { path: '/member/profile', heading: /Consent|Masked|Profile/i },
  { path: '/member/privacy', heading: /DPDP|Privacy/i },
  { path: '/member/settings', heading: /Settings/i },
  { path: '/member/help', heading: /Help|Guide/i },
];

async function loginAs(page: import('@playwright/test').Page, username: string) {
  await page.goto('/login');
  await page.fill('#username', username);
  await page.fill('#password', 'SakhiDemo@2026!');
  await page.getByRole('button', { name: 'Sign In' }).click();
}

test.describe('Member PWA Modular Route & Shell Regression', () => {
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
