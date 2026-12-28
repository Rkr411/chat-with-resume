const fs = require('fs');
const path = require('path');
const { expect } = require('@playwright/test');

const profileData = JSON.parse(
  fs.readFileSync(path.resolve(__dirname, '../../../app/data/resume_data.json'), 'utf8')
);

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
    await expect(this.page).toHaveTitle(new RegExp(profileData.name, 'i'));
    await expect(this.heroBadge).toContainText(profileData.hero_badge);
    await expect(this.heroName).toContainText(profileData.first_name);
    await expect(this.heroName).toContainText(profileData.last_name);
    await expect(this.heroPortrait).toBeVisible();
    const naturalWidth = await this.heroPortrait.evaluate((img) => img.naturalWidth);
    expect(naturalWidth).toBeGreaterThan(0);
    const box = await this.heroPortrait.boundingBox();
    expect(box).not.toBeNull();
    expect(box.width).toBeGreaterThan(150);
    expect(box.height).toBeGreaterThan(150);

    await expect(this.emailButton).toContainText(profileData.email.toUpperCase());
    await expect(this.linkedInLink).toHaveAttribute('href', profileData.linkedin_url);
    await expect(this.linkedInLink).toHaveAttribute('target', '_blank');
    await expect(this.githubLink).toHaveAttribute('href', profileData.github_url);
    await expect(this.githubLink).toHaveAttribute('target', '_blank');

    for (const m of profileData.metrics) {
      await expect(this.metricsStrip).toContainText(m.value);
    }

    await expect(this.portraitCaption).toContainText(profileData.portrait_caption);
    await expect(this.experienceNavLink).toHaveAttribute('href', '#experience');
    await expect(this.projectsNavLink).toHaveAttribute('href', '#projects');
    await expect(this.skillsNavLink).toHaveAttribute('href', '#skills');

    await expect(this.page.getByTestId('experience-company')).toContainText(profileData.company);
    await expect(this.page.getByTestId('experience-company')).toContainText(profileData.role);
    await expect(this.experienceGrid.getByTestId('bento-card')).toHaveCount(profileData.experience_cards.length);
    await expect(this.projectsGrid.getByTestId('bento-card')).toHaveCount(profileData.projects.length);
    await expect(this.bentoCards).toHaveCount(
      profileData.experience_cards.length + profileData.projects.length
    );
    await expect(this.page.getByTestId('project-chat-link')).toHaveAttribute('href', '/chat/resume/');
    await expect(this.page.getByTestId('project-deepeval-link')).toHaveAttribute('href', '/chat/resume/deepeval/');
    await expect(this.page.getByTestId('project-playwright-link')).toHaveAttribute('href', '/chat/resume/playwright');
    await expect(this.skillGroups).toHaveCount(profileData.skill_groups.length);
    await expect(this.certsBar).toContainText(profileData.cgpa);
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
