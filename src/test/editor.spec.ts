import { expect, test } from '@playwright/test'
import { fileURLToPath } from 'node:url'

const sampleImage = fileURLToPath(new URL('./fixtures/sample.png', import.meta.url))

test('oculta los paneles de opciones hasta que se sube una imagen', async ({ page }) => {
  await page.goto('/editor')

  await expect(page.getByTestId('empty-state')).toBeVisible()
  await expect(page.getByTestId('layout-controls')).toHaveCount(0)
  await expect(page.getByTestId('inspector-controls')).toHaveCount(0)
  await expect(page.getByTestId('rec-panel')).toHaveCount(0)
  await expect(page.getByTestId('export-button')).toBeDisabled()

  const leftBefore = await page.getByTestId('layout-sidebar').boundingBox()
  const rightBefore = await page.getByTestId('inspector-sidebar').boundingBox()
  expect(leftBefore?.width ?? 0).toBeLessThanOrEqual(1)
  expect(rightBefore?.width ?? 0).toBeLessThanOrEqual(1)

  await test.step('subir una imagen', async () => {
    await page.getByTestId('image-input').setInputFiles(sampleImage)
    await expect(page.getByTestId('layout-controls')).toBeVisible()
    await expect(page.getByTestId('inspector-controls')).toBeVisible()
    await expect(page.getByTestId('rec-panel')).toBeVisible()
  })

  await expect(page.getByTestId('export-button')).toBeEnabled()
  await expect(page.getByTestId('layout-count-4')).toBeEnabled()
  await expect(page.getByTestId('preset-matrix-green')).toBeEnabled()

  const recPanel = await page.getByTestId('rec-panel').boundingBox()
  const layoutPanel = await page.getByTestId('layout-panel').boundingBox()
  expect(recPanel).not.toBeNull()
  expect(layoutPanel).not.toBeNull()
  expect(recPanel!.y).toBeLessThan(layoutPanel!.y)

  await expect(page.getByTestId('layout-orientation-vertical')).toHaveCount(0)

  await test.step('los paneles se deslizan y ocupan su espacio', async () => {
    await expect
      .poll(async () => {
        const box = await page.getByTestId('layout-sidebar').boundingBox()
        return box?.width ?? 0
      })
      .toBeGreaterThan(200)

    await expect
      .poll(async () => {
        const box = await page.getByTestId('inspector-sidebar').boundingBox()
        return box?.width ?? 0
      })
      .toBeGreaterThan(250)
  })

  await test.step('el layout sigue funcionando después de subir la imagen', async () => {
    await expect(page.locator('canvas')).toHaveCount(1)
    await page.getByTestId('layout-count-2').click()
    await expect(page.getByTestId('layout-orientation-vertical')).toBeVisible()
    await page.getByTestId('layout-orientation-diagonal').click()
    await expect(page.getByTestId('layout-direction-down')).toBeVisible()
    await page.getByTestId('layout-count-1').click()
    await expect(page.getByTestId('layout-orientation-vertical')).toHaveCount(0)
    await expect(page.getByTestId('layout-direction-down')).toHaveCount(0)
    await page.getByTestId('layout-count-0').click()
    await expect(page.locator('canvas')).toHaveCount(0)
    await page.getByTestId('layout-count-4').click()
    await expect(page.locator('canvas')).toHaveCount(4)
    await expect(page.getByTestId('layout-orientation-vertical')).toBeVisible()
  })
})

test('permite iniciar con un fondo de color o degradado', async ({ page }) => {
  await page.goto('/editor')

  await page.getByTestId('empty-background-color').click()
  await expect(page.getByTestId('layout-controls')).toBeVisible()
  await expect(page.getByTestId('canvas-toolbar')).toBeVisible()
  await expect(page.getByTestId('layer-inspector')).toBeVisible()
  await expect(page.getByTestId('background-editor')).toBeVisible()
  await expect(page.locator('canvas')).toHaveCount(1)
  await expect(page.getByTestId('export-button')).toBeEnabled()

  await page.getByTestId('background-kind-gradient').click()
  await page.waitForTimeout(300)
  await page.getByTestId('background-add-stop').click()
  await page.getByTestId('background-mode-radial').click()
  await page.waitForTimeout(300)
  await expect(page.getByTestId('background-editor')).toBeVisible()
})

