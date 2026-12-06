import { expect, test } from "@playwright/test";

const TEST_PACK_ANSWERS = [
  "fredkin",
  "transporter",
  "kalina",
  "mill",
  "nitinol",
  "friction stir",
  "indium phosphide",
] as const;

const SHALLOW_ANSWERS = [
  "and",
  "suspension",
  "carnot",
  "x86",
  "steel",
  "mig",
  "silicon",
] as const;

test.describe("Bare Metal teardown flows", () => {
  test("plays full 7-prompt daily teardown, shares spoiler-free text, and shows alreadyPlayed on reload", async ({
    page,
    context,
  }) => {
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);

    await page.goto("/");
    await expect(
      page.getByRole("heading", { name: /BARE METAL/i })
    ).toBeVisible();

    await page.getByRole("button", { name: /BEGIN TEARDOWN/i }).click();
    await expect(page).toHaveURL(/\/play/);

    // Dismiss intro beat immediately if shown
    const dropInBtn = page.getByRole("button", { name: /DROP IN/i });
    if (await dropInBtn.isVisible().catch(() => false)) {
      await dropInBtn.click();
    }

    for (let slot = 0; slot < 7; slot++) {
      const input = page.getByTestId("answer-input");
      await expect(input).toBeVisible();
      await input.fill(TEST_PACK_ANSWERS[slot]);
      await page.getByTestId("sink-button").click();

      const reveal = page.getByTestId("answer-reveal");
      await expect(reveal).toBeVisible();
      await reveal.click();
    }

    const resultsView = page.getByTestId("results-view");
    await expect(resultsView).toBeVisible();
    await expect(page.getByTestId("results-depth")).toHaveText("0.1 nm");
    await expect(page.getByTestId("results-score")).toHaveText("700 / 700");
    await expect(page.getByTestId("zone-verdict")).toContainText(
      "Electrons ignore walls here."
    );
    await expect(resultsView.getByText("★ deepest cut").first()).toBeVisible();

    // Remove navigator.share if present in headless so clipboard path + toast is deterministic
    await page.evaluate(() => {
      Object.defineProperty(navigator, "share", {
        value: undefined,
        configurable: true,
      });
    });

    await page.getByTestId("share-button").click();
    await expect(page.getByText("copied. bzzt!")).toBeVisible();

    const copied = await page.evaluate(() => navigator.clipboard.readText());
    const lines = copied.split("\n");
    expect(lines).toHaveLength(4);
    expect(lines[0]).toMatch(/^BARE METAL #\d{3} ▼ 0\.1 nm$/);
    expect(lines[1]).toBe("💎💎💎💎💎💎💎");
    expect(lines[2]).toBe("Bare Metal zone");
    expect(lines[3]).toMatch(
      /^http:\/\/127\.0\.0\.1:3100\/r\/d\d+-700-5555555$/
    );
    expect(copied.toLowerCase()).not.toContain("fredkin");

    // Reloading /play shows alreadyPlayed state
    await page.reload();
    await expect(page.getByTestId("results-view")).toBeVisible();
    await expect(page.getByText(/ALREADY PLAYED/i)).toBeVisible();
    await expect(page.getByTestId("ist-countdown")).toBeVisible();
  });

  test("runs an unlimited teardown and advances to next seed", async ({
    page,
  }) => {
    await page.goto("/unlimited?seed=1");

    const dropInBtn = page.getByRole("button", { name: /DROP IN/i });
    if (await dropInBtn.isVisible().catch(() => false)) {
      await dropInBtn.click();
    }

    for (let slot = 0; slot < 7; slot++) {
      const input = page.getByTestId("answer-input");
      await expect(input).toBeVisible();
      await input.fill(SHALLOW_ANSWERS[slot]);
      await page.getByTestId("sink-button").click();

      const reveal = page.getByTestId("answer-reveal");
      await expect(reveal).toBeVisible();
      await reveal.click();
    }

    await expect(page.getByTestId("results-view")).toBeVisible();
    await expect(page.getByText(/ENDLESS TEARDOWN #1/i)).toBeVisible();

    await page.getByTestId("next-teardown-button").click();
    await expect(page).toHaveURL(/\/unlimited\?seed=2/);
  });

  test("fits cleanly on mobile 375x812 without horizontal overflow", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto("/play");

    const dropInBtn = page.getByRole("button", { name: /DROP IN/i });
    if (await dropInBtn.isVisible().catch(() => false)) {
      await dropInBtn.click();
    }

    await expect(page.getByTestId("hud-depth")).toBeVisible();
    await expect(page.getByTestId("prompt-text")).toBeVisible();
    await expect(page.getByTestId("answer-input")).toBeVisible();
    await expect(page.getByTestId("hud-sound-toggle")).toBeVisible();
    await expect(page.getByTestId("hamburger-button")).toBeVisible();

    const overflow = await page.evaluate(
      () =>
        document.documentElement.scrollWidth >
        document.documentElement.clientWidth
    );
    expect(overflow).toBe(false);
  });
});
