import { expect, test } from '@playwright/test'
import { fileURLToPath } from 'node:url'
import { EditorPom } from './pom/EditorPom'

const sampleImage = fileURLToPath(new URL('./fixtures/sample.png', import.meta.url))

test('inspector izquierdo: proyecto, capas, transformación y paneles', async ({
  page,
}) => {
  const editor = new EditorPom(page)
  await editor.gotoNew()
  await editor.uploadImage(sampleImage)

  await test.step('controles de proyecto', async () => {
    await editor.setText('project-width', '1200')
    await expect(page.getByTestId('project-width')).toHaveValue('1200')
    await editor.setText('project-height', '800')
    await expect(page.getByTestId('project-height')).toHaveValue('800')

    await page.getByTestId('project-aspect').selectOption('1:1')
    await expect(page.getByTestId('project-height')).toHaveValue('1200')
    await expect(page.getByTestId('layer-width')).toHaveValue('1600')
    await expect(page.getByTestId('layer-height')).toHaveValue('900')

    await editor.setRange('global-opacity', '0.5')
    await expect(page.getByTestId('global-opacity')).toHaveValue('0.5')

    await page.getByTestId('project-reset').click()
    await expect(page.getByTestId('project-width')).toHaveValue('1600')
    await expect(page.getByTestId('project-height')).toHaveValue('900')
    await expect(page.getByTestId('global-opacity')).toHaveValue('1')
  })

  await test.step('tres tipos de capa y drag & drop', async () => {
    await editor.addColorLayer()
    await editor.addGradientLayer()
    await editor.addImageLayer(sampleImage)
    await expect.poll(() => editor.layerCount()).toBe(4)

    await editor.selectLayer(0)
    await editor.renameLayer('Imagen')
    await expect(editor.layerRow(0)).toContainText('Imagen')
    await expect(page.getByTestId('layer-change-to-background')).toBeVisible()

    await editor.dragLayer(3, 0)
    await expect(editor.layerRow(0)).toContainText('Capa 1')
    await expect(editor.layerRow(1)).toContainText('Imagen')

    await editor.duplicateLayer(1)
    await expect.poll(() => editor.layerCount()).toBe(5)
    await editor.deleteLayer(0)
    await expect.poll(() => editor.layerCount()).toBe(4)
  })

  await test.step('opacidad de capa independiente de la global', async () => {
    await editor.selectLayer(1)
    await editor.setRange('layer-opacity', '0.4')
    await expect(page.getByTestId('layer-opacity')).toHaveValue('0.4')
    await expect(page.getByTestId('global-opacity')).toHaveValue('1')

    await editor.setRange('global-opacity', '0.7')
    await expect(page.getByTestId('global-opacity')).toHaveValue('0.7')
    await expect(page.getByTestId('layer-opacity')).toHaveValue('0.4')
  })

  await test.step('transformación, resets individuales, unidades y aspecto', async () => {
    await editor.setText('layer-width', '600')
    await editor.setText('layer-height', '400')
    await expect(page.getByTestId('layer-width')).toHaveValue('600')
    await expect(page.getByTestId('layer-height')).toHaveValue('400')

    await page.getByTestId('layer-x-reset').click()
    await page.getByTestId('layer-y-reset').click()
    await page.getByTestId('layer-width-reset').click()
    await page.getByTestId('layer-height-reset').click()
    await expect(page.getByTestId('layer-x')).toHaveValue('0')
    await expect(page.getByTestId('layer-y')).toHaveValue('0')
    await expect(page.getByTestId('layer-width')).toHaveValue('1600')
    await expect(page.getByTestId('layer-height')).toHaveValue('900')

    const source = await editor.sourceSize()
    await page.getByTestId('layer-lock-aspect').check()
    await editor.setText('layer-width', '800')
    await expect(page.getByTestId('layer-height')).toHaveValue(
      String(Math.round((800 * source.height) / source.width)),
    )

    await page.getByTestId('layer-width-unit').selectOption('%')
    await expect(page.getByTestId('layer-width')).toHaveValue('50')
    await editor.setText('layer-width', '25')
    await expect(page.getByTestId('layer-width')).toHaveValue('25')
    await page.getByTestId('layer-height-unit').selectOption('%')
    await expect(page.getByTestId('layer-height')).not.toHaveValue('')

    await page.getByTestId('layer-width-reset').click()
    await expect(page.getByTestId('layer-width')).toHaveValue('100')
  })

  await test.step('fondo, opacidad de fondo y capa vacía', async () => {
    await page.getByTestId('layer-change-to-background').click()
    await expect(page.getByTestId('background-editor')).toBeVisible()
    await expect(page.getByTestId('layer-change-to-image')).toBeVisible()

    await editor.setRange('layer-background-opacity', '0.5')
    await expect(page.getByTestId('layer-background-opacity')).toHaveValue('0.5')
    await page.getByTestId('layer-background-opacity-reset').click()
    await expect(page.getByTestId('layer-background-opacity')).toHaveValue('1')

    await page.getByTestId('layer-clear-source').click()
    await expect(page.getByTestId('layer-empty-image')).toBeVisible()
    await expect(page.getByTestId('layer-empty-color')).toBeVisible()
    await expect(page.getByTestId('layer-empty-gradient')).toBeVisible()

    await page.getByTestId('layer-empty-color').click()
    await expect(page.getByTestId('background-editor')).toBeVisible()
    await page.getByTestId('layer-change-to-image').click()
    await page.getByTestId('layer-inspector-image-input').setInputFiles(sampleImage)
    await expect(page.getByTestId('layer-change-image')).toBeVisible()
    await expect(page.getByTestId('layer-change-to-background')).toBeVisible()
  })

  await test.step('paneles y opciones contextuales', async () => {
    await editor.setPanelCount(2)
    await expect(page.getByTestId('layout-orientation-vertical')).toBeVisible()
    await expect(page.getByTestId('layout-orientation-diagonal')).toBeVisible()
    await page.getByTestId('layout-orientation-diagonal').click()
    await expect(page.getByTestId('layout-direction-down')).toBeVisible()

    await editor.setPanelCount(1)
    await expect(page.getByTestId('layout-orientation-vertical')).toHaveCount(0)
    await expect(page.getByTestId('layout-direction-down')).toHaveCount(0)

    await editor.setPanelCount(0)
    await expect.poll(() => editor.canvasCount()).toBe(3)
    await editor.setPanelCount(2)
    await expect.poll(() => editor.canvasCount()).toBe(5)
  })

  await test.step('formas: un solo botón activo, sin orientación y composición', async () => {
    await page.getByTestId('layout-shape-circle').click()
    await expect(page.getByTestId('layout-shape-circle')).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    await expect(
      page.getByTestId('layout-panes-group').locator('[aria-pressed="true"]'),
    ).toHaveCount(1)
    await expect(page.getByTestId('layout-orientation-vertical')).toHaveCount(0)
    await expect(page.getByTestId('layout-orientation-horizontal')).toHaveCount(0)
    await expect(page.getByTestId('layout-orientation-diagonal')).toHaveCount(0)

    await expect(page.getByTestId('shape-mode-independent')).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    await page.getByTestId('shape-mode-outside-in').click()
    await expect(page.getByTestId('shape-fade')).toBeVisible()
    await expect(page.getByTestId('shape-shared-hint')).toBeVisible()

    await editor.setRange('shape-fade', '0.8')
    await expect(page.getByTestId('shape-fade')).toHaveValue('0.8')
    await page.getByTestId('shape-fade-reset').click()
    await expect(page.getByTestId('shape-fade')).toHaveValue('0.5')

    await page.getByTestId('shape-mode-inside-out').click()
    await expect(page.getByTestId('shape-mode-inside-out')).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    await page.getByTestId('shape-mode-independent').click()
    await expect(page.getByTestId('shape-fade')).toHaveCount(0)

    await editor.setPanelCount(2)
    await expect(page.getByTestId('layout-orientation-vertical')).toBeVisible()
  })
})