test('gestiona capas, transformación y zoom', async ({ page }) => {
  await page.goto('/editor')
  await page.getByTestId('image-input').setInputFiles(sampleImage)

  await expect(page.getByTestId('project-panel')).toBeVisible()
  await expect(page.getByTestId('canvas-toolbar')).toBeVisible()
  await expect(page.getByTestId('layer-row-0')).toBeVisible()

  await page.getByTestId('layer-add-color').click()
  await expect(page.locator('[data-testid^="layer-row-"]')).toHaveCount(2)
  await expect(page.getByTestId('layer-inspector')).toBeVisible()

  await page.getByTestId('layer-row-1').dragTo(page.getByTestId('layer-row-0'))
  await expect(page.getByTestId('layer-row-0')).toContainText('Capa 1')

  await page.getByTestId('layer-row-0').click()
  const xBefore = await page.getByTestId('layer-x').inputValue()
  const handle = await page.getByTestId('layer-move-handle').boundingBox()
  expect(handle).not.toBeNull()
  await page.mouse.move(handle!.x + handle!.width / 2, handle!.y + handle!.height / 2)
  await page.mouse.down()
  await page.mouse.move(
    handle!.x + handle!.width / 2 + 60,
    handle!.y + handle!.height / 2 + 30,
    { steps: 6 },
  )
  await page.mouse.up()
  await expect
    .poll(async () => page.getByTestId('layer-x').inputValue())
    .not.toBe(xBefore)

  await test.step('deshacer revierte el redimensionado completo de una capa', async () => {
    await page.waitForTimeout(450)
    const widthBefore = await page.getByTestId('layer-width').inputValue()
    const resize = await page.getByTestId('layer-resize-nw').boundingBox()
    expect(resize).not.toBeNull()
    await page.mouse.move(resize!.x + resize!.width / 2, resize!.y + resize!.height / 2)
    await page.mouse.down()
    for (const [dx, dy] of [
      [-40, -20],
      [-90, -45],
      [-140, -70],
    ] as const) {
      await page.mouse.move(
        resize!.x + resize!.width / 2 + dx,
        resize!.y + resize!.height / 2 + dy,
      )
      await page.waitForTimeout(420)
    }
    await page.mouse.up()
    await page.waitForTimeout(450)

    const widthAfter = await page.getByTestId('layer-width').inputValue()
    expect(widthAfter).not.toBe(widthBefore)

    await page.keyboard.press('Control+z')
    await expect(page.getByTestId('layer-width')).toHaveValue(widthBefore)
    await page.keyboard.press('Control+y')
    await expect(page.getByTestId('layer-width')).toHaveValue(widthAfter)
  })

  const zoomBefore = await page.getByTestId('zoom-value').inputValue()
  await page.locator('.term-workspace').evaluate((element) => {
    element.dispatchEvent(
      new WheelEvent('wheel', {
        deltaY: -220,
        ctrlKey: true,
        bubbles: true,
        cancelable: true,
      }),
    )
  })
  await expect
    .poll(async () => page.getByTestId('zoom-value').inputValue())
    .not.toBe(zoomBefore)

  await page.getByTestId('layer-delete-0').click()
  await expect(page.locator('[data-testid^="layer-row-"]')).toHaveCount(1)
})

test('persiste proyectos, versiones y deshacer', async ({ page }) => {
  await page.goto('/labs')
  await page.getByTestId('image-input').setInputFiles(sampleImage)
  await page.waitForTimeout(2200)

  await page.getByTestId('density-slider-value').fill('64')
  await page.getByTestId('density-slider-value').press('Enter')
  await page.waitForTimeout(700)
  await expect(page.getByTestId('undo-button')).toBeEnabled()
  await page.getByTestId('undo-button').click()
  await expect(page.getByTestId('density-slider-value')).toHaveValue('90')

  await page.getByTestId('save-version').click()
  await page.waitForTimeout(1200)

  await page.reload()
  await page.waitForTimeout(2000)
  await expect(page.locator('canvas')).toHaveCount(1)

  await page.goto('/projects')
  await expect(page.getByTestId('project-card').first()).toBeVisible()
  await page.locator('[data-testid^="project-expand-"]').first().click()
  await expect(page.getByTestId('project-card').first()).toContainText('Versión manual')
})

test('importa configuración combinando valores existentes', async ({ page }) => {
  await page.goto('/config')
  await expect(page.getByTestId('config-auto-version')).toHaveValue('5')

  await page.getByTestId('config-import-input').setInputFiles({
    name: 'config.json',
    mimeType: 'application/json',
    buffer: Buffer.from(
      JSON.stringify({
        format: 'tframe-config',
        schemaVersion: 1,
        config: { theme: 'light' },
      }),
    ),
  })

  await expect(page.getByTestId('config-theme')).toHaveValue('light')
  await expect(page.getByTestId('config-auto-version')).toHaveValue('5')
})

test('permite aplicar un efecto sobre la composición de otra capa', async ({ page }) => {
  await page.goto('/labs')
  await page.getByTestId('image-input').setInputFiles(sampleImage)
  await page.waitForTimeout(1200)

  await page.getByTestId('filter-type-select').selectOption('crt')
  await page.getByTestId('layer-add-empty').click()
  await page.waitForTimeout(900)
  await page.getByTestId('pane-label-0').last().click()
  await page.getByTestId('filter-type-select').selectOption('pixelsort')

  await expect(page.locator('canvas')).toHaveCount(2)
  await expect(page.getByTestId('filter-type-select')).toHaveValue('pixelsort')
})

