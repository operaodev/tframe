/** Presentación pública de TFrame. */
import { useState } from 'react'
import {
  ArrowRight,
  ArrowUpRight,
  Code2,
  Download,
  Frame,
  LayoutGrid,
  Moon,
  SlidersHorizontal,
  Sparkles,
  Sun,
  Upload,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { ShowcaseMedia } from '@/components/home/ShowcaseMedia'
import { SHOWCASE_PALETTES } from '@/components/home/showcasePalettes'
import { useTheme } from '@/hooks/useTheme'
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

export function HomePage() {
  const [filter, setFilter] = useState<EffectId>('pixelart')
  const [paletteId, setPaletteId] = useState('lime')
  const [cut, setCut] = useState(0.46)
  const { theme, toggleTheme } = useTheme()

  const palette =
    SHOWCASE_PALETTES.find((item) => item.id === paletteId) ?? SHOWCASE_PALETTES[0]

  return (
    <div
      data-testid="home-page"
      className="tf-home min-h-dvh overflow-x-hidden bg-[var(--tf-bg)] text-[var(--tf-fg)]"
    >
      <header className="sticky top-0 z-50 border-b border-[var(--tf-border)] bg-[var(--tf-bg)]">
        <nav className="mx-auto flex h-16 max-w-[1480px] items-center justify-between gap-6 px-5 lg:px-10">
          <Link
            to="/"
            className="flex items-center gap-3 rounded-lg"
            aria-label="Inicio de TFrame"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--tf-accent-border)] bg-[var(--tf-accent-soft)] text-[var(--tf-accent-ink)]">
              <Frame size={16} strokeWidth={1.8} />
            </span>
            <span className="font-display text-[19px] font-semibold tracking-[-0.035em]">
              TFrame
            </span>
          </Link>

          <div className="hidden items-center gap-7 text-[13px] text-[var(--tf-fg-muted)] md:flex">
            <a
              className="transition-colors hover:text-[var(--tf-fg)]"
              href="#capacidades"
            >
              Capacidades
            </a>
            <a className="transition-colors hover:text-[var(--tf-fg)]" href="#flujo">
              Flujo
            </a>
            <a className="transition-colors hover:text-[var(--tf-fg)]" href="#ejemplos">
              Ejemplos
            </a>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={theme === 'dark' ? 'Activar tema claro' : 'Activar tema oscuro'}
              title={theme === 'dark' ? 'Tema claro' : 'Tema oscuro'}
              className="flex h-10 w-10 items-center justify-center rounded-lg border border-[var(--tf-border-mid)] bg-[var(--tf-surface)] text-[var(--tf-fg-muted)] transition-colors hover:border-[var(--tf-border-hover)] hover:text-[var(--tf-fg)]"
            >
              {theme === 'dark' ? (
                <Sun size={16} strokeWidth={1.8} />
              ) : (
                <Moon size={16} strokeWidth={1.8} />
              )}
            </button>

            <Link
              to="/labs"
              className="group inline-flex items-center gap-2 rounded-lg bg-[var(--tf-accent)] px-4 py-2.5 text-[13px] font-semibold text-[var(--tf-accent-fg)] transition-transform hover:-translate-y-0.5 active:translate-y-0"
            >
              Abrir editor
              <ArrowUpRight
                size={14}
                className="transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
              />
            </Link>
          </div>
        </nav>
      </header>

      <main>
        <section className="mx-auto grid min-h-[calc(100svh-64px)] max-w-[1480px] grid-cols-1 gap-14 px-5 pb-20 pt-14 lg:grid-cols-[0.82fr_1.18fr] lg:items-center lg:gap-16 lg:px-10 lg:pb-24 lg:pt-16">
          <div className="home-enter max-w-[620px]">
            <h1
              aria-label="Tu fotografía, reescrita carácter a carácter."
              className="font-display text-[clamp(3.35rem,6.7vw,6.25rem)] font-medium leading-[0.9] tracking-[-0.04em] text-[var(--tf-fg)]"
            >
              Tu fotografía,
              <br />
              reescrita
              <br />
              <span className="text-[var(--tf-accent-ink)]">carácter a carácter.</span>
            </h1>

            <p className="mt-7 max-w-[48ch] text-[16px] leading-7 text-[var(--tf-fg-muted)] lg:text-[17px]">
              Convierte una imagen en un mosaico vivo. Elige PixelArt, Matrix o ASCII,
              divide la composición en paneles y mueve cada corte. Exporta GIF, vídeo o
              código desde el navegador.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link
                to="/labs"
                className="group inline-flex items-center gap-2 rounded-lg bg-[var(--tf-accent)] px-5 py-3 text-[13px] font-semibold text-[var(--tf-accent-fg)] transition-transform hover:-translate-y-0.5 active:translate-y-0"
              >
                Abrir el editor
                <ArrowRight
                  size={15}
                  className="transition-transform group-hover:translate-x-0.5"
                />
              </Link>
              <a
                href="#capacidades"
                className="inline-flex items-center gap-2 rounded-lg border border-[var(--tf-border-mid)] bg-[var(--tf-surface)] px-5 py-3 text-[13px] font-medium text-[var(--tf-fg)] transition-colors hover:border-[var(--tf-border-hover)] hover:text-[var(--tf-fg-strong)]"
              >
                Ver capacidades
              </a>
            </div>

            <div className="mt-9 flex flex-wrap items-center gap-x-5 gap-y-2 font-mono text-[10px] uppercase tracking-[0.16em] text-[var(--tf-fg-faint)]">
              <span>Sin registro</span>
              <span className="h-1 w-1 rounded-full bg-[var(--tf-dot)]" />
              <span>Procesado local</span>
              <span className="h-1 w-1 rounded-full bg-[var(--tf-dot)]" />
              <span>GIF · WebM · HTML · React</span>
            </div>
          </div>

          <div className="home-enter home-enter-delay relative">
            <div className="pointer-events-none absolute right-4 top-4 z-40 inline-flex items-center gap-2 rounded-full border border-[var(--tf-border-mid)] bg-[var(--tf-badge-bg)] px-3 py-1.5 font-mono text-[9px] uppercase tracking-[0.16em] text-[var(--tf-fg-soft)]">
              <span className="h-1.5 w-1.5 rounded-full bg-[var(--tf-accent)]" />
              Vista en vivo
            </div>

            <ShowcaseMedia
              src="/showcase/shu.jpg"
              alt="Ilustración de Shu, de Arknights"
              filter={filter}
              palette={palette}
              cut={cut}
              aspect={1600 / 1044}
              animated
              interactive
              onCutChange={(value) => setCut(Math.max(0.18, Math.min(0.82, value)))}
            />

            <div className="mt-4 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-2">
                <span className="mr-1 text-[11px] text-[var(--tf-fg-faint)]">Filtro</span>
                <div className="flex rounded-lg border border-[var(--tf-border-strong)] bg-[var(--tf-surface-inset)] p-1">
                  {FILTERS.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setFilter(item.id)}
                      className={`rounded-md px-3 py-1.5 text-[11px] font-medium transition-colors ${
                        filter === item.id
                          ? 'bg-[var(--tf-accent)] text-[var(--tf-accent-fg)]'
                          : 'text-[var(--tf-fg-subtle)] hover:text-[var(--tf-fg)]'
                      }`}
                      aria-pressed={filter === item.id}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex items-center gap-2 sm:justify-end">
                <span className="mr-1 text-[11px] text-[var(--tf-fg-faint)]">Color</span>
                <div className="flex items-center gap-2">
                  {SHOWCASE_PALETTES.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setPaletteId(item.id)}
                      className={`h-6 w-6 rounded-full border transition-transform hover:scale-110 ${
                        paletteId === item.id
                          ? 'scale-110 border-[var(--tf-fg)] ring-2 ring-[var(--tf-accent-ring)] ring-offset-2 ring-offset-[var(--tf-bg)]'
                          : 'border-[var(--tf-swatch-border)]'
                      }`}
                      style={{ backgroundColor: item.fg }}
                      aria-label={`Paleta ${PALETTE_LABELS[item.id]}`}
                      aria-pressed={paletteId === item.id}
                    />
                  ))}
                </div>
              </div>
            </div>

            <p className="mt-3 flex items-center gap-2 text-[11px] text-[var(--tf-fg-faint)]">
              <SlidersHorizontal size={13} />
              Arrastra el slash sobre la imagen para comparar el original con el efecto.
            </p>
          </div>
        </section>

        <section
          id="capacidades"
          className="scroll-mt-20 border-t border-[var(--tf-border)] bg-[var(--tf-bg-alt)]"
        >
          <div className="mx-auto max-w-[1480px] px-5 py-24 lg:px-10 lg:py-32">
            <div className="grid gap-10 lg:grid-cols-[0.9fr_1.1fr] lg:gap-20">
              <div>
                <h2 className="font-display max-w-[11ch] text-[clamp(2.8rem,4.6vw,4.5rem)] font-medium leading-[0.95] tracking-[-0.04em]">
                  No es un filtro.
                  <br />
                  Es un editor.
                </h2>
                <p className="mt-7 max-w-[44ch] text-[15px] leading-7 text-[var(--tf-fg-muted)]">
                  TFrame convierte la fotografía en materia editable. Cada panel tiene su
                  propio lenguaje, su paleta y su tiempo; el lienzo se adapta a lo que
                  necesitas mostrar.
                </p>
              </div>

              <div className="lg:pt-2">
                <div className="divide-y divide-[var(--tf-border-soft)] border-y border-[var(--tf-border-soft)]">
                  <article className="grid grid-cols-[34px_1fr] gap-4 py-6 first:pt-5 last:pb-5">
                    <Sparkles size={18} className="mt-0.5 text-[var(--tf-accent-ink)]" />
                    <div>
                      <h3 className="font-display text-[20px] font-medium tracking-[-0.02em]">
                        PixelArt, Matrix y ASCII
                      </h3>
                      <p className="mt-2 max-w-[48ch] text-[14px] leading-6 text-[var(--tf-fg-subtle)]">
                        Tres formas de leer la misma imagen, de los bloques a la lluvia de
                        caracteres. Cada una con su propia animación.
                      </p>
                    </div>
                  </article>

                  <article className="grid grid-cols-[34px_1fr] gap-4 py-6">
                    <LayoutGrid
                      size={18}
                      className="mt-0.5 text-[var(--tf-accent-ink)]"
                    />
                    <div>
                      <h3 className="font-display text-[20px] font-medium tracking-[-0.02em]">
                        Mosaico ajustable
                      </h3>
                      <p className="mt-2 max-w-[48ch] text-[14px] leading-6 text-[var(--tf-fg-subtle)]">
                        Hasta cuatro paneles, cortes en todas direcciones y un slash
                        diagonal que puedes mover hasta encontrar el encuadre.
                      </p>
                    </div>
                  </article>

                  <article className="grid grid-cols-[34px_1fr] gap-4 py-6">
                    <Download size={18} className="mt-0.5 text-[var(--tf-accent-ink)]" />
                    <div>
                      <h3 className="font-display text-[20px] font-medium tracking-[-0.02em]">
                        Salida de estudio
                      </h3>
                      <p className="mt-2 max-w-[48ch] text-[14px] leading-6 text-[var(--tf-fg-subtle)]">
                        GIF, WebM, PNG/WebP y código HTML/CSS o React. Todo se genera en
                        tu navegador.
                      </p>
                    </div>
                  </article>
                </div>
              </div>
            </div>

            <div className="mt-16 grid gap-8 lg:mt-24 lg:grid-cols-[1.15fr_0.85fr] lg:items-end">
              <ShowcaseMedia
                src="/showcase/vivian.jpg"
                alt="Ilustración de Vivian, de Arknights"
                filter="pixelart"
                palette={SHOWCASE_PALETTES[1]}
                cut={0.54}
                aspect={1600 / 900}
              />
              <div className="pb-2">
                <p className="font-display text-[clamp(1.8rem,2.6vw,2.6rem)] font-medium leading-[1.05] tracking-[-0.035em]">
                  Una foto.
                  <br />
                  Otra lectura.
                </p>
                <p className="mt-4 max-w-[30ch] text-[14px] leading-6 text-[var(--tf-fg-subtle)]">
                  El original no desaparece: se convierte en la mitad de la historia.
                  Mueve el corte, cambia la paleta y encuentra el punto exacto.
                </p>
                <Link
                  to="/labs"
                  className="group mt-6 inline-flex items-center gap-2 text-[13px] font-semibold text-[var(--tf-accent-ink)] underline-offset-4 hover:underline"
                >
                  Probar en el editor
                  <ArrowUpRight
                    size={14}
                    className="transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
                  />
                </Link>
              </div>
            </div>
          </div>
        </section>

        <section
          id="flujo"
          className="scroll-mt-20 border-t border-[var(--tf-border)] bg-[var(--tf-bg)]"
        >
          <div className="mx-auto max-w-[1480px] px-5 py-24 lg:px-10 lg:py-32">
            <h2 className="font-display max-w-[15ch] text-[clamp(2.8rem,4.6vw,4.5rem)] font-medium leading-[0.95] tracking-[-0.04em]">
              De una foto a un archivo que se mueve.
            </h2>

            <div className="mt-14 grid gap-14 lg:mt-20 lg:grid-cols-[0.85fr_1.15fr] lg:gap-20">
              <div className="flex flex-col">
                <div className="grid grid-cols-[40px_1fr] gap-5 border-t border-[var(--tf-border-soft)] py-6">
                  <span className="flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--tf-border-mid)] bg-[var(--tf-surface)] text-[var(--tf-accent-ink)]">
                    <Upload size={16} />
                  </span>
                  <div>
                    <h3 className="font-display text-[19px] font-medium tracking-[-0.02em]">
                      Sube
                    </h3>
                    <p className="mt-1.5 text-[14px] leading-6 text-[var(--tf-fg-subtle)]">
                      Arrastra una imagen, pégala o selecciónala. Nada sale de tu
                      navegador.
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-[40px_1fr] gap-5 border-t border-[var(--tf-border-soft)] py-6">
                  <span className="flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--tf-border-mid)] bg-[var(--tf-surface)] text-[var(--tf-accent-ink)]">
                    <SlidersHorizontal size={16} />
                  </span>
                  <div>
                    <h3 className="font-display text-[19px] font-medium tracking-[-0.02em]">
                      Compón
                    </h3>
                    <p className="mt-1.5 text-[14px] leading-6 text-[var(--tf-fg-subtle)]">
                      Divide el lienzo, mueve los cortes, cambia filtros, colores y
                      opacidad por panel.
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-[40px_1fr] gap-5 border-y border-[var(--tf-border-soft)] py-6">
                  <span className="flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--tf-border-mid)] bg-[var(--tf-surface)] text-[var(--tf-accent-ink)]">
                    <Download size={16} />
                  </span>
                  <div>
                    <h3 className="font-display text-[19px] font-medium tracking-[-0.02em]">
                      Exporta
                    </h3>
                    <p className="mt-1.5 text-[14px] leading-6 text-[var(--tf-fg-subtle)]">
                      Descarga un GIF, un vídeo WebM, una imagen o el componente exacto
                      para tu web.
                    </p>
                  </div>
                </div>
              </div>

              <div className="overflow-hidden rounded-2xl border border-[var(--tf-border-strong)] bg-[var(--tf-surface-inset)]">
                <div className="flex flex-wrap gap-2 border-b border-[var(--tf-border-soft)] px-5 py-4">
                  {['GIF', 'WebM', 'PNG', 'WebP', 'HTML/CSS', 'React'].map((format) => (
                    <span
                      key={format}
                      className="rounded-md border border-[var(--tf-border-mid)] bg-[var(--tf-surface-raised)] px-2.5 py-1 font-mono text-[10px] tracking-[0.06em] text-[var(--tf-fg-soft)]"
                    >
                      {format}
                    </span>
                  ))}
                </div>
                <pre className="overflow-x-auto p-5 font-mono text-[11px] leading-6 text-[var(--tf-fg-muted)] sm:p-7">
                  <code>{`// tframe-art.tsx
export default function TFrameArt() {
  return (
    <div className="tframe">
      <span style={{ color: '#c8ff4d' }}>
        ｱｲｳｴｵ 01001
      </span>
    </div>
  )
}`}</code>
                </pre>
                <div className="flex items-center justify-between gap-3 border-t border-[var(--tf-border-soft)] px-5 py-4 text-[11px] text-[var(--tf-fg-faint)]">
                  <span className="inline-flex items-center gap-2">
                    <Code2 size={13} className="text-[var(--tf-accent-ink)]" />
                    Código autocontenido
                  </span>
                  <span className="font-mono text-[10px]">export · copy</span>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section
          id="ejemplos"
          className="scroll-mt-20 border-t border-[var(--tf-border)] bg-[var(--tf-bg-alt)]"
        >
          <div className="mx-auto max-w-[1480px] px-5 py-24 lg:px-10 lg:py-32">
            <div className="grid gap-14 lg:grid-cols-[0.82fr_1.18fr] lg:items-center lg:gap-20">
              <div>
                <h2 className="font-display max-w-[10ch] text-[clamp(2.8rem,4.6vw,4.5rem)] font-medium leading-[0.95] tracking-[-0.04em]">
                  La misma imagen.
                  <br />
                  Otra vida.
                </h2>
                <p className="mt-7 max-w-[38ch] text-[15px] leading-7 text-[var(--tf-fg-muted)]">
                  Retratos, paisajes, detalle. TFrame no pide una foto especial: pide una
                  imagen y devuelve una lectura distinta de ella.
                </p>

                <div className="mt-8 flex flex-wrap gap-2">
                  {FILTERS.map((item) => (
                    <Link
                      key={item.id}
                      to="/labs"
                      className="rounded-md border border-[var(--tf-border-mid)] bg-[var(--tf-surface-raised)] px-3 py-1.5 text-[11px] text-[var(--tf-fg-soft)] transition-colors hover:border-[var(--tf-accent-border)] hover:text-[var(--tf-fg)]"
                    >
                      {item.label}
                    </Link>
                  ))}
                </div>

                <Link
                  to="/labs"
                  className="group mt-9 inline-flex items-center gap-2 text-[13px] font-semibold text-[var(--tf-accent-ink)] underline-offset-4 hover:underline"
                >
                  Probar con una foto
                  <ArrowUpRight
                    size={14}
                    className="transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
                  />
                </Link>
              </div>

              <div className="relative mx-auto w-full max-w-[560px]">
                <div className="pointer-events-none absolute left-4 top-4 z-40 rounded-full border border-[var(--tf-border-mid)] bg-[var(--tf-badge-bg)] px-3 py-1.5 font-mono text-[9px] uppercase tracking-[0.14em] text-[var(--tf-fg-soft)]">
                  ASCII · Ámbar
                </div>
                <ShowcaseMedia
                  src="/showcase/opera.jpg"
                  alt="Ilustración de T.M. Opera O, de Arknights"
                  filter="ascii"
                  palette={SHOWCASE_PALETTES[2]}
                  cut={0.46}
                  aspect={1000 / 1333}
                />
              </div>
            </div>
          </div>
        </section>

        <section className="border-t border-[var(--tf-border)] bg-[var(--tf-bg)]">
          <div className="mx-auto flex max-w-[1480px] flex-col items-start justify-between gap-8 px-5 py-24 lg:flex-row lg:items-end lg:px-10 lg:py-32">
            <h2 className="font-display max-w-[18ch] text-[clamp(2.8rem,4.8vw,4.8rem)] font-medium leading-[0.95] tracking-[-0.04em]">
              Tu foto ya tiene una segunda lectura.
            </h2>
            <Link
              to="/labs"
              className="group inline-flex shrink-0 items-center gap-2 rounded-lg bg-[var(--tf-accent)] px-5 py-3.5 text-[13px] font-semibold text-[var(--tf-accent-fg)] transition-transform hover:-translate-y-0.5 active:translate-y-0"
            >
              Abrir el editor
              <ArrowUpRight
                size={15}
                className="transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
              />
            </Link>
          </div>
        </section>
      </main>

      <footer className="border-t border-[var(--tf-border)] bg-[var(--tf-bg-alt)]">
        <div className="mx-auto grid max-w-[1480px] gap-10 px-5 py-12 lg:grid-cols-[1fr_auto] lg:items-end lg:px-10">
          <div>
            <div className="flex items-center gap-2.5">
              <Frame
                size={17}
                className="text-[var(--tf-accent-ink)]"
                strokeWidth={1.8}
              />
              <span className="font-display text-[18px] font-semibold tracking-[-0.03em]">
                TFrame
              </span>
            </div>
            <p className="mt-2 max-w-[36ch] text-[13px] leading-6 text-[var(--tf-fg-faint)]">
              Fotografía convertida en un sistema visual editable, dentro del navegador.
            </p>
            <p className="mt-5 text-[10px] leading-5 text-[var(--tf-fg-faint)]">
              Arte de ejemplo: Arknights — Shu, Vivian y T.M. Opera O.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-6 text-[12px] text-[var(--tf-fg-subtle)]">
            <Link className="transition-colors hover:text-[var(--tf-fg)]" to="/labs">
              Editor
            </Link>
            <Link className="transition-colors hover:text-[var(--tf-fg)]" to="/">
              Inicio
            </Link>
            <span className="text-[var(--tf-fg-dim)]">© 2026 TFrame</span>
          </div>
        </div>
      </footer>
    </div>
  )
}
