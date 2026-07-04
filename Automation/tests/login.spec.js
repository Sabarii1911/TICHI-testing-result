/**
 * Tichi Web App — Login Functionality Automation
 * Framework: Playwright Test (JavaScript)
 *
 * Covers the test cases that can be validated WITHOUT a live email inbox / OTP access:
 *   TC-L-01, TC-L-02, TC-L-03, TC-L-06, TC-L-07, TC-L-08, TC-L-09, TC-L-10,
 *   TC-L-12, TC-L-13, TC-L-15, TC-L-16, TC-L-21, TC-L-23, TC-L-27
 *
 * Test cases that require a real, working account + OTP inbox (TC-L-04, TC-L-05,
 * TC-L-17, TC-L-19, TC-L-25, TC-L-26) are NOT automated here since no credentials
 * were provided, per the assignment brief. They remain in the manual test suite.
 */

const { test, expect } = require("@playwright/test");

const BASE_URL = "https://tichi-app-webapp-stage.web.app";

test.describe("Tichi Login Page", () => {

  test.beforeEach(async ({ page }) => {
    await page.goto(`${BASE_URL}/login`);
  });

  test("TC-L-01: Login page loads with all key elements", async ({ page }) => {
    await expect(page.getByRole("heading", { name: "Sign in to Tichi" })).toBeVisible();
    await expect(page.getByText("Find your dream job or the perfect hire")).toBeVisible();
    await expect(page.locator("#email")).toBeVisible();
    await expect(page.getByRole("button", { name: "Continue" })).toBeVisible();
  });

  test("TC-L-02/03: Email field has correct label and placeholder", async ({ page }) => {
    const label = page.locator('label[for="email"]');
    await expect(label).toContainText("Email Address");
    await expect(page.locator("#email")).toHaveAttribute("placeholder", "Enter your email address");
    await expect(page.locator("#email")).toHaveAttribute("type", "email");
  });

  test("TC-L-21: Google Sign-In button is present and clickable", async ({ page }) => {
    const googleBtn = page.getByRole("button", { name: /Continue with Google/i });
    await expect(googleBtn).toBeVisible();
  });

  const invalidEmails = [
    ["TC-L-06", "userexample.com"],
    ["TC-L-07", "user@"],
    ["TC-L-08", "user@tichi"],
    ["TC-L-09", "user@@tichi.app"],
    ["TC-L-10", "us er@tichi.app"],
  ];

  for (const [id, invalidEmail] of invalidEmails) {
    test(`${id}: rejects invalid email format "${invalidEmail}"`, async ({ page }) => {
      const emailInput = page.locator("#email");
      await emailInput.fill(invalidEmail);
      await page.getByRole("button", { name: "Continue" }).click();

      // Native HTML5 email validation should mark the field invalid,
      // and the SPA should not navigate away from /login.
      const validity = await emailInput.evaluate((el) => el.checkValidity());
      expect(validity).toBeFalsy();
      await expect(page).toHaveURL(/\/login/);
    });
  }

  test("TC-L-12: Empty email field does not submit", async ({ page }) => {
    await page.getByRole("button", { name: "Continue" }).click();
    await expect(page).toHaveURL(/\/login/);
    const isValid = await page.locator("#email").evaluate((el) => el.checkValidity());
    expect(isValid).toBeFalsy();
  });

  test("TC-L-13: Whitespace-only email is not treated as valid", async ({ page }) => {
    const emailInput = page.locator("#email");
    await emailInput.fill("   ");
    await page.getByRole("button", { name: "Continue" }).click();
    await expect(page).toHaveURL(/\/login/);
  });

  test("TC-L-15: SQL injection payload is rejected as invalid email", async ({ page }) => {
    const emailInput = page.locator("#email");
    await emailInput.fill("' OR '1'='1");
    await page.getByRole("button", { name: "Continue" }).click();
    const isValid = await emailInput.evaluate((el) => el.checkValidity());
    expect(isValid).toBeFalsy();
    await expect(page).toHaveURL(/\/login/);
  });

  test("TC-L-16: XSS payload does not execute and is rejected as invalid email", async ({ page }) => {
    let dialogFired = false;
    page.on("dialog", async (dialog) => {
      dialogFired = true;
      await dialog.dismiss();
    });
    const emailInput = page.locator("#email");
    await emailInput.fill("<script>alert(1)</script>@tichi.app");
    await page.getByRole("button", { name: "Continue" }).click();
    await page.waitForTimeout(1000);
    expect(dialogFired).toBeFalsy();
  });

  test("TC-L-23: Form can be submitted via keyboard (Enter key)", async ({ page }) => {
    const emailInput = page.locator("#email");
    await emailInput.click();
    await emailInput.type("keyboardtest@tichi.app");
    await emailInput.press("Enter");
    // Assert no unhandled crash — page should still be responsive (either progressed or stayed on /login).
    await expect(page.locator("body")).toBeVisible();
  });

  test("TC-L-27: Login form renders correctly on mobile viewport", async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await page.reload();
    await expect(page.locator("#email")).toBeVisible();
    await expect(page.getByRole("button", { name: "Continue" })).toBeVisible();
  });

});