test('individualiza paletas y permite editar y restablecer campos', async ({ page }) => {
  await page.goto('/editor')
  await page.getByTestId('image-input').setInputFiles(sampleImage)

  const select = page.getByTestId('filter-type-select')

  await expect(page.getByTestId('preset-matrix-green')).toBeVisible()

  await select.selectOption('pixelsort')
  await expect(page.getByTestId('effect-sort-controls')).toBeVisible()
  await expect(page.getByTestId('reset-palette')).toHaveCount(0)
  await expect(page.getByTestId('color-fg')).toHaveCount(0)

  await select.selectOption('bricks')
  await expect(page.getByTestId('reset-palette')).toHaveCount(0)
  await expect(page.getByTestId('color-fg')).toHaveCount(0)
  await expect(page.getByTestId('color-bg')).toBeVisible()

  await select.selectOption('pixelart')
  await expect(page.getByTestId('preset-pixel-lime')).toBeVisible()

  const densityValue = page.getByTestId('density-slider-value')
  await densityValue.fill('64')
  await densityValue.press('Enter')
  await expect(page.getByTestId('density-slider')).toHaveValue('64')

  const brightnessValue = page.getByTestId('brightness-slider-value')
  await brightnessValue.fill('1.4')
  await brightnessValue.press('Enter')
  await expect(brightnessValue).toHaveValue('1.4')

  await page.getByTestId('brightness-slider-reset').click()
  await expect(brightnessValue).toHaveValue('1.05')

  await page.getByTestId('reset-effect-defaults').click()
  await expect(page.getByTestId('density-slider-value')).toHaveValue('90')
  await expect(page.getByTestId('preset-pixel-lime')).toBeVisible()
})

test('permite cambiar entre efectos y crearlos desde un panel vacío', async ({
  page,
}) => {
  await page.goto('/editor')
  await page.getByTestId('image-input').setInputFiles(sampleImage)

  const select = page.getByTestId('filter-type-select')
  await expect(select).toBeVisible()

  await select.selectOption('pixelsort')
  await expect(page.getByTestId('effect-sort-controls')).toBeVisible()
  await expect(page.getByTestId('sort-threshold')).toBeVisible()
  await expect(page.getByTestId('sort-displacement')).toBeVisible()

  await select.selectOption('bricks')
  await expect(page.getByTestId('effect-brick-controls')).toBeVisible()
  await expect(page.getByTestId('brick-gap')).toBeVisible()
  await expect(page.getByTestId('brick-shape')).toBeVisible()
  await expect(page.getByTestId('brick-offset')).toBeVisible()
  await page.getByTestId('brick-animate-seed').check()
  await expect(page.getByTestId('brick-motion')).toBeVisible()
  await expect(page.getByTestId('sparkle-speed')).toBeVisible()

  await select.selectOption('led')
  await expect(page.getByTestId('effect-led-controls')).toBeVisible()
  await expect(page.getByTestId('led-dot-size')).toBeVisible()
  await expect(page.getByTestId('preset-led-amber')).toBeVisible()

  await select.selectOption('glass')
  await expect(page.getByTestId('effect-glass-controls')).toBeVisible()
  await expect(page.getByTestId('glass-fragments')).toBeVisible()
  await expect(page.getByTestId('glass-blur')).toBeVisible()
  await expect(page.getByTestId('glass-blur-variation')).toBeVisible()
  await expect(page.getByTestId('glass-tint')).toBeVisible()
  await expect(page.getByTestId('reset-palette')).toHaveCount(0)
  await expect(page.getByTestId('color-fg')).toHaveCount(0)

  await select.selectOption('thermal')
  await expect(page.getByTestId('effect-thermal-controls')).toBeVisible()
  await expect(page.getByTestId('thermal-sensitivity')).toBeVisible()
  await page.getByTestId('thermal-animate').check()
  await expect(page.getByTestId('thermal-variation')).toBeVisible()
  await expect(page.getByTestId('thermal-duration')).toBeVisible()
  await expect(page.getByTestId('reset-palette')).toHaveCount(0)
  await expect(page.getByTestId('color-fg')).toHaveCount(0)

  await select.selectOption('crt')
  await expect(page.getByTestId('effect-crt-controls')).toBeVisible()
  await expect(page.getByTestId('crt-chromatic')).toBeVisible()
  await expect(page.getByTestId('reset-palette')).toHaveCount(0)
  await expect(page.getByTestId('color-fg')).toHaveCount(0)

  await expect(page.locator('canvas')).toHaveCount(1)

  await test.step('crea el efecto desde un panel vacío', async () => {
    await page.getByTestId('pane-clear-0').click()
    await expect(page.getByTestId('effect-inspector')).toHaveAttribute(
      'data-state',
      'empty',
    )
    await select.selectOption('pixelsort')
    await expect(page.getByTestId('effect-inspector')).toHaveAttribute(
      'data-state',
      'active',
    )
    await expect(page.getByTestId('effect-sort-controls')).toBeVisible()
  })
})
