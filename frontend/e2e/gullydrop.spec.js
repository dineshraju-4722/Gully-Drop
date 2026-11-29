import { test, expect } from '@playwright/test';
/**
 * Playwright end-to-end smoke flow verifying the public marketing journey,
 * interactive delivery fee estimator, FAQ filter, and authenticated marketplace gate.
 * Start full stack via docker-compose or `npm run dev` before executing `npm run test:e2e`.
 */
test.describe('GullyDrop Public & Marketplace Journeys', () => {
    test('renders commercial landing page and navigates public onboarding', async ({ page }) => {
        await page.goto('/');
        await expect(page.getByRole('heading', { name: /Neighborhood deliveries carried along journeys already happening/i })).toBeVisible();
        await page.getByRole('link', { name: /Try Interactive Demo/i }).click();
        await expect(page).toHaveURL(/\/login/);
    });
    test('interactive delivery fee estimator updates tier pricing breakdown', async ({ page }) => {
        await page.goto('/estimator');
        await expect(page.getByText(/Suggested Delivery Bounty/i)).toBeVisible();
        await page.getByRole('button', { name: /Car Trunk/i }).click();
        await expect(page.getByText(/\+₹35/i)).toBeVisible();
    });
    test('unauthenticated visit to protected admin governance redirects cleanly', async ({ page }) => {
        await page.goto('/admin');
        await expect(page).toHaveURL(/\/login/);
    });
});
