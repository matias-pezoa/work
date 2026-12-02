/**
 * Guardar / abrir el proyecto nativo (.mpp, io/project.ts). "Abrir" acepta
 * tambien un vector exportado por la plataforma (SVG, DXF, AI, PDF): si trae
 * el proyecto incrustado, se recupera editable. Ademas registra el proyecto
 * actual para que cada export lo incruste (`setProjectEmbed`).
 */
import { useEffect, useId, useState } from 'react'
import { useAppStore } from '../state/store'
import {
  findEmbeddedProject,
  parseProject,
  projectChunks,
  PROJECT_EXTENSION,
  serializeProject,
} from '../io/project'
import { setProjectEmbed } from '../io/exportLaser'
import { lumToPreviewUrl } from '../io/importImage'
import { triggerDownload } from '../io/download'
import { surnameSlug } from '../geometry/laserSpecimens'

const OPEN_ACCEPT = `${PROJECT_EXTENSION},.svg,.dxf,.ai,.pdf,application/json`

export function ProjectControls() {
  const loadProject = useAppStore((s) => s.loadProject)
  const surname = useAppStore((s) => s.specimenSurname)
  const [msg, setMsg] = useState<{ text: string; error: boolean } | null>(null)
  const inputId = useId()

  // cada vector exportado lleva el proyecto tal como esta al exportar.
  useEffect(() => {
    setProjectEmbed(() => projectChunks(serializeProject(useAppStore.getState())))
    return () => setProjectEmbed(null)
  }, [])

  const save = () => {
    const who = surnameSlug(surname)
    const name = `${who ? `${who}_` : ''}proyecto${PROJECT_EXTENSION}`
    triggerDownload(
      new Blob([serializeProject(useAppStore.getState())], { type: 'application/json' }),
      name,
    )
    setMsg({ text: `Guardado: ${name}`, error: false })
  }

  const open = async (file: File) => {
    try {
      const text = await file.text()
      const isProject = /\.(mpp|json)$/i.test(file.name)
      const projectText = isProject ? text : findEmbeddedProject(text)
      if (!projectText) {
        setMsg({
          text: 'Este archivo no trae el proyecto (se exporto antes de esta version o con otro programa): solo tiene lineas, no los parametros. Para usar su contorno, importalo en "Base personalizada".',
          error: true,
        })
        return
      }
      const p = parseProject(projectText)
      if (p.laserImage && !p.laserImage.previewUrl)
        p.laserImage = {
          ...p.laserImage,
          previewUrl: lumToPreviewUrl(
            p.laserImage.width,
            p.laserImage.height,
            p.laserImage.lum,
          ),
        }
      loadProject(p)
      setMsg({ text: `Proyecto abierto: ${file.name}`, error: false })
    } catch (e) {
      setMsg({
        text: e instanceof Error ? e.message : 'No se pudo abrir el archivo.',
        error: true,
      })
    }
  }

  return (
    <div className="project-controls">
      <div className="seg">
        <button type="button" onClick={save}>
          Guardar proyecto
        </button>
        <label htmlFor={inputId} className="seg-label">
          Abrir proyecto
        </label>
      </div>
      <input
        id={inputId}
        type="file"
        accept={OPEN_ACCEPT}
        style={{ display: 'none' }}
        onChange={(e) => {
          const file = e.target.files?.[0]
          e.target.value = '' // permite volver a abrir el mismo archivo
          if (file) void open(file)
        }}
      />
      {msg && <p className={msg.error ? 'hint error' : 'hint'}>{msg.text}</p>}
    </div>
  )
}
