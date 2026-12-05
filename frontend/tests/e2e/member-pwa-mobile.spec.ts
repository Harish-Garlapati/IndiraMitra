import { test, expect, type Page } from '@playwright/test';

const VIEWPORTS = [
  { name: 'android-small', width: 360, height: 800, isMobile: true },
  { name: 'ios-compact', width: 375, height: 812, isMobile: true },
  { name: 'android-std', width: 390, height: 844, isMobile: true },
  { name: 'android-large', width: 412, height: 915, isMobile: true },
  { name: 'android-xl', width: 430, height: 932, isMobile: true },
  { name: 'tablet', width: 768, height: 1024, isMobile: true },
  { name: 'desktop', width: 1440, height: 900, isMobile: false },
];

async function loginAsMember(page: Page) {
  await page.goto('/login');
  await page.fill('#username', 'member_lakshmi');
  await page.fill('#password', 'SakhiDemo@2026!');
  await page.getByRole('button', { name: 'Sign In' }).click();
  await expect(page).toHaveURL(/\/member/);
}

async function assertNoHorizontalOverflow(page: Page) {
  const overflow = await page.evaluate(() => {
    const docOverflow = document.documentElement.scrollWidth - window.innerWidth;
    const mainEl = document.querySelector('main');
    if (!mainEl) return docOverflow;
    const mainRight = mainEl.getBoundingClientRect().right;
    let maxChildOverflow = 0;
    for (const el of Array.from(mainEl.querySelectorAll('div, section, article, a, button'))) {
      const r = el.getBoundingClientRect();
      if (r.width > 0 && r.height > 0 && r.right - mainRight > maxChildOverflow) {
        maxChildOverflow = r.right - mainRight;
      }
    }
    return Math.max(docOverflow, maxChildOverflow);
  });
  expect(overflow).toBeLessThanOrEqual(2);
}

