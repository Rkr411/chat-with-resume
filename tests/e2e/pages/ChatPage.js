const fs = require('fs');
const path = require('path');
const { expect } = require('@playwright/test');

const profileData = JSON.parse(
  fs.readFileSync(path.resolve(__dirname, '../../../app/data/resume_data.json'), 'utf8')
);

class ChatPage {
  /**
   * @param {import('@playwright/test').Page} page
   */
  constructor(page) {
    this.page = page;
    this.appShell = page.locator('.app-shell');
    this.sidebar = page.getByTestId('chat-sidebar');
    this.openSidebarBtn = page.getByRole('button', { name: 'Open sidebar' });
    this.closeSidebarBtn = page.getByRole('button', { name: 'Close sidebar' });
    this.sidebarAvatar = page.getByTestId('profile-avatar');
    this.profileName = page.getByTestId('profile-name');
    this.profileRole = page.getByTestId('profile-role');
    this.profileBio = page.getByTestId('profile-bio');
    this.profileDetails = page.getByTestId('profile-details');
    this.statsGrid = page.getByTestId('stats-grid');
    this.stackBadge = page.getByTestId('stack-badge');
    this.healthStatus = page.getByTestId('health-status');
    this.copyEmailBtn = page.getByTestId('copy-email-btn');
    this.previewResumeBtn = page.getByTestId('preview-resume-btn');
    this.downloadPdfLink = page.getByTestId('download-pdf-link');
    this.quickTopics = page.getByTestId('topic-chip');
    this.suggestionCards = page.getByTestId('suggestion-card');
    this.backToPortfolioBtn = page.getByRole('link', { name: 'Back to Portfolio' });
    this.deepEvalLink = page.getByTestId('deepeval-link');
    this.playwrightLink = page.getByTestId('playwright-link');
    this.newChatBtn = page.getByTestId('new-chat-btn');
    this.themeToggleBtn = page.getByRole('button', { name: 'Toggle color theme' });
    this.questionInput = page.getByTestId('question-input');
    this.sendBtn = page.getByRole('button', { name: 'Send message' });
    this.charCount = page.getByTestId('char-count');
    this.welcomeState = page.getByTestId('welcome-state');
    this.welcomeBadge = page.getByTestId('welcome-badge');
    this.messages = page.getByTestId('messages-list');
    this.pdfModal = page.getByRole('dialog');
    this.closeModalBtn = page.getByRole('button', { name: 'Close resume preview' });
    this.pdfFrame = page.getByTestId('pdf-frame');
    this.toast = page.getByRole('status');
  }

  async goto() {
    await this.page.goto('/chat/resume/');
  }

  async ensureSidebarOpenIfMobile() {
    const vp = this.page.viewportSize();
    if (vp && vp.width <= 900 && (await this.openSidebarBtn.isVisible())) {
      await this.openSidebarBtn.click();
      await expect(this.sidebar).toHaveClass(/open/);
    }
  }

  async closeSidebarIfMobile() {
    const vp = this.page.viewportSize();
    if (vp && vp.width <= 900 && (await this.closeSidebarBtn.isVisible())) {
      await this.closeSidebarBtn.click();
      await expect(this.sidebar).not.toHaveClass(/open/);
    }
  }

  async closeAndReopenDesktopSidebar() {
    const vp = this.page.viewportSize();
    if (!vp || vp.width <= 900) return;
    await expect(this.closeSidebarBtn).toBeVisible();
    await this.closeSidebarBtn.click();
    await expect(this.openSidebarBtn).toBeVisible();
    await this.openSidebarBtn.click();
    await expect(this.closeSidebarBtn).toBeVisible();
  }

  async verifyCoreContent() {
    await expect(this.page).toHaveTitle(/Rohith Kumar R — Chat with my Resume/i);
    await expect(this.welcomeState).toBeVisible();
    await expect(this.welcomeState).toContainText("Rohith's background");
    await expect(this.welcomeBadge).toContainText('Strict RAG · Zero Hallucinations');
    await expect(this.suggestionCards).toHaveCount(4);
    await expect(this.backToPortfolioBtn).toBeVisible();
    await expect(this.deepEvalLink).toBeVisible();
    await expect(this.deepEvalLink).toHaveAttribute('href', '/chat/resume/deepeval/');
    await expect(this.playwrightLink).toBeVisible();
    await expect(this.playwrightLink).toHaveAttribute('href', '/chat/resume/playwright');
    await expect(this.themeToggleBtn).toBeVisible();

    await this.ensureSidebarOpenIfMobile();
    await expect(this.profileName).toHaveText(profileData.name);
    await expect(this.profileRole).toHaveText(profileData.role);
    await expect(this.sidebarAvatar).toBeVisible();
    const avatarW = await this.sidebarAvatar.evaluate((img) => img.naturalWidth);
    expect(avatarW).toBeGreaterThan(0);
    const avatarBox = await this.sidebarAvatar.boundingBox();
    expect(avatarBox.width).toBeGreaterThanOrEqual(48);
    expect(avatarBox.height).toBeGreaterThanOrEqual(48);

    await expect(this.healthStatus).toContainText('Online');
    await expect(this.profileBio).toContainText(profileData.company);
    await expect(this.profileDetails).toContainText(profileData.location);
    await expect(this.profileDetails).toContainText(profileData.email);
    await expect(this.statsGrid).toContainText(profileData.years_experience);
    await expect(this.statsGrid).toContainText(profileData.cgpa);
    await expect(this.stackBadge).toContainText('RAG · Upstash Vector · Gemini');
    await expect(this.quickTopics).toHaveCount(profileData.quick_topics.length);
    await expect(this.downloadPdfLink).toBeVisible();
    await this.closeSidebarIfMobile();
  }

