/** Presentación pública de TFRAMES. */
import { useState } from 'react'
import type { LucideIcon } from 'lucide-react'
import {
  ArrowRight,
  ArrowUpRight,
  Code2,
  Download,
  Frame,
  Hand,
  LayoutGrid,
  Moon,
  MousePointer2,
  PenTool,
  Share2,
  SlidersHorizontal,
  Sparkles,
  Square,
  Sun,
  Type,
  Upload,
} from 'lucide-react'
import { Link as RouterLink } from 'react-router-dom'
import { AppShell } from '@astryxdesign/core/AppShell'
import { Badge } from '@astryxdesign/core/Badge'
import { Button } from '@astryxdesign/core/Button'
import { Card } from '@astryxdesign/core/Card'
import { CodeBlock } from '@astryxdesign/core/CodeBlock'
import { Divider } from '@astryxdesign/core/Divider'
import { Grid } from '@astryxdesign/core/Grid'
import { Icon } from '@astryxdesign/core/Icon'
import { IconButton } from '@astryxdesign/core/IconButton'
import { Link } from '@astryxdesign/core/Link'
import { NavIcon } from '@astryxdesign/core/NavIcon'
import { Section } from '@astryxdesign/core/Section'
import {
  SegmentedControl,
  SegmentedControlItem,
} from '@astryxdesign/core/SegmentedControl'
import { Slider } from '@astryxdesign/core/Slider'
import { HStack, StackItem, VStack } from '@astryxdesign/core/Stack'
import { StatusDot } from '@astryxdesign/core/StatusDot'
import { Heading, Text } from '@astryxdesign/core/Text'
import { Theme } from '@astryxdesign/core/theme'
import { TopNav, TopNavHeading, TopNavItem } from '@astryxdesign/core/TopNav'
import { ShowcaseMedia } from '@/components/home/ShowcaseMedia'
import { SHOWCASE_PALETTES } from '@/components/home/showcasePalettes'
import type { ShowcasePalette } from '@/components/home/showcasePalettes'
import { useTheme } from '@/hooks/useTheme'
import { defaultThemeSlug, themes } from '@/astryx-themes'
import type { EffectId } from '@/lib/types'

const FILTERS: Array<{ id: EffectId; label: string }> = [
  { id: 'pixelart', label: 'PixelArt' },
  { id: 'ascii', label: 'ASCII' },
  { id: 'matrix', label: 'Matrix' },
]

const PALETTE_LABELS: Record<string, string> = {
  lime: 'Lima',
  ice: 'Hielo',
  amber: 'Ámbar',
}

const FEATURES: Array<{ icon: LucideIcon; title: string; text: string }> = [
  {
    icon: Sparkles,
    title: 'Tres lenguajes visuales',
    text: 'PixelArt, Matrix y ASCII leen la misma imagen de tres maneras distintas. Cada panel elige su propio efecto y su propio tiempo.',
  },
  {
    icon: LayoutGrid,
    title: 'Paneles, no presets',
    text: 'Hasta cuatro paneles, cortes en cualquier dirección y un slash diagonal que se mueve hasta encontrar el encuadre.',
  },
  {
    icon: Download,
    title: 'Salida de estudio',
    text: 'GIF, WebM, PNG/WebP y código HTML/CSS o React. Todo se renderiza en tu navegador, sin subir la imagen.',
  },
]

const STEPS: Array<{ icon: LucideIcon; title: string; text: string }> = [
  {
    icon: Upload,
    title: 'Trae la imagen',
    text: 'Arrastra una foto, pégala o selecciónala. Se queda en tu equipo de principio a fin.',
  },
  {
    icon: SlidersHorizontal,
    title: 'Compón el lienzo',
    text: 'Divide, mueve los cortes, cambia el efecto y la paleta de cada panel desde el inspector.',
  },
  {
    icon: Code2,
    title: 'Exporta el resultado',
    text: 'Descarga un GIF, un vídeo WebM, una imagen o el componente exacto para tu web.',
  },
]

const EDITOR_TOOLS: Array<{ icon: LucideIcon; label: string; selected?: boolean }> = [
  { icon: MousePointer2, label: 'Seleccionar', selected: true },
  { icon: Hand, label: 'Mover lienzo' },
  { icon: PenTool, label: 'Dibujar corte' },
  { icon: Type, label: 'Texto' },
  { icon: Square, label: 'Marco' },
]

