const { expect } = require('@playwright/test');

class ResumeViewerPage {
  /**
   * @param {import('@playwright/test').Page} page
   */
  constructor(page) {
    this.page = page;
    this.backToPortfolioBtn = page.getByRole('link', { name: 'Back to Portfolio' });
    this.chatLink = page.getByTestId('chat-with-resume-link');
    this.openPdfLink = page.getByTestId('open-pdf-link');
    this.downloadPdfLink = page.getByTestId('download-pdf-link');
    this.themeToggleBtn = page.getByRole('button', { name: 'Toggle color theme' });
    this.pdfObject = page.getByTestId('resume-pdf-object');
  }

  async goto() {
    await this.page.goto('/resume');
  }

  async verifyLoaded() {
    await expect(this.page).toHaveTitle(/Rohith Kumar R — Resume/i);
    await expect(this.backToPortfolioBtn).toBeVisible();
    await expect(this.chatLink).toBeVisible();
    await expect(this.openPdfLink).toBeVisible();
    await expect(this.downloadPdfLink).toBeVisible();
    await expect(this.pdfObject).toHaveAttribute('data', /\/resume_public\.pdf/);
  }

  async goBackToPortfolio() {
    await this.backToPortfolioBtn.click();
    await expect(this.page).toHaveURL(/\/$/);
  }
}

module.exports = { ResumeViewerPage };
