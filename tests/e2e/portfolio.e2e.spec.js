const { test, expect } = require('@playwright/test');
const { PortfolioPage } = require('./pages/PortfolioPage');
const { ResumeViewerPage } = require('./pages/ResumeViewerPage');
const { ChatPage } = require('./pages/ChatPage');
const { DeepEvalDashboardPage } = require('./pages/DeepEvalDashboardPage');
const { PlaywrightDashboardPage } = require('./pages/PlaywrightDashboardPage');

test.describe('Portfolio & Resume Copilot End-to-End Suite', () => {
  test('renders portfolio landing page, portrait dimensions, core texts, email copy, and theme color consistency', async ({
    page,
  }) => {
    const errors = [];
    page.on('pageerror', (err) => errors.push(err.message));
    page.on('console', (msg) => {
      if (msg.type() === 'error') errors.push(msg.text());
    });

    const portfolio = new PortfolioPage(page);
    await portfolio.goto();
    await portfolio.verifyCoreContent();
    await portfolio.copyEmailAndVerifyToast();

    // Toggle theme on landing page and verify computed colors change & stay consistent on /chat and /resume
    const { theme: toggledTheme } = await portfolio.toggleTheme();
    await portfolio.goToChat();
    await expect(page.locator('html')).toHaveAttribute('data-theme', toggledTheme);
    const chatBg = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
    expect(chatBg).toBe(toggledTheme === 'light' ? 'rgb(244, 243, 239)' : 'rgb(11, 12, 14)');

    await page.goto('/resume');
    await expect(page.locator('html')).toHaveAttribute('data-theme', toggledTheme);

    expect(errors).toEqual([]);
  });

  test('opens LinkedIn and GitHub external links properly in new tabs', async ({ page }) => {
    const portfolio = new PortfolioPage(page);
    await portfolio.goto();

    await portfolio.openSocialAndVerifyUrl(portfolio.linkedInLink, /linkedin\.com/i);
    await portfolio.openSocialAndVerifyUrl(portfolio.githubLink, /github\.com\/Rkr411/i);
  });

  test('navigates between landing page, inbuilt resume viewer, and chat with browser back support', async ({
    page,
  }) => {
    const portfolio = new PortfolioPage(page);
    const resumePage = new ResumeViewerPage(page);
    const chatPage = new ChatPage(page);

    // 1. Start on / -> View Resume -> /resume
    await portfolio.goto();
    await portfolio.goToResume();
    await resumePage.verifyLoaded();

    // 2. Back to Portfolio -> /
    await resumePage.goBackToPortfolio();
    await expect(portfolio.heroName).toBeVisible();

    // 3. Chat with Resume -> /chat/resume/
    await portfolio.goToChat();
    await chatPage.verifyCoreContent();

    // 4. Browser Back returns to /
    await page.goBack();
    await expect(page).toHaveURL(/\/$/);
  });

  test('verifies chat UI, hamburger menu, PDF modal, PDF download, email copy, and cited answer rendering', async ({
    page,
  }) => {
    const errors = [];
    page.on('pageerror', (err) => errors.push(err.message));

    const chatPage = new ChatPage(page);
    await chatPage.goto();
    await chatPage.verifyCoreContent();
    await chatPage.closeAndReopenDesktopSidebar();
    await chatPage.copyEmailFromSidebar();
    await chatPage.downloadResumePdf();
    await chatPage.openAndClosePdfModal();
    await chatPage.verifyTabFillsPlaceholder();
    await chatPage.sendMockedQuestion('Where does Rohith work?');

    // Reset chat via "New chat" button
    await chatPage.newChatBtn.click();
    await expect(chatPage.welcomeState).toBeVisible();
    await expect(chatPage.messages).toBeEmpty();

    // Clicking a suggestion card triggers a chat turn
    await chatPage.suggestionCards.first().click();
    await expect(chatPage.messages).toContainText('Software QA Engineer at Ventriks.');

    // Navigate back to Portfolio
    await chatPage.goBackToPortfolio();
    expect(errors).toEqual([]);
  });

  test('keeps Resume Copilot sidebar state persistent on chat queries and fills placeholder on Tab', async ({
    page,
  }) => {
    const errors = [];
    page.on('pageerror', (err) => errors.push(err.message));

    const chatPage = new ChatPage(page);
    await chatPage.goto();
    await chatPage.verifyTabFillsPlaceholder();
    await chatPage.verifySidebarPersistsAcrossChatActions();
    expect(errors).toEqual([]);
  });

  test('verifies DeepEval dashboard at /chat/resume/deepeval/, filters, provider switch, and Details modal', async ({
    page,
  }) => {
    const errors = [];
    page.on('pageerror', (err) => errors.push(err.message));

    const deepEval = new DeepEvalDashboardPage(page);
    await deepEval.goto();
    await deepEval.verifyLoadedAndInteractions();
    expect(errors).toEqual([]);
  });

  test('verifies Playwright dashboard at /chat/resume/playwright, project filters, and report counts', async ({
    page,
  }) => {
    const errors = [];
    page.on('pageerror', (err) => errors.push(err.message));

    const pwDash = new PlaywrightDashboardPage(page);
    await pwDash.goto();
    await pwDash.verifyLoadedAndFilters();
    expect(errors).toEqual([]);
  });
});