interface EditorWindowProps {
  filter: EffectId
  palette: ShowcasePalette
  paletteId: string
  cut: number
  onFilterChange: (filter: EffectId) => void
  onPaletteChange: (paletteId: string) => void
  onCutChange: (cut: number) => void
}

function PaletteSwatches({
  paletteId,
  onChange,
}: {
  paletteId: string
  onChange: (paletteId: string) => void
}) {
  return (
    <HStack gap={2} vAlign="center" wrap="wrap">
      {SHOWCASE_PALETTES.map((item) => (
        <button
          key={item.id}
          type="button"
          onClick={() => onChange(item.id)}
          aria-label={`Paleta ${PALETTE_LABELS[item.id]}`}
          aria-pressed={paletteId === item.id}
          className={`h-7 w-7 rounded-full border transition-transform hover:scale-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${
            paletteId === item.id
              ? 'scale-110 border-primary ring-2 ring-accent ring-offset-2 ring-offset-surface'
              : 'border-border'
          }`}
          style={{ backgroundColor: item.fg }}
        />
      ))}
    </HStack>
  )
}

function FilterControl({
  filter,
  onChange,
  layout = 'fill',
}: {
  filter: EffectId
  onChange: (filter: EffectId) => void
  layout?: 'hug' | 'fill'
}) {
  return (
    <SegmentedControl
      label="Efecto del panel"
      value={filter}
      onChange={(value) => onChange(value as EffectId)}
      size="sm"
      layout={layout}
    >
      {FILTERS.map((item) => (
        <SegmentedControlItem key={item.id} value={item.id} label={item.label} />
      ))}
    </SegmentedControl>
  )
}

/** Ventana de editor que enmarca la demo interactiva del héroe. */
function EditorWindow({
  filter,
  palette,
  paletteId,
  cut,
  onFilterChange,
  onPaletteChange,
  onCutChange,
}: EditorWindowProps) {
  return (
    <Card
      padding={0}
      elevation="high"
      className="overflow-hidden rounded-lg border-border"
    >
      <HStack
        gap={2}
        vAlign="center"
        hAlign="between"
        paddingInline={3}
        paddingBlock={2}
        className="border-b border-border bg-surface"
      >
        <HStack gap={2} vAlign="center">
          <Icon icon={Frame} size="sm" color="accent" />
          <Text type="label" weight="semibold">
            shu.tframe
          </Text>
          <Text type="supporting" color="secondary">
            · Lienzo 1
          </Text>
        </HStack>
        <HStack gap={2} vAlign="center">
          <StatusDot variant="success" label="Vista en vivo" isPulsing />
          <Text type="supporting" color="secondary" className="hidden sm:inline">
            Vista en vivo
          </Text>
          <IconButton
            label="Compartir proyecto"
            tooltip="Compartir"
            variant="ghost"
            size="sm"
            icon={<Icon icon={Share2} size="sm" />}
          />
        </HStack>
      </HStack>

      <HStack gap={0}>
        <VStack
          gap={1}
          padding={2}
          className="hidden w-12 shrink-0 border-r border-border bg-muted lg:flex"
        >
          {EDITOR_TOOLS.map((tool) => (
            <IconButton
              key={tool.label}
              label={tool.label}
              tooltip={tool.label}
              variant={tool.selected ? 'secondary' : 'ghost'}
              size="sm"
              icon={<Icon icon={tool.icon} size="sm" />}
            />
          ))}
        </VStack>

        <StackItem size="fill" className="min-w-0 bg-muted">
          <VStack padding={3}>
            <ShowcaseMedia
              src="/showcase/shu.jpg"
              alt="Ilustración de Shu, de Arknights"
              filter={filter}
              palette={palette}
              cut={cut}
              aspect={1600 / 1044}
              animated
              interactive
              onCutChange={onCutChange}
              className="shadow-lg"
            />
          </VStack>
        </StackItem>

        <VStack
          gap={3}
          padding={3}
          className="hidden w-52 shrink-0 border-l border-border bg-surface xl:flex"
        >
          <VStack gap={1.5}>
            <Text type="label" weight="semibold">
              Efecto
            </Text>
            <FilterControl filter={filter} onChange={onFilterChange} />
          </VStack>
          <Divider />
          <VStack gap={2}>
            <Text type="label" weight="semibold">
              Paleta
            </Text>
            <PaletteSwatches paletteId={paletteId} onChange={onPaletteChange} />
          </VStack>
          <Divider />
          <Slider
            label="Corte diagonal"
            value={Math.round(cut * 100)}
            min={18}
            max={82}
            valueDisplay="text"
            formatValue={(value) => `${value} %`}
            onChange={(value: number | [number, number]) => {
              const next = typeof value === 'number' ? value : value[0]
              onCutChange(next / 100)
            }}
          />
        </VStack>
      </HStack>

      <HStack
        gap={3}
        vAlign="center"
        hAlign="between"
        paddingInline={3}
        paddingBlock={2}
        className="border-t border-border bg-surface xl:hidden"
        wrap="wrap"
      >
        <FilterControl filter={filter} onChange={onFilterChange} layout="hug" />
        <HStack gap={2} vAlign="center">
          <Text type="supporting" color="secondary">
            Color
          </Text>
          <PaletteSwatches paletteId={paletteId} onChange={onPaletteChange} />
        </HStack>
      </HStack>

      <HStack
        gap={3}
        vAlign="center"
        hAlign="between"
        paddingInline={3}
        paddingBlock={1.5}
        className="border-t border-border bg-muted"
        wrap="wrap"
      >
        <Text type="code" size="2xs" color="secondary">
          1600 × 1044
        </Text>
        <Text type="code" size="2xs" color="secondary">
          Canvas 2D · 60 fps
        </Text>
        <Text type="code" size="2xs" color="secondary">
          100 % local
        </Text>
      </HStack>
    </Card>
  )
}

