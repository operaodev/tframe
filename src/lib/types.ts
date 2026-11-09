/** Tipos de dominio del editor. */
export type Language = 'es' | 'en'

export type CharsetId = 'matrix' | 'ascii' | 'blocks' | 'custom'

export type PresetId =
  | 'matrix-green'
  | 'matrix-amber'
  | 'matrix-ice'
  | 'matrix-mono'
  | 'matrix-blood'
  | 'pixel-lime'
  | 'pixel-gameboy'
  | 'pixel-amber'
  | 'pixel-ice'
  | 'pixel-mono'
  | 'ascii-mono'
  | 'ascii-paper'
  | 'ascii-phosphor'
  | 'ascii-amber'
  | 'ascii-cyan'
  | 'led-amber'
  | 'led-green'
  | 'led-ice'
  | 'led-blood'
  | 'led-mono'

export type EffectId =
  | 'pixelart'
  | 'matrix'
  | 'ascii'
  | 'pixelsort'
  | 'bricks'
  | 'led'
  | 'glass'
  | 'thermal'
  | 'crt'
  | 'mask'

export type SortDirection = 'horizontal' | 'vertical'

export type BrickShape = 'brick' | 'square' | 'octagon' | 'hexagon' | 'circle'

export interface PixelSortParams {
  direction: SortDirection
  /** Luminancia mínima (0 - 1) de los tramos que se ordenan. */
  threshold: number
  /** Longitud máxima del tramo como fracción de la línea. */
  length: number
  /** Fracción de líneas afectadas por el glitch. */
  bands: number
  /** Desplazamiento horizontal o vertical como fracción de la línea. */
  displacement: number
  /** Intensidad de separación de canales RGB. */
  chroma: number
}

export interface BrickParams {
  /** Ancho de la junta como fracción del ancho del ladrillo. */
  gap: number
  /** Profundidad del bisel o extrusión. */
  bevel: number
  /** Variación de brillo por ladrillo. */
  variation: number
  /** Redondeo de esquinas como fracción del alto del ladrillo. */
  radius: number
  /** Desplaza las filas alternas medio ladrillo. */
  offset: boolean
  /** Silueta de la celda. */
  shape: BrickShape
  /** Regenera la variación de ladrillos con el tiempo. */
  animateSeed: boolean
  /** Variación extra de brillo mientras la semilla está animada. */
  motion: number
}

export interface LedParams {
  /** Diámetro del LED como fracción de la celda. */
  dotSize: number
  /** Luminancia por debajo de la cual los LEDs permanecen apagados. */
  cutoff: number
}

export interface GlassParams {
  /** Número aproximado de fragmentos en el lienzo. */
  fragments: number
  /** Irregularidad de la forma de los fragmentos. */
  jitter: number
  /** Grosor del borde oscuro como porcentaje del lado menor. */
  border: number
  /** Desplazamiento de refracción dentro de cada fragmento. */
  refraction: number
  /** Desenfoque aplicado a la imagen dentro de cada fragmento. */
  blur: number
  /** Cuánto varía el desenfoque entre fragmentos (0 = uniforme, 1 = aleatorio). */
  blurVariation: number
  /** Color del tinte del vidrio. */
  tint: string
  /** Intensidad del tinte del vidrio. */
  tintStrength: number
}

export interface ThermalParams {
  /** Sensibilidad central del mapa de calor. */
  sensitivity: number
  /** Suavizado del mapa de calor. */
  blur: number
  /** Anima la sensibilidad alrededor del valor central. */
  animate: boolean
  /** Cuánto se mueve la sensibilidad por encima y por debajo del centro. */
  variation: number
  /** Segundos para recorrer de un extremo al otro. */
  duration: number
}

export interface CrtParams {
  /** Separación de canales RGB. */
  chromatic: number
  /** Intensidad de la rejilla de píxeles. */
  mask: number
  /** Resplandor suave alrededor de las zonas brillantes. */
  bloom: number
  /** Oscurecimiento en los bordes. */
  vignette: number
}

export type EffectParams = Partial<
  PixelSortParams & BrickParams & LedParams & GlassParams & ThermalParams & CrtParams
>

