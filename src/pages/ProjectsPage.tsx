/** Gestor local de proyectos y versiones. */
import { Link } from 'react-router-dom'
import {
  ChevronDown,
  ChevronRight,
  Download,
  FolderOpen,
  Plus,
  Settings,
  Trash2,
  Upload,
} from 'lucide-react'
import { useI18n } from '@/i18n/useI18n'
import { useProjectsPage } from '@/pages/useProjectsPage'

function formatDate(value: number): string {
  return new Date(value).toLocaleString()
}

export function ProjectsPage() {
  const { t } = useI18n()
  const {
    projects,
    expandedId,
    versions,
    status,
    fileRef,
    total,
    openImport,
    onFileChange,
    toggleExpanded,
    createManualVersion,
    restoreVersion,
    renameProject,
    removeProject,
    removeVersion,
    exportAll,
    exportProject,
  } = useProjectsPage()

  return (
    <div className="min-h-dvh bg-[#080a09] px-5 py-10 text-[#f0f2ea]">
      <div className="mx-auto max-w-[1180px]">
        <header className="mb-10 flex flex-wrap items-end justify-between gap-4">
          <div>
            <Link
              to="/"
              className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#8d978f] hover:text-[#c8ff4d]"
            >
              ← TFRAMES
            </Link>
            <h1 className="font-display mt-3 text-[42px] font-medium tracking-[-0.04em]">
              {t('projectsTitle')}
            </h1>
            <p className="mt-2 text-sm text-[#9aa59c]">
              {total} {total === 1 ? t('projectsSavedOne') : t('projectsSavedMany')}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Link to="/config" className="term-topbar-button">
              <Settings size={14} />
              {t('settings')}
            </Link>
            <button
              type="button"
              data-testid="projects-import"
              onClick={openImport}
              className="term-topbar-button"
            >
              <Upload size={14} />
              {t('import')}
            </button>
            <button
              type="button"
              data-testid="projects-export-all"
              onClick={exportAll}
              disabled={projects.length === 0}
              className="term-topbar-button"
            >
              <Download size={14} />
              {t('exportAll')}
            </button>
            <Link
              to="/labs"
              className="inline-flex items-center gap-2 rounded-lg bg-[#c8ff4d] px-4 py-2 text-[12px] font-semibold text-[#080a09]"
            >
              <Plus size={14} />
              {t('newProject')}
            </Link>
          </div>
        </header>

        {status && (
          <div className="mb-5 rounded border border-[#c8ff4d]/30 bg-[#c8ff4d]/10 px-3 py-2 font-mono text-[10px] uppercase tracking-[0.12em] text-[#dcff9a]">
            {status}
          </div>
        )}

        {projects.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[#2b322d] p-12 text-center text-sm text-[#8d978f]">
            {t('projectsEmpty')}
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            {projects.map((project) => {
              const expanded = expandedId === project.id
              const projectVersions = expanded ? versions : []
              return (
                <article
                  key={project.id}
                  data-testid="project-card"
                  className="overflow-hidden rounded-xl border border-[#252b27] bg-[#0b0e0c]"
                >
                  <div className="flex flex-wrap items-center gap-4 p-4">
                    <button
                      type="button"
                      data-testid={`project-expand-${project.id}`}
                      onClick={() => toggleExpanded(project.id)}
                      className="flex h-8 w-8 items-center justify-center rounded border border-[#2b322d] bg-[#151917] text-[#9aa59c]"
                      aria-label={t('versionsAria')}
                    >
                      {expanded ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                    </button>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <h2 className="truncate text-[15px] text-[#f0f2ea]">
                          {project.name}
                        </h2>
                        <span className="rounded border border-[#c8ff4d]/35 bg-[#c8ff4d]/10 px-1.5 py-0.5 font-mono text-[8px] tracking-[0.12em] text-[#dcff9a]">
                          {project.type}
                        </span>
                      </div>
                      <div className="mt-1 font-mono text-[9px] uppercase tracking-[0.08em] text-[#7f8a81]">
                        {project.document.layers.length} {t('layers')} ·{' '}
                        {project.versionCount} {t('versions')} · {t('updated')}{' '}
                        {formatDate(project.updatedAt)}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => renameProject(project)}
                        className="term-secondary-button w-auto px-3"
                      >
                        {t('rename')}
                      </button>
                      <button
                        type="button"
                        onClick={() => void createManualVersion(project)}
                        className="term-secondary-button w-auto px-3"
                      >
                        {t('saveVersion')}
                      </button>
                      <Link
                        to={`/labs/${project.id}`}
                        data-testid={`project-open-${project.id}`}
                        className="term-secondary-button w-auto px-3"
                      >
                        <FolderOpen size={13} />
                        {t('open')}
                      </Link>
                      <button
                        type="button"
                        onClick={() => exportProject(project)}
                        className="term-icon-button"
                        aria-label={t('exportProject')}
                      >
                        <Download size={13} />
                      </button>
                      <button
                        type="button"
                        onClick={() => removeProject(project)}
                        className="term-icon-button text-[#e18b8b]"
                        aria-label={t('deleteProject')}
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </div>

                  {expanded && (
                    <div className="border-t border-[#202622] bg-[#080a09] p-4">
                      <h3 className="mb-3 text-[9px] uppercase tracking-[0.18em] text-[#8d978f]">
                        {t('versionsTitle')}
                      </h3>
                      {projectVersions.length === 0 ? (
                        <p className="text-[11px] text-[#7f8a81]">{t('noVersions')}</p>
                      ) : (
                        <div className="flex flex-col divide-y divide-[#202622]">
                          {projectVersions.map((version) => (
                            <div
                              key={version.id}
                              className="flex flex-wrap items-center gap-3 py-2"
                            >
                              <div className="min-w-0 flex-1">
                                <div className="text-[11px] text-[#e7ece5]">
                                  {version.label}
                                </div>
                                <div className="font-mono text-[9px] text-[#7f8a81]">
                                  {formatDate(version.createdAt)}
                                </div>
                              </div>
                              <button
                                type="button"
                                onClick={() => void restoreVersion(project, version)}
                                className="rounded border border-[#2b322d] px-2 py-1 text-[10px] text-[#b7c0b7] hover:border-[#c8ff4d]/50"
                              >
                                {t('restore')}
                              </button>
                              <button
                                type="button"
                                onClick={() => removeVersion(project, version)}
                                className="flex h-6 w-6 items-center justify-center rounded text-[#e18b8b] hover:bg-[#e18b8b]/10"
                                aria-label={t('deleteVersion')}
                              >
                                <Trash2 size={12} />
                              </button>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </article>
              )
            })}
          </div>
        )}

        <input
          ref={fileRef}
          type="file"
          accept="application/json,.json"
          className="hidden"
          data-testid="projects-import-input"
          onChange={onFileChange}
        />
      </div>
    </div>
  )
}
