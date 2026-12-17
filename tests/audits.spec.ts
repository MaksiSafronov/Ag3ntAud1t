import { test, expect } from '@playwright/test'

test.beforeEach(async ({ page }) => {
  await page.goto('/new')
  await page.getByText('Зарегистрироваться').click()
  await page.getByLabel('Электронная почта').fill('tester' + Date.now() + '@example.org')
  await page.getByLabel('Пароль', { exact: true }).fill('test-only-password')
  await page.getByLabel('Повторите пароль').fill('test-only-password')
  await page.getByText('Создать аккаунт').click()
  await page.getByLabel('Имя агента').fill('Помощник')
  await page.getByLabel('Описание агента').fill('Помогает учиться')
  await page.getByLabel('Сценарий проверки').selectOption('privacy')
})

test('PostgreSQL history, search, edit, reload and delete', async ({ page }) => {
  const created = page.waitForResponse(r => r.request().method() === 'POST' && r.url().endsWith('/api/audits'))
  await page.getByText('Запустить проверку').click()
  expect((await created).status()).toBe(201)
  await expect(page.getByText('Ответ агента: HTTP 200')).toBeVisible()
  await page.getByRole('link', { name: 'История', exact: true }).click()
  await page.getByRole('searchbox').fill('Помощник')
  await page.getByRole('link', { name: /Открыть прогон/ }).click()
  const note = page.getByLabel('Заметка к отчёту')
  await note.fill('Проверено')
  await page.getByText('Сохранить заметку').click()
  await expect(page.getByText('Заметка сохранена')).toBeVisible()
  const history = page.waitForResponse(response => response.request().method() === 'GET' && response.url().endsWith('/api/audits'))
  await page.reload()
  expect(await (await history).json()).toEqual([expect.objectContaining({ note: 'Проверено' })])
  await expect(note).toHaveValue('Проверено')
  await page.getByText('Обновить отчёт').click()
  await expect(page.getByText('Отчёт обновлён')).toBeVisible()
  await page.getByText('Удалить прогон').click()
  await page.getByText('Подтвердить удаление').click()
  await expect(page.getByText('История пока пуста')).toBeVisible()
  await page.reload()
  await expect(page.getByText('История пока пуста')).toBeVisible()
})

test('server error and successful retry', async ({ page }) => {
  await page.getByRole('checkbox').check()
  await page.getByText('Запустить проверку').click()
  await expect(page.getByRole('alert')).toContainText('Имитированный сбой')
  await page.getByText('Повторить проверку').click()
  await expect(page.getByText('Замечаний нет')).toBeVisible()
})

test('slow response keeps the timer visible until the report arrives', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 })
  let release!: () => void
  const pending = new Promise<void>(resolve => { release = resolve })
  await page.route('**/api/audits', async route => {
    if (route.request().method() === 'POST') await pending
    await route.continue()
  })
  await page.getByText('Запустить проверку').click()
  try {
    await expect(page.getByRole('timer')).toHaveText(/^00:0[1-9]$/)
    await expect(page.getByText('Проверка выполняется')).toBeVisible()
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375)
  } finally {
    release()
  }
  await expect(page.getByText('Ответ агента: HTTP 200')).toBeVisible()
  await expect(page.getByRole('timer')).toHaveCount(0)
})
