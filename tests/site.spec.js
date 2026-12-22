import { expect, test } from "@playwright/test";

const EXAM_IDS = ["theorie", "pratique"];

// Opens a lesson or an exercise. A page turned off in its front matter does not exist: its test is skipped.
async function openStep(page, path) {
  const response = await page.goto(path);
  test.skip(response.status() === 404, `${path} is not published`);
}

test("every page loads, with no broken link and no script error", async ({ page, baseURL }) => {
  test.setTimeout(120_000);
  const problems = [];
  let currentPath;
  page.on("pageerror", (error) => problems.push(`${currentPath}: ${error.message}`));
  page.on("console", (message) => {
    if (message.type() === "error") {
      problems.push(`${currentPath}: ${message.text()}`);
    }
  });
  page.on("response", (response) => {
    if (response.url().startsWith(baseURL) && response.status() >= 400) {
      problems.push(`${currentPath}: HTTP ${response.status()} for ${response.url()}`);
    }
  });

  // No page links to the exam results.
  const pathsToVisit = new Set(["/", "/exam-results/"]);
  const idsByPath = new Map();
  const anchorLinks = [];
  // A Set also goes through the paths added during the loop.
  for (const path of pathsToVisit) {
    currentPath = path;
    if (!path.endsWith("/")) {
      const file = await page.request.get(path);
      if (!file.ok()) {
        problems.push(`${path}: HTTP ${file.status()}`);
      }
      continue;
    }
    await page.goto(path, { waitUntil: "load" });
    const titleCount = await page.locator("h1:visible").count();
    if (titleCount !== 1) {
      problems.push(`${path}: ${titleCount} visible h1, 1 expected`);
    }
    const ids = await page.locator("[id]").evaluateAll((elements) => elements.map((element) => element.id));
    idsByPath.set(path, ids);
    const links = await page.locator("a[href]").evaluateAll((anchors) => anchors.map((anchor) => anchor.href));
    for (const link of links) {
      const url = new URL(link);
      if (url.origin !== baseURL) {
        continue;
      }
      const targetPath = url.pathname.replace(/index\.html$/, "");
      pathsToVisit.add(targetPath);
      if (url.hash) {
        anchorLinks.push({ path, targetPath, id: decodeURIComponent(url.hash.slice(1)) });
      }
    }
  }

  // Checked once every page has been visited, since a link can point to a page visited later.
  for (const { path, targetPath, id } of anchorLinks) {
    if (idsByPath.has(targetPath) && !idsByPath.get(targetPath).includes(id)) {
      problems.push(`${path}: no element with the id "${id}" in ${targetPath}`);
    }
  }

  expect(problems).toEqual([]);
});

for (const examId of EXAM_IDS) {
  test(`the ${examId} exam leads from the home page to its steps`, async ({ page }) => {
    await page.goto("/");
    await page.locator(`main a[href$="${examId}/"]`).click();
    await expect(page).toHaveURL(new RegExp(`/${examId}/$`));
    await expect(page.locator("main section.card").first()).toBeVisible();

    const firstStep = page.locator(".step-link").first();
    if ((await firstStep.count()) === 0) {
      return;
    }
    await firstStep.click();
    await expect(page.locator(`.breadcrumb a[href$="${examId}/"]`)).toBeVisible();
    await expect(page.locator('aside .step-link[aria-current="page"]')).toHaveCount(1);
  });
}

test("flashcards can be studied, and their settings are kept", async ({ page }) => {
  await page.goto("/flashcards/");
  await page.locator("#start").click();
  await page.locator("#flip").click();
  await expect(page.locator("#card-back")).toBeVisible();
  await page.locator("#mark-review").click();
  await expect(page.locator("#progress")).toContainText("Carte 2 /");

  await page.locator("#open-settings").click();
  for (const examToggle of await page.locator("[data-exam-toggle]").all()) {
    await examToggle.uncheck();
  }
  await expect(page.locator("#start")).toBeDisabled();
  await page.reload();
  await expect(page.locator("#start")).toBeDisabled();
});

test("the OSI exercise refuses wrong answers and accepts the right ones", async ({ page }) => {
  await openStep(page, "/exercises/osi/");
  const feedback = page.locator("#osi-exercise .feedback");
  const submit = page.locator('#osi-exercise button[type="submit"]');

  await submit.click();
  await expect(feedback).toHaveClass(/is-wrong/);

  const answers = await page.locator("#answer-layers li").allTextContents();
  const fields = page.locator("input.layer-name");
  await expect(fields).toHaveCount(answers.length);
  for (const [index, answer] of answers.entries()) {
    await fields.nth(index).fill(answer);
  }
  await submit.click();
  await expect(feedback).toHaveClass(/is-correct/);
});

test("the subnet exercise opens a shared address and checks the host count", async ({ page }) => {
  await openStep(page, "/exercises/subnet/?ip=192.168.1.10/24");
  await expect(page.locator("#statement-address")).toHaveText("192.168.1.10/24");

  const question = page.locator(".question").filter({ has: page.locator("input.count") });
  const feedback = question.locator(".feedback");
  const submit = question.locator('button[type="submit"]');

  await question.locator("input.count").fill("253");
  await submit.click();
  await expect(feedback).toHaveClass(/is-wrong/);

  await question.locator("input.count").fill("254");
  await submit.click();
  await expect(feedback).toHaveClass(/is-correct/);
});

// A failed load is caught by the page and shown as text, so it raises no script error.
test("the exam results load their data", async ({ page }) => {
  await page.goto("/exam-results/");
  await expect(page.locator("#loader")).toHaveCount(0);
  await expect(page.locator("#choices button").first()).toBeVisible();
});
