import { expect, test } from '@playwright/test';

test.describe('Calculus Studio E2E Smoke Tests', () => {
  test('renders dashboard with all 8 interactive modules', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByText('See Every Equation Move in Real Time')).toBeVisible();
    const ids = ['motion', 'cooling', 'solubility', 'tank', 'pendulum', 'population', 'revolution', 'mountain'];
    for (const id of ids) {
      await expect(page.getByTestId(`module-card-${id}`)).toBeVisible();
    }
  });

  test('opens Tank module, switches Riemann rule, and updates challenge tab', async ({ page }) => {
    await page.goto('/');
    await page.getByTestId('module-card-tank').click();
    await expect(page.locator('canvas')).toBeVisible();
    await page.getByTestId('inspector-tab-challenges').click();
    await expect(page.getByTestId('challenge-tank-error-below-1')).toBeVisible();
    await page.getByTestId('inspector-tab-controls').click();
    await page.getByTestId('opt-riemannMethod-trapezoid').click();
    await page.getByTestId('param-input-nRects').fill('28');
    await page.getByTestId('inspector-tab-challenges').click();
    await expect(page.getByText(/Curve Hugger|Riemann Master/).first()).toBeVisible();
  });

  test('opens Equation Sandbox and toggles 2D/3D validation', async ({ page }) => {
    await page.goto('/');
    await page.getByTestId('nav-sandbox').click();
    const input = page.getByTestId('sandbox-equation-input');
    await expect(input).toBeVisible();
    await input.fill('sin(x');
    await expect(page.getByText(/Missing 1 closing parenthesis/)).toBeVisible();
    await input.fill('cos(x) + 0.2*x^2');
    await expect(page.getByText(/Missing 1 closing parenthesis/)).toBeHidden();
    await page.getByTestId('sandbox-mode-3D').click();
    await expect(page.locator('canvas')).toBeVisible();
  });

  test('toggles light/dark theme cleanly', async ({ page }) => {
    await page.goto('/');
    const html = page.locator('html');
    await expect(html).toHaveClass(/dark/);
    await page.getByTestId('theme-toggle').click();
    await expect(html).not.toHaveClass(/dark/);
  });
});
