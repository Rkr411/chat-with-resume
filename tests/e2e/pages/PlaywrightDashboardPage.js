const { expect } = require('@playwright/test');

class PlaywrightDashboardPage {
  /**
   * @param {import('@playwright/test').Page} page
   */
  constructor(page) {
    this.page = page;
    this.portfolioLink = page.getByTestId('pw-portfolio-link');
    this.chatLink = page.getByTestId('pw-chat-link');
    this.deepEvalLink = page.getByTestId('pw-deepeval-link');
    this.nativeReportLink = page.getByTestId('pw-native-report-link');
    this.themeToggleBtn = page.getByTestId('theme-toggle-btn');
    this.passCount = page.getByTestId('pw-pass-count');
    this.failCount = page.getByTestId('pw-fail-count');
    this.skipCount = page.getByTestId('pw-skip-count');
    this.filterAll = page.getByTestId('pw-filter-all');
    this.filterDesktop = page.getByTestId('pw-filter-desktop');
    this.filterMobile = page.getByTestId('pw-filter-mobile');
    this.testCards = page.getByTestId('pw-test-card');
  }

  async goto() {
    await this.page.route('**/api/playwright/report', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          summary: {
            passed: 12,
            failed: 0,
            skipped: 0,
            duration_ms: 8200,
            start_time: '2026-12-28T09:00:00.000Z',
          },
          tests: [
            { title: 'landing page & theme sync', file: 'portfolio.e2e.spec.js', line: 9, project: 'desktop-chromium', status: 'passed', duration_ms: 1500, retries: 0 },
            { title: 'landing page & theme sync', file: 'portfolio.e2e.spec.js', line: 9, project: 'mobile-chromium', status: 'passed', duration_ms: 1600, retries: 0 },
            { title: 'DeepEval dashboard checks', file: 'portfolio.e2e.spec.js', line: 98, project: 'desktop-chromium', status: 'passed', duration_ms: 1100, retries: 0 },
            { title: 'DeepEval dashboard checks', file: 'portfolio.e2e.spec.js', line: 98, project: 'mobile-chromium', status: 'passed', duration_ms: 1200, retries: 0 },
          ],
        }),
      });
    });
    await this.page.goto('/chat/resume/playwright');
  }

  async verifyLoadedAndFilters() {
    await expect(this.page).toHaveTitle(/Playwright E2E Dashboard/i);
    await expect(this.portfolioLink).toHaveAttribute('href', '/');
    await expect(this.chatLink).toHaveAttribute('href', '/chat/resume/');
    await expect(this.deepEvalLink).toHaveAttribute('href', '/chat/resume/deepeval/');
    await expect(this.nativeReportLink).toHaveAttribute('href', '/chat/resume/playwright-report/');

    await expect(this.passCount).toHaveText('12');
    await expect(this.failCount).toHaveText('0');
    await expect(this.testCards).toHaveCount(4);

    await this.filterDesktop.click();
    await expect(this.testCards).toHaveCount(2);

    await this.filterMobile.click();
    await expect(this.testCards).toHaveCount(2);

    await this.filterAll.click();
    await expect(this.testCards).toHaveCount(4);
  }
}

module.exports = { PlaywrightDashboardPage };