  async downloadResumePdf() {
    await this.ensureSidebarOpenIfMobile();
    const [download] = await Promise.all([
      this.page.waitForEvent('download'),
      this.downloadPdfLink.click(),
    ]);
    expect(download.suggestedFilename()).toBe('Rohith_Kumar_R_Resume.pdf');
    await this.closeSidebarIfMobile();
  }

  async copyEmailFromSidebar() {
    await this.ensureSidebarOpenIfMobile();
    await this.copyEmailBtn.click();
    await expect(this.toast).toBeVisible();
    await expect(this.toast).toContainText('Email copied to clipboard');
    await this.closeSidebarIfMobile();
  }

  async openAndClosePdfModal() {
    await this.ensureSidebarOpenIfMobile();
    await this.previewResumeBtn.click();
    await expect(this.pdfModal).toBeVisible();
    await expect(this.pdfFrame).toHaveAttribute('src', /\/resume_public\.pdf/);
    await this.closeModalBtn.click();
    await expect(this.pdfModal).toBeHidden();
  }

  async sendMockedQuestion(questionText) {
    await this.page.route('**/chat', async (route) => {
      if (route.request().method() === 'POST') {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            answer: 'Rohith works as a **Software QA Engineer** at Ventriks.',
            sources: [
              {
                section: 'Experience',
                snippet: 'Software QA Engineer at Ventriks, Bengaluru, India · Sep 2024 – Present',
              },
            ],
          }),
        });
      } else {
        await route.continue();
      }
    });

    // On desktop, ensure the sidebar is open before sending so we verify it stays open
    const vp = this.page.viewportSize();
    if (vp && vp.width > 900 && (await this.openSidebarBtn.isVisible())) {
      await this.openSidebarBtn.click();
      await expect(this.appShell).not.toHaveClass(/sidebar-collapsed/);
    }

    await this.questionInput.fill(questionText);
    await expect(this.charCount).toContainText(`${questionText.length} / 500`);
    await expect(this.sendBtn).toBeEnabled();
    await this.sendBtn.click();

    await expect(this.welcomeState).toBeHidden();
    await expect(this.messages).toContainText('Software QA Engineer at Ventriks.');
    await expect(this.newChatBtn).toBeVisible();

    const sourcesToggle = this.messages.getByRole('button', { name: /source/i }).first();
    await expect(sourcesToggle).toBeVisible();
    await sourcesToggle.click();
    await expect(this.messages).toContainText('Experience');

    // Sidebar must remain in its current state after sending a query
    if (vp && vp.width > 900) {
      await expect(this.appShell).not.toHaveClass(/sidebar-collapsed/);
    } else {
      await expect(this.sidebar).not.toHaveClass(/open/);
    }
  }

  async verifyTabFillsPlaceholder() {
    const placeholder = await this.questionInput.getAttribute('placeholder');
    expect(placeholder).toBeTruthy();
    await this.questionInput.fill('');
    await this.questionInput.focus();
    await this.questionInput.press('Tab');
    await expect(this.questionInput).toHaveValue(placeholder);
    await expect(this.sendBtn).toBeEnabled();
    await this.questionInput.fill('');
    await expect(this.sendBtn).toBeDisabled();
  }

  async verifySidebarPersistsAcrossChatActions() {
    await this.page.route('**/chat', async (route) => {
      if (route.request().method() === 'POST') {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            answer: 'Rohith works as a **Software QA Engineer** at Ventriks.',
            sources: [
              {
                section: 'Experience',
                snippet: 'Software QA Engineer at Ventriks, Bengaluru, India · Sep 2024 – Present',
              },
            ],
          }),
        });
      } else {
        await route.continue();
      }
    });

    const vp = this.page.viewportSize();
    if (vp && vp.width > 900) {
      // 1. Keep sidebar open -> send query -> sidebar remains open
      if (await this.openSidebarBtn.isVisible()) {
        await this.openSidebarBtn.click();
      }
      await expect(this.appShell).not.toHaveClass(/sidebar-collapsed/);
      await this.questionInput.fill('What is Rohith role?');
      await this.sendBtn.click();
      await expect(this.messages).toContainText('Software QA Engineer at Ventriks.');
      await expect(this.appShell).not.toHaveClass(/sidebar-collapsed/);

      // 2. Close sidebar -> send another query -> sidebar remains closed
      await this.closeSidebarBtn.click();
      await expect(this.appShell).toHaveClass(/sidebar-collapsed/);
      await this.questionInput.fill('Tell me about Playwright.');
      await this.sendBtn.click();
      await expect(this.appShell).toHaveClass(/sidebar-collapsed/);
    } else {
      // Mobile: closed sidebar stays closed when sending a query
      await expect(this.sidebar).not.toHaveClass(/open/);
      await this.questionInput.fill('What is Rohith role?');
      await this.sendBtn.click();
      await expect(this.messages).toContainText('Software QA Engineer at Ventriks.');
      await expect(this.sidebar).not.toHaveClass(/open/);
    }
  }

  async goBackToPortfolio() {
    await this.backToPortfolioBtn.click();
    await expect(this.page).toHaveURL(/\/$/);
  }
}

module.exports = { ChatPage };
