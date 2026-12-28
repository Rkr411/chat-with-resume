const { expect } = require('@playwright/test');

class DeepEvalDashboardPage {
  /**
   * @param {import('@playwright/test').Page} page
   */
  constructor(page) {
    this.page = page;
    this.portfolioLink = page.getByTestId('de-portfolio-link');
    this.chatLink = page.getByTestId('de-chat-link');
    this.playwrightLink = page.getByTestId('de-playwright-link');
    this.themeToggleBtn = page.getByTestId('theme-toggle-btn');
    this.targetSelect = page.getByTestId('de-target-select');
    this.providerSelect = page.getByTestId('de-provider-select');
    this.modelSelect = page.getByTestId('de-model-select');
    this.chatbotDot = page.getByTestId('de-chatbot-dot');
    this.ragDot = page.getByTestId('de-rag-dot');
    this.pendingCount = page.getByTestId('de-pending-count');
    this.metricCards = page.getByTestId('de-metric-card');
    this.detailsModal = page.getByTestId('de-details-modal');
    this.modalTitle = page.getByTestId('de-modal-title');
    this.modalCloseBtn = page.getByTestId('de-modal-close');
  }

  async goto() {
    await this.page.goto('/chat/resume/deepeval/');
  }

  async verifyLoadedAndInteractions() {
    await expect(this.page).toHaveTitle(/DeepEval Dashboard/i);
    await expect(this.portfolioLink).toHaveAttribute('href', '/');
    await expect(this.chatLink).toHaveAttribute('href', '/chat/resume/');
    await expect(this.playwrightLink).toHaveAttribute('href', '/chat/resume/playwright');

    await expect(this.chatbotDot).toHaveClass(/online/);
    await expect(this.ragDot).toHaveClass(/online/);
    await expect(this.metricCards).toHaveCount(25);

    // Filter by category (Safety -> 6 metrics)
    await this.page.getByRole('button', { name: 'Safety', exact: true }).click();
    await expect(this.metricCards).toHaveCount(6);

    // Filter by target (rag -> 10 metrics)
    await this.page.getByRole('button', { name: 'All', exact: true }).click();
    await this.targetSelect.selectOption('rag');
    await expect(this.metricCards).toHaveCount(10);
    await this.targetSelect.selectOption('All');
    await expect(this.metricCards).toHaveCount(25);

    // Switch Judge provider to Groq & verify models populate
    await this.providerSelect.selectOption('groq');
    await expect(this.modelSelect).toContainText('openai/gpt-oss-120b');

    // Open and close Details modal on first card
    await this.metricCards.first().getByRole('button', { name: 'Details' }).click();
    await expect(this.detailsModal).toBeVisible();
    await expect(this.modalTitle).toContainText('Answer Relevancy');
    await this.modalCloseBtn.click();
    await expect(this.detailsModal).toBeHidden();
  }
}

module.exports = { DeepEvalDashboardPage };
