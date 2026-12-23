import { test, expect } from '@playwright/test';

test('For Reviewers page loads with correct headlines and brand elements', async ({ page }) => {
  // Go to /reviewers
  await page.goto('/reviewers');

  // Verify header navigation and Sieve logo exist
  await expect(page.locator('header')).toBeVisible();

  // Verify the Hero headline is visible and matches July 2026 spec
  const heroHeading = page.locator('h1:has-text("Your Judgment Helps")');
  await expect(heroHeading).toBeVisible();
  await expect(heroHeading).toContainText("Set the Standard.");

  // Verify the product design alert section is visible
  const alertHeader = page.locator('h4:has-text("Product Design Requirements & Status")');
  await expect(alertHeader).toBeVisible();

  // Verify the first section matches spec
  const section1Heading = page.locator('h3:has-text("The Role That Makes the System Work")');
  await expect(section1Heading).toBeVisible();

  // Verify Section 5 standards exists
  const section5Heading = page.locator('h3:has-text("What Sieve Expects From Reviewers")');
  await expect(section5Heading).toBeVisible();

  // Verify link to Code of Conduct is visible
  const cocLink = page.locator('a:has-text("Read Code of Conduct")');
  await expect(cocLink).toBeVisible();
});

test('Reviewer Code of Conduct page loads and displays core components', async ({ page }) => {
  // Go to /reviewer-code-of-conduct
  await page.goto('/reviewer-code-of-conduct');

  // Verify main heading
  const mainHeading = page.locator('h1:has-text("Reviewer Code of Conduct")');
  await expect(mainHeading).toBeVisible();

  // Verify Confidentiality, Conflict, Recusal, Data-Use and Consequences are visible
  await expect(page.locator('h3:has-text("Confidentiality Agreement")')).toBeVisible();
  await expect(page.locator('h3:has-text("Conflict Disclosure Procedure")')).toBeVisible();
  await expect(page.locator('h3:has-text("Recusal Procedure")')).toBeVisible();
  await expect(page.locator('h3:has-text("Data-Use Notice")')).toBeVisible();
  await expect(page.locator('h3:has-text("Consequences for Misconduct")')).toBeVisible();
});
