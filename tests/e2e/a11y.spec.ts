import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

const ROUTES_TO_CHECK = [
  "/",
  "/play",
  "/unlimited?seed=1",
  "/archive",
  "/packs",
  "/me",
  "/r/d1-410-012345x",
  "/does-not-exist-404",
] as const;

test.describe("Accessibility & screen reader pass", () => {
  for (const route of ROUTES_TO_CHECK) {
    test(`axe reports zero violations on ${route}`, async ({ page }) => {
      await page.goto(route);
      await page.waitForLoadState("networkidle");

      const results = await new AxeBuilder({ page }).analyze();
      expect(results.violations).toEqual([]);
    });
  }

  test("announces prompt and result updates in aria-live region", async ({
    page,
  }) => {
    await page.goto("/play");

    const dropInBtn = page.getByRole("button", { name: /DROP IN/i });
    if (await dropInBtn.isVisible().catch(() => false)) {
      await dropInBtn.click();
    }

    const liveRegion = page.locator('[aria-live="polite"]').first();
    await expect(liveRegion).toContainText(/Prompt 1 of 7/i);

    await page.getByTestId("answer-input").fill("fredkin");
    await page.getByTestId("sink-button").click();

    await expect(liveRegion).toContainText(/Fredkin gate/i);
    await expect(liveRegion).toContainText(/100 points/i);
  });
});
