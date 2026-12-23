import { test, expect } from '@playwright/test';

test('accessing admin jobs without login redirects to admin login', async ({ page }) => {
  // Access a protected admin route
  await page.goto('/admin/jobs');

  // Verify that it redirects to the admin login page
  await expect(page).toHaveURL(/\/admin\/login/);
});

test('accessing admin login directly does not redirect', async ({ page }) => {
  await page.goto('/admin/login');
  await expect(page).toHaveURL(/\/admin\/login/);
});

test('accessing admin forgot-password directly does not redirect', async ({ page }) => {
  await page.goto('/admin/forgot-password');
  await expect(page).toHaveURL(/\/admin\/forgot-password/);
});

test('accessing admin dashboard without login redirects to admin login', async ({ page }) => {
  // Access a protected admin route
  await page.goto('/admin/dashboard');

  // Verify that it redirects to the admin login page
  await expect(page).toHaveURL(/\/admin\/login/);
});
