import './App.css'
import { useEffect, useRef, useState } from 'react'
import { createSpineModel, type SpineModel } from './utils/SpineModel.ts'
import { createWebglHandler, type WebglHandler } from './utils/WebglHandler.ts'
import modelList from './model_list.json'

// Match this to whether the atlas was exported with premultiplied alpha.
const premultipliedAlpha = true

export default function App() {
  const modelRef = useRef<SpineModel | null>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const loaderRef = useRef<WebglHandler>(null)
  const [selectedFiles, setSelectedFiles] = useState<File[]>([])
  const [animationList, setAnimationList] = useState<spine.Animation[]>([])
  const [skinList, setSkinList] = useState<spine.Skin[]>([])
  const [filePath, setFilelPath] = useState<string>()

  let modelPath: string
  let atlasPath: string

  useEffect(() => {
    if (selectedFiles.length != 0) {
      // Find a JSON file that has the expected matching atlas.
      const modelFile = selectedFiles.find((file) => {
        if (file.webkitRelativePath.endsWith('.json')) return file
        if (file.webkitRelativePath.endsWith('.bytes')) return file
      })

      const atlasFile = selectedFiles.find((file) => {
        if (file.webkitRelativePath.endsWith('.atlas.txt')) return file
      })

      if (!modelFile || !atlasFile) return
      modelPath = modelFile.webkitRelativePath
      atlasPath = atlasFile.webkitRelativePath
    } else
      if (filePath) {
        modelPath = `${filePath}.json`
        atlasPath = `${filePath}.atlas.txt`

      } else return

    const canvas = canvasRef.current
    if (!canvas) return

    const loader = createWebglHandler(canvas)
    loaderRef.current = loader
    const objectUrls = selectedFiles.map((file) => {
      const url = URL.createObjectURL(file)
      loader.assets.setRawDataURI(file.webkitRelativePath, url)
      return url
    })

    modelPath.endsWith('.json') ?
      loader.assets.loadText(modelPath) :
      loader.assets.loadBinary(modelPath)
    loader.assets.loadTextureAtlas(atlasPath)

    // Once loading is complete:
    let frameId = 0
    let disposed = false

    const load = () => {
      if (disposed) return

      if (loader.assets.hasErrors()) {
        console.error('Could not load Spine assets:', loader.assets.getErrors())
        return
      }

      if (!loader.assets.isLoadingComplete()) {
        frameId = requestAnimationFrame(load)
        return
      }

      try {
        const model = createSpineModel(loader.assets, {
          dataPath: modelPath,
          atlasPath: atlasPath,
          animation: 'idle',
        })
        modelRef.current = model

        setAnimationList(model.skeletonData.animations)
        setSkinList(model.skeletonData.skins)
        model.skeleton.setToSetupPose()
        model.skeleton.updateWorldTransform()
        const offset = new spine.Vector2()
        const size = new spine.Vector2()
        model.skeleton.getBounds(offset, size, [])

        if (size.x <= 0 || size.y <= 0) {
          throw new Error('The model.skeleton has invalid bounds.')
        }

        let lastTime = performance.now() / 1000

        const render = () => {
          if (disposed) return

          const pixelRatio = window.devicePixelRatio || 1
          const width = Math.max(1, Math.round(canvas.clientWidth * pixelRatio))
          const height = Math.max(1, Math.round(canvas.clientHeight * pixelRatio))

          if (canvas.width !== width || canvas.height !== height) {
            canvas.width = width
            canvas.height = height
          }

          loader.gl.viewport(0, 0, width, height)

          const centerX = offset.x + size.x / 2
          const centerY = offset.y + size.y / 2

          loader.camera.setViewport(width, height)
          loader.camera.position.x = centerX
          loader.camera.position.y = centerY

          const zoom = Math.max(size.x / width, size.y / height) * 1.3
          loader.camera.zoom = zoom

          const now = performance.now() / 1000
          model.animationState.update(Math.min(now - lastTime, 0.1))
          lastTime = now
          model.animationState.apply(model.skeleton)
          model.skeleton.updateWorldTransform()

          loader.renderer.begin()
          loader.renderer.drawSkeleton(model.skeleton, premultipliedAlpha)
          loader.renderer.end()

          frameId = requestAnimationFrame(render)
        }
        render()
      } catch (error) {
        console.error('Could not initialize the Spine model:', error)
      }
    }
    frameId = requestAnimationFrame(load)

    return () => {
      disposed = true
      objectUrls.forEach(URL.revokeObjectURL)
      cancelAnimationFrame(frameId)
    }
  }, [selectedFiles, filePath])


  return (
    <div>
      <div className='container'>
        {/* <label htmlFor="file">
          <input id='file'
            type="file" webkitdirectory='true' multiple
            onChange={(event) => {
              setSelectedFiles(Array.from(event.currentTarget.files ?? []))
              setFilelPath('')
            }}
          /> Load from disk
        </label> */}
        <select name="" id="" onChange={(event) => {
          setFilelPath(event.currentTarget.value)
          setSelectedFiles([])
        }}>
          <option value="" disabled>choose builtin model</option>
          {modelList.map((path) => (
            <option value={path} key={path}>
              {path}
            </option>
          ))}

        </select>
        <select
          onChange={(event) => {
            const model = modelRef.current
            const name = event.currentTarget.value
            if (name == 'none') model?.animationState.setEmptyAnimation(0, 0.5)
            else model?.animationState.setAnimation(0, name, true)
            model?.skeleton.setToSetupPose()
          }}
        >
          <option value="none">none</option>
          {animationList
            .map((item) => (
              <option key={item.name} value={item.name}>
                {item.name}
              </option>
            ))}
        </select>
        <select
          onChange={(event) => {
            const skeleton = modelRef.current?.skeleton
            const loader = loaderRef.current
            if (!loader) return
            if (!skeleton) return

            skeleton.setSkinByName(event.currentTarget.value)
            skeleton.setToSetupPose()
          }}
        >
          {skinList
            .filter((item) => item.name != 'body')
            .map((item) => (
              <option key={item.name} value={item.name}>
                {item.name}
              </option>
            ))}
        </select>
      </div>
      <canvas ref={canvasRef} className="player" />
    </div>
  )
}