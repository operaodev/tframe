import { expect, test } from '@playwright/test'
import { fileURLToPath } from 'node:url'

const sampleImage = fileURLToPath(new URL('./fixtures/sample.png', import.meta.url))
const astroidMask = fileURLToPath(new URL('./fixtures/astroid.png', import.meta.url))
const astroidWideMask = fileURLToPath(
  new URL('./fixtures/astroid-wide.png', import.meta.url),
)

test('recortes de forma: dos paneles, forma móvil y máscara', async ({ page }) => {
  await page.goto('/labs')
  await page.getByTestId('image-input').setInputFiles(sampleImage)
  await page.waitForTimeout(1200)
  await page.getByTestId('filter-type-select').selectOption('crt')

  await test.step('el selector de paneles usa X en lugar de 0', async () => {
    await expect(page.getByTestId('layout-count-0')).toHaveText('X')
  })

  await test.step('crea el recorte con dos paneles', async () => {
    await page.getByTestId('layout-shape-circle').click()
    await expect(page.getByTestId('layout-shape-circle')).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    await expect(page.getByTestId('layout-count-2')).not.toHaveClass(
      /border-\[#c8ff4d\]\/70/,
    )
    await expect(
      page.getByTestId('layout-panes-group').locator('[aria-pressed="true"]'),
    ).toHaveCount(1)
    await expect(page.getByTestId('pane-0')).toBeVisible()
    await expect(page.getByTestId('pane-1')).toBeVisible()
    await expect(page.getByTestId('shape-transform-box')).toBeVisible()
    await expect(page.getByTestId('shape-resize-se')).toBeVisible()
    const square = await page.getByTestId('shape-transform-box').boundingBox()
    expect(Math.abs(square!.width - square!.height)).toBeLessThan(1.5)
  })

  await test.step('la forma se puede desplazar y redimensionar', async () => {
    const before = await page.getByTestId('shape-transform-box').boundingBox()
    const move = await page.getByTestId('shape-move-handle').boundingBox()
    await page.mouse.move(move!.x + move!.width / 2, move!.y + move!.height / 2)
    await page.mouse.down()
    await page.mouse.move(
      move!.x + move!.width / 2 + 60,
      move!.y + move!.height / 2 + 30,
      { steps: 6 },
    )
    await page.mouse.up()
    const moved = await page.getByTestId('shape-transform-box').boundingBox()
    expect(moved!.x).toBeGreaterThan(before!.x + 20)

    const handle = await page.getByTestId('shape-resize-se').boundingBox()
    await page.mouse.move(handle!.x + handle!.width / 2, handle!.y + handle!.height / 2)
    await page.mouse.down()
    await page.mouse.move(
      handle!.x + handle!.width / 2 + 40,
      handle!.y + handle!.height / 2 + 40,
      {
        steps: 6,
      },
    )
    await page.mouse.up()
    const resized = await page.getByTestId('shape-transform-box').boundingBox()
    expect(resized!.width).toBeGreaterThan(moved!.width + 10)
  })

  await test.step('cambia de forma y aplica máscara', async () => {
    await page.getByTestId('layout-shape-star').click()
    await expect(page.getByTestId('layout-shape-star')).toHaveAttribute(
      'aria-pressed',
      'true',
    )

    await page.getByTestId('pane-label-1').click()
    await page.getByTestId('filter-type-select').selectOption('thermal')

    await page.getByTestId('pane-label-0').click()
    await expect(
      page.getByTestId('filter-type-select').locator('option[value="mask"]'),
    ).toHaveCount(1)
    await page.getByTestId('filter-type-select').selectOption('mask')
    await expect(page.getByTestId('mask-hint')).toBeVisible()
    await expect(page.getByTestId('filter-type-select')).toHaveValue('mask')
  })

  await test.step('crea una forma personalizada desde un PNG', async () => {
    await page.getByTestId('layout-shape-mask-input').setInputFiles(astroidMask)
    await expect(page.getByTestId('layout-shape-custom')).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    await expect(page.getByTestId('shape-transform-box')).toBeVisible()
    await expect(page.getByTestId('pane-0')).toBeVisible()
    await expect(
      page.getByTestId('pane-0').locator('div[style*="mask-image"]'),
    ).toHaveCount(1)
  })

  await test.step('la forma personalizada conserva su propio aspect ratio', async () => {
    await page.getByTestId('layout-shape-mask-input').setInputFiles(astroidWideMask)
    const box = await page.getByTestId('shape-transform-box').boundingBox()
    expect(box!.width / box!.height).toBeCloseTo(2, 1)
  })

  await test.step('Ctrl redimensiona de forma proporcional', async () => {
    const handle = await page.getByTestId('shape-resize-se').boundingBox()
    await page.keyboard.down('Control')
    await page.mouse.move(handle!.x + handle!.width / 2, handle!.y + handle!.height / 2)
    await page.mouse.down()
    await page.mouse.move(
      handle!.x + handle!.width / 2 + 80,
      handle!.y + handle!.height / 2 + 20,
      { steps: 6 },
    )
    await page.mouse.up()
    await page.keyboard.up('Control')
    const box = await page.getByTestId('shape-transform-box').boundingBox()
    expect(box!.width / box!.height).toBeCloseTo(2, 1)
  })

  await test.step('Ctrl mantiene la proporción actual de la forma', async () => {
    const before = await page.getByTestId('shape-transform-box').boundingBox()
    const resizeHandle = await page.getByTestId('shape-resize-e').boundingBox()
    const shrink = before!.width - before!.height
    await page.mouse.move(
      resizeHandle!.x + resizeHandle!.width / 2,
      resizeHandle!.y + resizeHandle!.height / 2,
    )
    await page.mouse.down()
    await page.mouse.move(
      resizeHandle!.x + resizeHandle!.width / 2 - shrink,
      resizeHandle!.y + resizeHandle!.height / 2,
      { steps: 8 },
    )
    await page.mouse.up()

    const square = await page.getByTestId('shape-transform-box').boundingBox()
    const ratio = square!.width / square!.height
    expect(ratio).toBeGreaterThan(0.9)
    expect(ratio).toBeLessThan(1.1)

    const handle = await page.getByTestId('shape-resize-se').boundingBox()
    await page.keyboard.down('Control')
    await page.mouse.move(handle!.x + handle!.width / 2, handle!.y + handle!.height / 2)
    await page.mouse.down()
    await page.mouse.move(
      handle!.x + handle!.width / 2 + 60,
      handle!.y + handle!.height / 2 + 15,
      { steps: 6 },
    )
    await page.mouse.up()
    await page.keyboard.up('Control')

    const after = await page.getByTestId('shape-transform-box').boundingBox()
    expect(after!.width / after!.height).toBeCloseTo(ratio, 1)
  })

  await test.step('el reset de la forma la devuelve a su tamaño', async () => {
    await page.getByTestId('layout-shape-reset').click()
    await expect(page.getByTestId('shape-transform-box')).toBeVisible()
    const box = await page.getByTestId('shape-transform-box').boundingBox()
    expect(box!.width / box!.height).toBeCloseTo(2, 1)
  })

  await test.step('modos de origen con un único efecto', async () => {
    await expect(page.getByTestId('shape-mode-independent')).toHaveAttribute(
      'aria-pressed',
      'true',
    )

    await page.getByTestId('shape-mode-outside-in').click()
    await expect(page.getByTestId('shape-mode-outside-in')).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    await expect(page.getByTestId('shape-fade')).toBeVisible()
    await expect(page.getByTestId('shape-shared-hint')).toBeVisible()
    await expect(page.getByTestId('pane-0')).toBeVisible()
    await expect(page.getByTestId('pane-1')).toHaveCount(0)

    await page.getByTestId('shape-mode-inside-out').click()
    await expect(page.getByTestId('shape-mode-inside-out')).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    await expect(page.getByTestId('shape-fade')).toBeVisible()

    await page.getByTestId('shape-mode-independent').click()
    await expect(page.getByTestId('shape-fade')).toHaveCount(0)
    await expect(page.getByTestId('pane-1')).toBeVisible()
  })
})