export interface TerminalEffect {
  name: string
  preset: PresetId
  filter: EffectId
  fg: string
  bg: string
  accent: string
  charset: CharsetId
  customCharset: string
  /** Número de celdas o bloques en todo el lienzo. */
  columns: number
  brightness: number
  contrast: number
  invert: boolean
  /** Usa un glifo aleatorio determinista por celda en lugar de una rampa de densidad. */
  randomGlyphs: boolean
  /** Fracción de celdas que chispean en cada momento (0 - 0.2). */
  sparkle: number
  /** Multiplicador aplicado a la velocidad global de reproducción. */
  sparkleSpeed: number
  glow: number
  scanlines: number
  seed: number
  /** Ajustes propios del efecto. Las claves ausentes usan los valores por defecto. */
  params: EffectParams
}

export type BackgroundKind = 'color' | 'gradient'
export type GradientMode = 'linear' | 'radial'

export interface GradientStop {
  color: string
  /** Posición de 0 a 1. */
  position: number
}

export interface BackgroundConfig {
  kind: BackgroundKind
  color: string
  mode: GradientMode
  stops: GradientStop[]
  /** Ángulo del degradado en grados (degradados lineales). */
  angle: number
}

export type LayoutOrientation = 'vertical' | 'horizontal' | 'diagonal' | 'shape'

export type ShapeKind = 'circle' | 'star' | 'triangle' | 'heart' | 'custom'

export type ShapeComposition = 'independent' | 'outside-in' | 'inside-out'

/**
 * Máscara alfa para recortes personalizados. La imagen se aplica con
 * `mask-image`: los píxeles transparentes se convierten en huecos.
 */
export interface ShapeMask {
  name: string
  dataUrl: string
  width: number
  height: number
}

export type DiagonalDirection = 'down' | 'up'

export interface PaneState {
  id: string
  effect: TerminalEffect | null
  /** Opacidad del efecto del panel sobre la foto original (0 - 1). */
  opacity: number
}

export interface LayerSource {
  kind: 'image' | 'background'
  image: HTMLImageElement
  url: string
  name: string | null
  width: number
  height: number
  background: BackgroundConfig | null
}

export type LayerUnit = 'px' | '%'

export interface LayerState {
  id: string
  name: string
  visible: boolean
  opacity: number
  /** Posición y tamaño de la capa en píxeles del proyecto. Puede salir del lienzo. */
  x: number
  y: number
  width: number
  height: number
  widthUnit: LayerUnit
  heightUnit: LayerUnit
  source: LayerSource | null
  /** Opacidad del relleno de color o degradado (0 - 1). */
  backgroundOpacity: number
  lockAspect: boolean
  layout: LayoutState
  panes: PaneState[]
  selectedPaneId: string
}

export type ElementKind = 'frame' | 'layer'
export type ElementDisplay = 'block' | 'flex' | 'grid'
export type ElementPosition = 'static' | 'relative' | 'absolute'
export type ElementOverflow = 'visible' | 'hidden'
export type ElementFlexDirection = 'row' | 'column'
export type ElementFlexWrap = 'nowrap' | 'wrap'
export type ElementJustify =
  'flex-start' | 'center' | 'flex-end' | 'space-between' | 'space-around' | 'space-evenly'
export type ElementAlign = 'stretch' | 'flex-start' | 'center' | 'flex-end'
export type ElementTextAlign = 'left' | 'center' | 'right'
export type ElementFont = 'sans' | 'mono' | 'display'
export type BackgroundSize = 'cover' | 'contain' | 'auto'
export type BackgroundRepeat = 'no-repeat' | 'repeat' | 'repeat-x' | 'repeat-y'
export type LayerPaneOrientation = 'vertical' | 'horizontal' | 'diagonal'
export type LayerMaskMode = 'inside' | 'outside'

/** Contenido textual de una capa. */
export interface ElementText {
  value: string
  fontSize: number
  color: string
  fontWeight: number
  align: ElementTextAlign
  lineHeight: number
  font: ElementFont
}