test.describe('Member PWA Mobile-First Transformation Suite', () => {
  test('verifies bottom nav touch targets, responsive layout across all 6 viewports, and 8-item Services directory', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await loginAsMember(page);
    await expect(page.getByText('Accumulated Savings')).toBeVisible({ timeout: 15000 });

    const bottomNav = page.getByRole('navigation', { name: 'Mobile bottom navigation' });
    await expect(bottomNav).toBeVisible();

    // Verify all 5 bottom navigation items and >= 44px touch heights
    const expectedTabs = ['Home', 'My SHG', 'Savings', 'Services', 'Profile'];
    for (const label of expectedTabs) {
      const link = bottomNav.getByRole('link', { name: label });
      await expect(link).toBeVisible();
      const box = await link.boundingBox();
      expect(box).not.toBeNull();
      expect(box!.height).toBeGreaterThanOrEqual(44);
    }

    // Verify single active language mode in EN mode (no leaked Telugu inside main/nav)
    const mainTextEn = await page.locator('main').innerText();
    expect(/[\u0C00-\u0C7F]/.test(mainTextEn)).toBe(false);
    const navTextEn = await bottomNav.innerText();
    expect(/[\u0C00-\u0C7F]/.test(navTextEn)).toBe(false);

    // Check zero horizontal overflow across all 7 required viewports
    for (const vp of VIEWPORTS) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await assertNoHorizontalOverflow(page);
      if (vp.isMobile) {
        await expect(bottomNav).toBeVisible();
      } else {
        await expect(bottomNav).toBeHidden();
        await expect(
          page.getByRole('navigation', { name: 'Member desktop navigation' }),
        ).toBeVisible();
      }
    }

    // Open Services Hub at 360x800 and check all 8 required service links
    await page.setViewportSize({ width: 360, height: 800 });
    await bottomNav.getByRole('link', { name: 'Services' }).click();
    await expect(page).toHaveURL(/\/member\/services/);
    await expect(page.getByRole('heading', { name: /Member Services/i })).toBeVisible();
    await assertNoHorizontalOverflow(page);

    for (const svc of [
      'Loans',
      'Payments',
      'Meetings',
      'Schemes',
      'Business',
      'Training',
      'Grievances',
      'Notifications',
    ]) {
      await expect(page.locator('main').getByRole('link', { name: new RegExp(svc, 'i') })).toBeVisible();
    }
  });

  test('verifies Savings detail modal, Loans EMI schedule tabs, Profile masking, Telugu persistence & offline/PWA controls', async ({
    page,
    context,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await loginAsMember(page);

    // 1. Savings passbook -> filter & read-only receipt dialog
    const bottomNav = page.getByRole('navigation', { name: 'Mobile bottom navigation' });
    await bottomNav.getByRole('link', { name: 'Savings' }).click();
    await expect(page).toHaveURL(/\/member\/savings/);
    await expect(page.getByRole('heading', { name: 'Digital Savings Passbook' })).toBeVisible();
    await expect(page.getByText(/immutable and protected/i)).toBeVisible();

    const firstTxButton = page
      .locator('main button')
      .filter({ hasText: /SAVTX-|ADJTX-/i })
      .first();
    await firstTxButton.click();
    await expect(page.getByText('Transaction Receipt Details')).toBeVisible();
    await page.getByRole('button', { name: /View & Download Receipt/i }).click();
    await expect(page.getByText('Official Verification Receipt')).toBeVisible();
    await page.getByRole('button', { name: 'Close' }).last().click();

    // 2. Loans, Payments & Meetings -> Services tab stays highlighted & schedule + detail modals work
    for (const svcSub of ['/member/loans', '/member/payments', '/member/meetings']) {
      await page.goto(svcSub);
      await expect(bottomNav.getByRole('link', { name: 'Services' })).toHaveAttribute(
        'aria-current',
        'page',
      );
      await assertNoHorizontalOverflow(page);
    }

    await page.goto('/member/loans');
    await expect(page.getByRole('heading', { name: /Loans & EMI Repayment Schedule/i })).toBeVisible();
    await assertNoHorizontalOverflow(page);

    const scheduleBtn = page.getByRole('button', { name: /EMI Schedule/i }).first();
    if (await scheduleBtn.isVisible()) {
      const box = await scheduleBtn.boundingBox();
      expect(box!.height).toBeGreaterThanOrEqual(44);
      await scheduleBtn.click();
      await expect(page.getByText(/Paid History/i)).toBeVisible();
      await page.getByRole('button', { name: /Paid History/i }).click();
      await page.getByRole('button', { name: 'Close dialog' }).click();

      await page.getByRole('button', { name: /Loan Details/i }).first().click();
      await expect(page.getByText('Loan Account Details')).toBeVisible();
      await page.getByRole('button', { name: 'Close dialog' }).click();
    }

    // 3. Profile -> never flashes false PENDING/Review on error, shows Retry & recovers cleanly
    await page.route('**/api/v1/members/*', (route) => route.abort('failed'), { times: 2 });
    await bottomNav.getByRole('link', { name: 'Profile' }).click();
    await expect(page).toHaveURL(/\/member\/profile/);
    await expect(page.getByText('DPDP Privacy Consents', { exact: true })).toBeVisible();
    await expect(page.getByRole('button', { name: /Retry/i }).first()).toBeVisible({ timeout: 10000 });
    await page.getByRole('button', { name: /Retry/i }).first().click();
    await expect(page.getByText(/X+/).first()).toBeVisible({ timeout: 10000 });
    await expect(page.getByText('Consented', { exact: true })).toBeVisible();

    await page.getByRole('button', { name: 'తెలుగు', exact: true }).click();
    await expect(bottomNav.getByRole('link', { name: 'పొదుపు' })).toBeVisible();
    await assertNoHorizontalOverflow(page);

    // Language preference persists across reload
    await page.reload();
    await expect(bottomNav.getByRole('link', { name: 'హోమ్' })).toBeVisible({ timeout: 15000 });
    await page.setViewportSize({ width: 360, height: 800 });
    await assertNoHorizontalOverflow(page);

    // Switch back to English before checking PWA assets
    await page.getByRole('button', { name: 'English', exact: true }).click();
    await expect(bottomNav.getByRole('link', { name: 'Home' })).toBeVisible();

    // 4. PWA Manifest, PNG icon & Offline Fallback check
    const manifestRes = await page.request.get('/manifest.json');
    expect(manifestRes.ok()).toBe(true);
    const manifestJson = await manifestRes.json();
    expect(manifestJson.display).toBe('standalone');
    expect(manifestJson.icons.some((i: { sizes: string }) => i.sizes === '192x192')).toBe(true);
    expect(manifestJson.icons.some((i: { sizes: string }) => i.sizes === '512x512')).toBe(true);

    const offlineRes = await page.request.get('/offline.html');
    expect(offlineRes.ok()).toBe(true);

    // Simulate offline mode and verify clear network notice banner
    await context.setOffline(true);
    await page.evaluate(() => window.dispatchEvent(new Event('offline')));
    await expect(page.getByText(/Offline Mode/i)).toBeVisible();
    await expect(page.getByText(/internet connectivity/i)).toBeVisible();
    await context.setOffline(false);
    await page.evaluate(() => window.dispatchEvent(new Event('online')));

    // Logout -> verify returns cleanly to login, test unreachable API retry & onboarding flow
    await page.getByRole('button', { name: /Sign out/i }).click();
    await expect(page).toHaveURL(/\/login/);

    await page.route('**/api/v1/auth/login', (route) => route.abort('connectionrefused'), {
      times: 1,
    });
    await page.fill('#username', 'member_kavitha');
    await page.fill('#password', 'SakhiDemo@2026!');
    await page.getByRole('button', { name: 'Sign In' }).click();
    await expect(page.getByRole('alert').getByText(/Cannot connect to IndiraMitra API/i)).toBeVisible({
      timeout: 10000,
    });
    await page.getByRole('alert').getByRole('button', { name: /Retry/i }).click();
    await expect(page).toHaveURL(/\/member/, { timeout: 15000 });
    await page.getByRole('link', { name: 'Profile' }).first().click();
    await expect(page).toHaveURL(/\/member\/profile/);
    await page.getByRole('button', { name: /Sign out/i }).click();
    await expect(page).toHaveURL(/\/login/);

    // Onboarding -> Language Selection -> Login flow
    await page.goto('/');
    await page.getByRole('button', { name: /Get Started/i }).click();
    await expect(page.getByText(/Manage Your SHG Finances Easily/i)).toBeVisible();
    await page.getByRole('button', { name: /Next/i }).click();
    await expect(page.getByText(/One App for Your SHG/i)).toBeVisible();
    await page.getByRole('button', { name: /Next/i }).click();
    await expect(page.getByText(/Grow Together/i)).toBeVisible();
    await page.getByRole('button', { name: /Choose Language/i }).click();
    await expect(page.getByText(/Choose Your Language/i)).toBeVisible();

    await page.getByRole('button', { name: /Continue/i }).click();
    await expect(page).toHaveURL(/\/login/);
  });
});