export function HomePage() {
  const [filter, setFilter] = useState<EffectId>('pixelart')
  const [paletteId, setPaletteId] = useState('lime')
  const [cut, setCut] = useState(0.46)
  const { theme, toggleTheme } = useTheme()

  const palette =
    SHOWCASE_PALETTES.find((item) => item.id === paletteId) ?? SHOWCASE_PALETTES[0]

  return (
    <Theme theme={themes[defaultThemeSlug]} mode={theme}>
      <VStack data-testid="home-page" gap={0} className="min-h-dvh bg-body text-primary">
        <AppShell
          height="auto"
          variant="wash"
          contentPadding={0}
          topNav={
            <TopNav
              label="Navegación principal de TFRAMES"
              heading={
                <TopNavHeading
                  heading="TFRAMES"
                  headingHref="/"
                  as={RouterLink}
                  logo={<NavIcon icon={<Icon icon={Frame} size="sm" color="accent" />} />}
                />
              }
              centerContent={
                <>
                  <TopNavItem label="Capacidades" href="#capacidades" />
                  <TopNavItem label="Flujo" href="#flujo" />
                  <TopNavItem label="Ejemplos" href="#ejemplos" />
                </>
              }
              endContent={
                <>
                  <IconButton
                    label={
                      theme === 'dark' ? 'Activar tema claro' : 'Activar tema oscuro'
                    }
                    tooltip={theme === 'dark' ? 'Tema claro' : 'Tema oscuro'}
                    variant="ghost"
                    size="sm"
                    onClick={toggleTheme}
                    icon={<Icon icon={theme === 'dark' ? Sun : Moon} size="sm" />}
                  />
                  <Button
                    label="Abrir editor"
                    variant="primary"
                    size="sm"
                    href="/labs"
                    as={RouterLink}
                    endContent={<Icon icon={ArrowUpRight} size="sm" color="inherit" />}
                  />
                </>
              }
            />
          }
        >
          <VStack
            gap={10}
            width="100%"
            maxWidth={1240}
            paddingBlock={10}
            className="mx-auto px-6"
          >
            <Section variant="transparent" padding={0} className="scroll-mt-24">
              <Grid columns={{ minWidth: 420, max: 2 }} gap={10} align="center">
                <VStack gap={5}>
                  <HStack gap={2} vAlign="center" wrap="wrap">
                    <Badge variant="blue" label="Editor de foto-mosaicos" />
                    <Text type="supporting" color="secondary">
                      Preciso, local y en vivo
                    </Text>
                  </HStack>

                  <Heading level={1} type="display-1" textWrap="balance">
                    Diseña tu foto
                    <br />
                    como una interfaz.
                  </Heading>

                  <Heading level={2} type="display-3" color="accent" textWrap="balance">
                    Sin perder la foto.
                  </Heading>

                  <Text type="large" color="secondary" textWrap="pretty">
                    TFRAMES convierte una imagen en un lienzo de paneles editables. Cambia
                    el efecto de cada corte, ajusta la paleta y exporta GIF, WebM, PNG o
                    código desde el navegador.
                  </Text>

                  <HStack gap={3} wrap="wrap">
                    <Button
                      label="Abrir el editor"
                      variant="primary"
                      size="lg"
                      href="/labs"
                      as={RouterLink}
                      endContent={<Icon icon={ArrowRight} size="sm" color="inherit" />}
                    />
                    <Button
                      label="Ver el flujo"
                      variant="secondary"
                      size="lg"
                      href="#flujo"
                    />
                  </HStack>

                  <Text type="supporting" color="secondary">
                    4 paneles · 3 efectos · GIF, WebM y código · 100 % local
                  </Text>
                </VStack>

                <EditorWindow
                  filter={filter}
                  palette={palette}
                  paletteId={paletteId}
                  cut={cut}
                  onFilterChange={setFilter}
                  onPaletteChange={setPaletteId}
                  onCutChange={(value) => setCut(Math.max(0.18, Math.min(0.82, value)))}
                />
              </Grid>
            </Section>

            <Section
              id="capacidades"
              variant="muted"
              padding={6}
              className="scroll-mt-24 rounded-lg"
            >
              <Grid columns={{ minWidth: 460, max: 2 }} gap={8} align="start">
                <VStack gap={5}>
                  <VStack gap={2}>
                    <Text type="label" weight="semibold" color="accent">
                      Capacidades
                    </Text>
                    <Heading level={2} type="display-2" textWrap="balance">
                      No es un filtro.
                      <br />
                      Es un lienzo editable.
                    </Heading>
                    <Text type="body" color="secondary" textWrap="pretty">
                      Cada panel tiene su propio lenguaje, su paleta y su tiempo. El
                      lienzo se adapta a lo que necesitas mostrar, sin encerrarte en un
                      preset.
                    </Text>
                  </VStack>

                  <VStack gap={0}>
                    {FEATURES.map((feature, index) => (
                      <VStack key={feature.title} gap={0} paddingBlock={4}>
                        {index > 0 && <Divider />}
                        <HStack
                          gap={3}
                          vAlign="start"
                          paddingBlockStart={index > 0 ? 4 : 0}
                        >
                          <Icon icon={feature.icon} size="md" color="accent" />
                          <VStack gap={1}>
                            <Text type="label" weight="semibold">
                              {feature.title}
                            </Text>
                            <Text type="supporting" color="secondary">
                              {feature.text}
                            </Text>
                          </VStack>
                        </HStack>
                      </VStack>
                    ))}
                  </VStack>
                </VStack>

                <Card padding={0} className="overflow-hidden rounded-lg">
                  <ShowcaseMedia
                    src="/showcase/vivian.jpg"
                    alt="Ilustración de Vivian, de Arknights"
                    filter="pixelart"
                    palette={SHOWCASE_PALETTES[1]}
                    cut={0.54}
                    aspect={1600 / 900}
                  />
                </Card>
              </Grid>
            </Section>

            <Section
              id="flujo"
              variant="transparent"
              padding={0}
              className="scroll-mt-24"
            >
              <VStack gap={8}>
                <VStack gap={3} maxWidth={720}>
                  <Text type="label" weight="semibold" color="accent">
                    Flujo
                  </Text>
                  <Heading level={2} type="display-2" textWrap="balance">
                    De la foto al archivo, sin salir del navegador.
                  </Heading>
                  <Text type="body" color="secondary" textWrap="pretty">
                    Tres pasos, un lienzo. No hay subida, no hay cuenta y no hay espera de
                    servidor.
                  </Text>
                </VStack>

                <Grid columns={{ minWidth: 460, max: 2 }} gap={8} align="start">
                  <VStack gap={0}>
                    {STEPS.map((step, index) => (
                      <VStack key={step.title} gap={0} paddingBlock={4}>
                        {index > 0 && <Divider />}
                        <HStack
                          gap={3}
                          vAlign="start"
                          paddingBlockStart={index > 0 ? 4 : 0}
                        >
                          <Badge
                            variant="neutral"
                            label={String(index + 1).padStart(2, '0')}
                          />
                          <VStack gap={1}>
                            <HStack gap={2} vAlign="center">
                              <Icon icon={step.icon} size="sm" color="accent" />
                              <Text type="label" weight="semibold">
                                {step.title}
                              </Text>
                            </HStack>
                            <Text type="supporting" color="secondary">
                              {step.text}
                            </Text>
                          </VStack>
                        </HStack>
                      </VStack>
                    ))}
                  </VStack>

                  <CodeBlock
                    code={`// tframes-art.tsx
export default function TFRAMESArt() {
  return (
    <div className="tframes">
      <span style={{ color: '#c8ff4d' }}>
        ｱｲｳｴｵ 01001
      </span>
    </div>
  )
}`}
                    language="tsx"
                    title="tframes-art.tsx"
                    width="100%"
                    hasLineNumbers={false}
                  />
                </Grid>
              </VStack>
            </Section>

            <Section
              id="ejemplos"
              variant="muted"
              padding={6}
              className="scroll-mt-24 rounded-lg"
            >
              <Grid columns={{ minWidth: 460, max: 2 }} gap={8} align="center">
                <VStack gap={5}>
                  <VStack gap={3}>
                    <Text type="label" weight="semibold" color="accent">
                      Ejemplos
                    </Text>
                    <Heading level={2} type="display-2" textWrap="balance">
                      La misma imagen.
                      <br />
                      Otra lectura.
                    </Heading>
                    <Text type="body" color="secondary" textWrap="pretty">
                      Retratos, paisajes, detalle. TFRAMES no pide una foto especial: pide
                      una imagen y devuelve una lectura distinta de ella.
                    </Text>
                  </VStack>

                  <HStack gap={2} wrap="wrap">
                    {FILTERS.map((item) => (
                      <Badge key={item.id} variant="neutral" label={item.label} />
                    ))}
                  </HStack>

                  <HStack gap={3} wrap="wrap">
                    <Button
                      label="Probar con una foto"
                      variant="secondary"
                      href="/labs"
                      as={RouterLink}
                      endContent={<Icon icon={ArrowUpRight} size="sm" color="inherit" />}
                    />
                  </HStack>
                </VStack>

                <Card padding={0} className="overflow-hidden rounded-lg">
                  <ShowcaseMedia
                    src="/showcase/opera.jpg"
                    alt="Ilustración de T.M. Opera O, de Arknights"
                    filter="ascii"
                    palette={SHOWCASE_PALETTES[2]}
                    cut={0.46}
                    aspect={1000 / 1333}
                  />
                </Card>
              </Grid>
            </Section>

            <Section variant="transparent" padding={0}>
              <Card padding={8} className="rounded-lg border-border">
                <VStack gap={6} hAlign="center">
                  <HStack gap={2} vAlign="center">
                    <Icon icon={Frame} size="sm" color="accent" />
                    <Text type="label" weight="semibold" color="secondary">
                      TFRAMES
                    </Text>
                  </HStack>
                  <Heading level={2} type="display-2" justify="center" textWrap="balance">
                    Tu foto ya tiene una segunda lectura.
                  </Heading>
                  <Text
                    type="body"
                    color="secondary"
                    justify="center"
                    textWrap="balance"
                    className="max-w-xl"
                  >
                    Abre el editor, mueve un corte y mira cómo cambia la imagen. El
                    original se queda; la lectura es tuya.
                  </Text>
                  <Button
                    label="Abrir el editor"
                    variant="primary"
                    size="lg"
                    href="/labs"
                    as={RouterLink}
                    endContent={<Icon icon={ArrowUpRight} size="sm" color="inherit" />}
                  />
                </VStack>
              </Card>
            </Section>

            <VStack as="footer" gap={4} paddingBlockStart={4}>
              <Divider />
              <HStack
                gap={6}
                hAlign="between"
                vAlign="start"
                wrap="wrap"
                paddingBlockStart={2}
              >
                <VStack gap={2} maxWidth={420}>
                  <HStack gap={2} vAlign="center">
                    <Icon icon={Frame} size="sm" color="accent" />
                    <Text type="label" weight="semibold">
                      TFRAMES
                    </Text>
                  </HStack>
                  <Text type="supporting" color="secondary">
                    Fotografía convertida en un sistema visual editable, dentro del
                    navegador.
                  </Text>
                  <Text type="supporting" color="secondary">
                    Arte de ejemplo: Arknights — Shu, Vivian y T.M. Opera O.
                  </Text>
                </VStack>

                <HStack gap={5} vAlign="center" wrap="wrap">
                  <Link href="/labs" as={RouterLink} color="secondary">
                    Editor
                  </Link>
                  <Link href="/" as={RouterLink} color="secondary">
                    Inicio
                  </Link>
                  <Text type="supporting" color="secondary">
                    © 2026 TFRAMES
                  </Text>
                </HStack>
              </HStack>
            </VStack>
          </VStack>
        </AppShell>
      </VStack>
    </Theme>
  )
}
