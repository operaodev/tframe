import { expect } from '@playwright/test'
import type { Locator, Page } from '@playwright/test'

export class EditorPom {
  constructor(readonly page: Page) {}

  layerRow(index: number): Locator {
    return this.page.getByTestId(`layer-row-${index}`)
  }

  async gotoNew(): Promise<void> {
    await this.page.goto('/labs')
    await expect(this.page.getByTestId('empty-state')).toBeVisible()
  }

  async uploadImage(file: string): Promise<void> {
    await this.page.getByTestId('image-input').setInputFiles(file)
    await expect(this.page.getByTestId('artboard')).toBeVisible()
  }

  async setText(testId: string, value: string): Promise<void> {
    const input = this.page.getByTestId(testId)
    await input.fill(value)
    await input.press('Enter')
  }

  async setRange(testId: string, value: string): Promise<void> {
    await this.page.getByTestId(testId).evaluate((element, next) => {
      const input = element as HTMLInputElement
      const setter = Object.getOwnPropertyDescriptor(
        HTMLInputElement.prototype,
        'value',
      )?.set
      setter?.call(input, next)
      input.dispatchEvent(new Event('input', { bubbles: true }))
      input.dispatchEvent(new Event('change', { bubbles: true }))
    }, value)
  }

  async addColorLayer(): Promise<void> {
    await this.page.getByTestId('layer-add-color').click()
    await expect(this.page.getByTestId('layer-inspector')).toBeVisible()
  }

  async addGradientLayer(): Promise<void> {
    await this.page.getByTestId('layer-add-gradient').click()
  }

  async addImageLayer(file: string): Promise<void> {
    await this.page.getByTestId('layer-image-input').setInputFiles(file)
  }

  async layerCount(): Promise<number> {
    return this.page.locator('[data-testid^="layer-row-"]').count()
  }

  async selectLayer(index: number): Promise<void> {
    await this.layerRow(index).click()
  }

  async dragLayer(from: number, to: number): Promise<void> {
    await this.layerRow(from).dragTo(this.layerRow(to))
  }

  async renameLayer(name: string): Promise<void> {
    await this.setText('layer-name', name)
  }

  async duplicateLayer(index: number): Promise<void> {
    await this.page.getByTestId(`layer-duplicate-${index}`).click()
  }

  async deleteLayer(index: number): Promise<void> {
    await this.page.getByTestId(`layer-delete-${index}`).click()
  }

  async setPanelCount(count: number): Promise<void> {
    await this.page.getByTestId(`layout-count-${count}`).click()
  }

  async sourceSize(): Promise<{ width: number; height: number }> {
    const text = await this.page.getByTestId('layer-source-size').innerText()
    const match = text.match(/(\d+)\s*×\s*(\d+)/)
    if (!match) throw new Error('No se pudo leer el tamaño original')
    return { width: Number(match[1]), height: Number(match[2]) }
  }

  async canvasCount(): Promise<number> {
    return this.page.locator('canvas').count()
  }
}
