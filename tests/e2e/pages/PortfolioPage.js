const { expect } = require('@playwright/test');

class PortfolioPage {
  /**
   * @param {import('@playwright/test').Page} page
   */
  constructor(page) {
    this.page = page;
    this.emailButton = page.getByTestId('copy-email-btn');
    this.linkedInLink = page.getByTestId('linkedin-link');
    this.githubLink = page.getByTestId('github-link');
    this.themeToggleBtn = page.getByTestId('theme-toggle-btn');
    this.heroBadge = page.getByTestId('hero-badge');
    this.heroName = page.getByTestId('hero-name');
    this.heroPortrait = page.getByTestId('hero-portrait');
    this.portraitCaption = page.getByTestId('portrait-caption');
    this.experienceNavLink = page.getByTestId('experience-nav-link');
    this.projectsNavLink = page.getByTestId('projects-nav-link');
    this.skillsNavLink = page.getByTestId('skills-nav-link');
    this.experienceGrid = page.getByTestId('experience-grid');
    this.projectsGrid = page.getByTestId('projects-grid');
    this.viewResumeCta = page.getByTestId('view-resume-cta');
    this.chatResumeCta = page.getByTestId('chat-resume-cta');
    this.metricsStrip = page.getByTestId('metrics-strip');
    this.bentoCards = page.getByTestId('bento-card');
    this.skillGroups = page.getByTestId('skill-group');
    this.certsBar = page.getByTestId('certs-bar');
    this.toast = page.getByRole('status');
  }

  async goto() {
    await this.page.goto('/');
  }

  async verifyCoreContent() {
    await expect(this.page).toHaveTitle(/Rohith Kumar R/i);
    await expect(this.heroBadge).toContainText('SOFTWARE QA ENGINEER · VENTRIKS · BENGALURU');
    await expect(this.heroName).toContainText('ROHITH');
    await expect(this.heroName).toContainText('KUMAR R');
    await expect(this.heroPortrait).toBeVisible();
    const naturalWidth = await this.heroPortrait.evaluate((img) => img.naturalWidth);
    expect(naturalWidth).toBeGreaterThan(0);
    const box = await this.heroPortrait.boundingBox();
    expect(box).not.toBeNull();
    expect(box.width).toBeGreaterThan(150);
    expect(box.height).toBeGreaterThan(150);

    await expect(this.emailButton).toContainText('ROHITH.KUMARR411@GMAIL.COM');
    await expect(this.linkedInLink).toHaveAttribute(
      'href',
      'https://www.linkedin.com/in/rohith-kumar-r-8a5821208/'
    );
    await expect(this.linkedInLink).toHaveAttribute('target', '_blank');
    await expect(this.githubLink).toHaveAttribute('href', 'https://github.com/Rkr411');
    await expect(this.githubLink).toHaveAttribute('target', '_blank');

    await expect(this.metricsStrip).toContainText('600+');
    await expect(this.metricsStrip).toContainText('11');
    await expect(this.metricsStrip).toContainText('~300');
    await expect(this.metricsStrip).toContainText('8 / 8');

    await expect(this.portraitCaption).toContainText('QA AUTOMATION · AI HARNESS · AWS · SECURITY');
    await expect(this.experienceNavLink).toHaveAttribute('href', '#experience');
    await expect(this.projectsNavLink).toHaveAttribute('href', '#projects');
    await expect(this.skillsNavLink).toHaveAttribute('href', '#skills');

    await expect(this.page.getByTestId('experience-company')).toContainText('Ventriks');
    await expect(this.page.getByTestId('experience-company')).toContainText('Software QA Engineer');
    await expect(this.experienceGrid.getByTestId('bento-card')).toHaveCount(4);
    await expect(this.experienceGrid).toContainText('AWS');
    await expect(this.experienceGrid).toContainText('Manual, Sanity, Exploratory & Security Testing');
    await expect(this.projectsGrid.getByTestId('bento-card')).toHaveCount(4);
    await expect(this.projectsGrid).toContainText('Lakera Gandalf');
    await expect(this.projectsGrid).toContainText('Blockchain-Based Privacy Access Control');
    await expect(this.projectsGrid).toContainText('Custom Shell in Python');
    await expect(this.bentoCards).toHaveCount(8);
    await expect(this.page.getByTestId('project-chat-link')).toHaveAttribute('href', '/chat/resume/');
    await expect(this.page.getByTestId('project-deepeval-link')).toHaveAttribute('href', '/chat/resume/deepeval/');
    await expect(this.page.getByTestId('project-playwright-link')).toHaveAttribute('href', '/chat/resume/playwright');
    await expect(this.skillGroups).toHaveCount(4);
    await expect(this.certsBar).toContainText('Google Cybersecurity Professional');
    await expect(this.certsBar).toContainText('CGPA 8.8');
  }

  async copyEmailAndVerifyToast() {
    await this.emailButton.click();
    await expect(this.toast).toBeVisible();
    await expect(this.toast).toContainText('Email copied to clipboard');
  }

  async toggleTheme() {
    const beforeTheme = await this.page.locator('html').getAttribute('data-theme');
    const beforeBg = await this.page.evaluate(() => getComputedStyle(document.body).backgroundColor);
    await this.themeToggleBtn.click();
    const afterTheme = await this.page.locator('html').getAttribute('data-theme');
    const afterBg = await this.page.evaluate(() => getComputedStyle(document.body).backgroundColor);
    expect(afterTheme).not.toBe(beforeTheme);
    expect(afterBg).not.toBe(beforeBg);
    return { theme: afterTheme, bg: afterBg };
  }

  async openSocialAndVerifyUrl(linkLocator, expectedHostPattern) {
    const [popup] = await Promise.all([
      this.page.waitForEvent('popup'),
      linkLocator.click(),
    ]);
    await popup.waitForLoadState('domcontentloaded').catch(() => {});
    expect(popup.url()).toMatch(expectedHostPattern);
    await popup.close();
  }

  async goToResume() {
    await this.viewResumeCta.click();
    await expect(this.page).toHaveURL(/\/resume$/);
  }

  async goToChat() {
    await this.chatResumeCta.click();
    await expect(this.page).toHaveURL(/\/chat\/resume\/$/);
  }
}

module.exports = { PortfolioPage };