/** Propiedades CSS editables desde la UI. */
export interface ElementStyle {
  display: ElementDisplay
  flexDirection: ElementFlexDirection
  flexWrap: ElementFlexWrap
  justifyContent: ElementJustify
  alignItems: ElementAlign
  gap: number
  gridColumns: number
  gridRows: number
  position: ElementPosition
  top: number | null
  right: number | null
  bottom: number | null
  left: number | null
  width: number | null
  height: number | null
  minWidth: number
  minHeight: number
  margin: number
  padding: number
  zIndex: number
  overflow: ElementOverflow
  borderRadius: number
  backgroundSize: BackgroundSize
  backgroundRepeat: BackgroundRepeat
  backgroundPosition: string
}

export interface LayerLayout {
  count: number
  orientation: LayerPaneOrientation
  cuts: number[]
  diagonalDirection: DiagonalDirection
}

export interface LayerMask {
  enabled: boolean
  shape: ShapeKind
  rect: PaneRect
  mode: LayerMaskMode
  fade: number
  customMask?: ShapeMask
}

/**
 * Un frame o una capa. Ambos comparten la misma estructura porque en la UI
 * todo se comporta como un div con contenido, estilo y posibles hijos.
 */
export interface CanvasElement {
  id: string
  name: string
  kind: ElementKind
  visible: boolean
  opacity: number
  source: LayerSource | null
  backgroundOpacity: number
  text: ElementText | null
  effect: TerminalEffect | null
  style: ElementStyle
  layout: LayerLayout
  mask: LayerMask | null
  children: CanvasElement[]
}

export interface ElementDocument {
  id: string
  name: string
  kind: ElementKind
  visible: boolean
  opacity: number
  source: LayerSourceDocument | null
  backgroundOpacity: number
  text: ElementText | null
  effect: TerminalEffect | null
  style: ElementStyle
  layout: LayerLayout
  mask: LayerMask | null
  children: ElementDocument[]
}

export interface ProjectCanvas {
  width: number
  height: number
  opacity: number
}

export type SelectionKind = 'layer' | 'pane'

export type ProjectType = 'LAB'

export interface LayerSourceDocument {
  kind: 'image' | 'background'
  dataUrl: string
  name: string | null
  width: number
  height: number
  background: BackgroundConfig | null
}

export interface LayerDocument {
  id: string
  name: string
  visible: boolean
  opacity: number
  x: number
  y: number
  width: number
  height: number
  widthUnit?: LayerUnit
  heightUnit?: LayerUnit
  source: LayerSourceDocument | null
  backgroundOpacity?: number
  lockAspect?: boolean
  layout: LayoutState
  panes: PaneState[]
  selectedPaneId: string
}

export interface ProjectDocument {
  schemaVersion: 3
  type: ProjectType
  name: string
  canvas: ProjectCanvas
  frame: ElementDocument
}

export interface ProjectRecord {
  id: string
  name: string
  type: ProjectType
  createdAt: number
  updatedAt: number
  document: ProjectDocument
}

export interface ProjectVersion {
  id: string
  projectId: string
  label: string
  createdAt: number
  document: ProjectDocument
}

export interface AppConfig {
  language: Language
  theme: 'dark' | 'light'
  autoVersionMinutes: number
  autosaveMs: number
}

export interface LayoutState {
  /** Número de paneles visibles (0 - 4). */
  count: number
  orientation: LayoutOrientation
  /** Cortes normalizados para layouts vertical, horizontal y diagonal (count - 1). */
  cuts: number[]
  diagonalDirection: DiagonalDirection
  shape?: ShapeKind
  shapeRect?: PaneRect
  customMask?: ShapeMask
  /** Cómo comparten efectos la forma y el área restante. */
  shapeMode?: ShapeComposition
  /** Ancho de la transición suave en los modos de origen (0 - 1). */
  shapeFade?: number
}

/** Rectángulo normalizado dentro del lienzo (0 - 1). */
export interface PaneRect {
  x: number
  y: number
  w: number
  h: number
}

export interface Point {
  x: number
  y: number
}

export type LabelCorner = 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right'

export interface PaneGeometry {
  paneId: string
  index: number
  polygon: Point[]
  bounds: PaneRect
  labelCorner: LabelCorner
  labelPoint: Point
}
