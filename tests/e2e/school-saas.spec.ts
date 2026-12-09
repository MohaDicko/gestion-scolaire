import { test, expect, Page } from '@playwright/test';

async function registerTourDismissHandler(page: Page) {
  await page.addLocatorHandler(
    page.locator('.driver-popover-close-btn'),
    async (closeBtn) => {
      await closeBtn.click();
    }
  );
}

test.describe('CFP-PAS Gao — Interface & Fonctionnalités', () => {
  test('Page d\'accueil : Connexion CFP-PAS Gao et formulaire complet', async ({ page }) => {
    await page.goto('/');

    await expect(page.locator('text=CFP-PAS').first()).toBeVisible();
    await expect(page.locator('text=Espace Numérique CFP-PAS')).toBeVisible();
    await expect(page.locator('h1')).toBeVisible();

    const emailInput = page.locator('input[type="email"]');
    const passwordInput = page.locator('input[type="password"]');
    const submitBtn = page.locator('button[type="submit"]');

    await expect(emailInput).toBeVisible();
    await expect(passwordInput).toBeVisible();
    await expect(submitBtn).toBeVisible();

    await emailInput.fill('admin@cfppas-gao.ml');
    await passwordInput.fill('CfpPasGao2026!');
    await expect(emailInput).toHaveValue('admin@cfppas-gao.ml');
  });

  test('Tableau de bord : Navigation et Chiffres clés opérationnels', async ({ page }) => {
    await registerTourDismissHandler(page);
    await page.goto('/dashboard');

    await expect(page.locator('text=Tableau de bord').first()).toBeVisible();
    await expect(page.locator('text=Apprenants inscrits')).toBeVisible();
    await expect(page.locator('text=Présence aujourd\'hui')).toBeVisible();
    await expect(page.locator('text=Recouvrement scolarités')).toBeVisible();

    await expect(page.locator('text=Opérations fréquentes')).toBeVisible();
    await expect(page.locator('text=Faire l\'appel')).toBeVisible();
    await expect(page.locator('text=Dossiers prioritaires à traiter')).toBeVisible();
  });

  test('Filtres des dossiers prioritaires', async ({ page }) => {
    await registerTourDismissHandler(page);
    await page.goto('/dashboard');

    const urgentBtn = page.locator('button:has-text("Urgents")');
    await expect(urgentBtn).toBeVisible();
    await urgentBtn.click();

    const allBtn = page.getByRole('button', { name: /^Tous/ });
    await expect(allBtn).toBeVisible();
    await allBtn.click();
  });
});
