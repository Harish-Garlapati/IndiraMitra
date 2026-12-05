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

test.describe('SakhiSetu Mobile User App Security & Responsive Acceptance Suite', () => {
  test('Root mobile welcome excludes Admin/Swagger, login security & non-member boundary', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/');

    // Pure user mobile app must NOT expose Admin Command Centre or developer Swagger links
    await expect(page.getByText(/Admin Command Centre/i)).toHaveCount(0);
    await expect(page.getByText(/Swagger OpenAPI Docs/i)).toHaveCount(0);
    await expect(page.getByRole('link', { name: /Sign In/i })).toBeVisible();
    await assertNoHorizontalOverflow(page);

    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/login');

    // Public login must NOT expose demo credentials or admin console links
    await expect(page.getByText('SakhiDemo@2026!')).toHaveCount(0);
    await expect(page.getByText(/Admin Command Centre/i)).toHaveCount(0);

    // Show/hide password toggle works
    const pwdInput = page.locator('#password');
    await expect(pwdInput).toHaveAttribute('type', 'password');
    await page.getByRole('button', { name: 'Show password' }).click();
    await expect(pwdInput).toHaveAttribute('type', 'text');
    await page.getByRole('button', { name: 'Hide password' }).click();
    await expect(pwdInput).toHaveAttribute('type', 'password');

    // Invalid login shows accessible alert
    await page.getByRole('textbox', { name: /Username/i }).fill('member_lakshmi');
    await pwdInput.fill('WrongPassword99!');
    await page.getByRole('button', { name: 'Sign In' }).click();
    await expect(page.getByRole('alert').getByText(/Invalid username or password/i)).toBeVisible();

    // Admin account rejected cleanly on Member & Field mobile app
    await loginWithCredentials(page, 'superadmin');
    await expect(
      page.getByRole('alert').getByText(/SHG Members and Field Officers only/i),
    ).toBeVisible();
  });

  test('Mobile (360px, 390px) & Tablet (768px): Member PWA & Field Officer Mobile Shell', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await loginWithCredentials(page, 'member_lakshmi');
    await expect(page).toHaveURL(/\/member/);
    await expect(page.getByText("This Month's Payment Status")).toBeVisible();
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

    // Field Officer mobile app on 390px mobile
    await page.setViewportSize({ width: 390, height: 844 });
    await loginWithCredentials(page, 'field_officer1');
    await expect(page).toHaveURL(/\/field/);
    await expect(page.getByRole('navigation', { name: 'Field mobile navigation' })).toBeVisible();
    await expect(page.getByText('Offline-Capable Field Collection Entry')).toBeVisible();
    await assertNoHorizontalOverflow(page);

    await page.getByRole('button', { name: /Simulate Offline Mode/i }).click();
    await page.getByRole('button', { name: /Queue Offline Collection Entry/i }).click();
    await expect(page.getByText(/PENDING SYNC/i).first()).toBeVisible();
  });
});
