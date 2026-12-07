// e2e/golden-path.spec.js
import { test, expect } from '@playwright/test';

test('Golden Path: patient books -> receptionist check-in + walk-in -> doctor calls next -> live update -> admin analytics', async ({ browser }) => {
  const patientContext = await browser.newContext();
  const receptionContext = await browser.newContext();
  const doctorContext = await browser.newContext();
  const adminContext = await browser.newContext();

  const patientPage = await patientContext.newPage();
  const receptionPage = await receptionContext.newPage();
  const doctorPage = await doctorContext.newPage();
  const adminPage = await adminContext.newPage();

  const consoleErrors = [];
  for (const page of [patientPage, receptionPage, doctorPage, adminPage]) {
    page.on('console', (msg) => {
      if (msg.type() === 'error') {
        consoleErrors.push(msg.text());
      }
    });
  }

  try {
    // 1. Patient registers and books a token with Dr. Sarah Jenkins (empty queue -> will be Token #1)
    await patientPage.goto('/register');
    await patientPage.getByPlaceholder('John Doe').fill('E2E Patient One');
    await patientPage.getByPlaceholder('john@example.com').fill('e2epatient@example.com');
    await patientPage.getByPlaceholder('+1 555-019-2831').fill('9876501234');
    await patientPage.getByPlaceholder('Min 6 characters').fill('StrongPass123');
    await patientPage.getByRole('button', { name: 'Create Patient Account' }).click();
    await expect(patientPage).toHaveURL(/\/patient\/dashboard/);

    await patientPage.goto('/find-doctor');
    const jenkinsCard = patientPage.locator('.grid > div', { hasText: 'Dr. Sarah Jenkins' });
    await jenkinsCard.getByRole('link', { name: /Book Token/i }).click();
    await expect(patientPage).toHaveURL(/\/book\//);

    await patientPage.getByRole('button', { name: 'Review & Confirm Booking' }).click();
    await patientPage.getByRole('button', { name: /Confirm & Issue Token/i }).click();
    await expect(patientPage).toHaveURL(/\/patient\/confirmation\//);

    await patientPage.getByRole('link', { name: /Open Live Queue Tracker/i }).click();
    await expect(patientPage).toHaveURL(/\/patient\/queue\//);
    await expect(patientPage.getByText('Waiting', { exact: true }).first()).toBeVisible();

    // 2. Receptionist logs in, issues a walk-in for Dr. Sarah Jenkins, and checks in E2E Patient One
    await receptionPage.goto('/login');
    await receptionPage.getByPlaceholder('you@example.com').fill('reception@hospital.local');
    await receptionPage.getByPlaceholder('••••••••').fill('Password123');
    await receptionPage.getByRole('button', { name: 'Sign In to Portal' }).click();
    await expect(receptionPage).toHaveURL(/\/receptionist\/dashboard/);

    await receptionPage.goto('/receptionist/check-in');
    await receptionPage.getByPlaceholder(/Search token #/i).fill('E2E Patient One');
    await receptionPage.getByRole('button', { name: 'Search Patient' }).click();
    await receptionPage.getByRole('button', { name: /Confirm Arrival & Check-In/i }).click();
    await expect(receptionPage.getByText(/successfully checked in/i)).toBeVisible();

    await receptionPage.goto('/receptionist/walk-in');
    await receptionPage.getByPlaceholder('e.g. Arthur Dent').fill('E2E Walkin Guest');
    await receptionPage.getByPlaceholder('9876543210').fill('9876509999');
    const jenkinsOpt = await receptionPage.locator('select option', { hasText: 'Dr. Sarah Jenkins' }).getAttribute('value');
    await receptionPage.locator('select').selectOption(jenkinsOpt);
    await receptionPage.getByRole('button', { name: /Generate Token & Check-in Patient/i }).click();
    await expect(receptionPage.getByText(/Walk-in Token #2 issued/i)).toBeVisible();

    // Verify patient live tracker flips to Checked In automatically or stays synced without mock keys
    const mockKeyPresent = await patientPage.evaluate(() => Boolean(localStorage.getItem('smart_hospital_mock_store')));
    expect(mockKeyPresent).toBe(false);

    // 3. Dr. Sarah Jenkins logs in and calls next -> starts -> completes
    await doctorPage.goto('/login');
    await doctorPage.getByPlaceholder('you@example.com').fill('dr.jenkins@hospital.local');
    await doctorPage.getByPlaceholder('••••••••').fill('Password123');
    await doctorPage.getByRole('button', { name: 'Sign In to Portal' }).click();
    await expect(doctorPage).toHaveURL(/\/doctor\/dashboard/);

    await doctorPage.goto('/doctor/queue');
    await doctorPage.getByRole('button', { name: /Call Next Patient/i }).click();
    await expect(doctorPage.getByText(/CALL ACTIVE/i)).toBeVisible();

    // Assert Patient Live Queue flips to CALLED without reload!
    await expect(patientPage.getByText(/IT IS YOUR TURN/i)).toBeVisible({ timeout: 10000 });

    // Doctor starts & completes consultation
    await doctorPage.getByRole('button', { name: 'Start Consult' }).first().click();
    await expect(doctorPage.getByText(/CURRENTLY CONSULTING/i)).toBeVisible();
    await doctorPage.getByRole('button', { name: 'Complete Consultation' }).first().click();
    await doctorPage.getByRole('button', { name: /Finalize & Complete/i }).click();
    await expect(doctorPage.getByText(/CURRENTLY CONSULTING/i)).not.toBeVisible();

    // 4. Admin views dashboard and sees computed telemetry
    await adminPage.goto('/login');
    await adminPage.getByPlaceholder('you@example.com').fill('admin@hospital.local');
    await adminPage.getByPlaceholder('••••••••').fill('Password123');
    await adminPage.getByRole('button', { name: 'Sign In to Portal' }).click();
    await expect(adminPage).toHaveURL(/\/admin\/dashboard/);
    await expect(adminPage.getByText(/Total Tokens Today/i)).toBeVisible();

    expect(consoleErrors).toEqual([]);
  } finally {
    await Promise.all([
      patientContext.close(),
      receptionContext.close(),
      doctorContext.close(),
      adminContext.close()
    ]);
  }
});
