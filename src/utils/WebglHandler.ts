export interface WebglHandler {
    gl: WebGLRenderingContext
    context: spine.webgl.ManagedWebGLRenderingContext
    renderer: spine.webgl.SceneRenderer
    assets: spine.webgl.AssetManager
    camera: spine.webgl.OrthoCamera
}

export function createWebglHandler(canvas: HTMLCanvasElement): WebglHandler {
    const context = new spine.webgl.ManagedWebGLRenderingContext(canvas, { alpha: true, })
    const gl = context.gl
    gl.clearColor(0, 0, 0, 0)
    gl.clear(context.gl.COLOR_BUFFER_BIT)

    const renderer = new spine.webgl.SceneRenderer(canvas, context, true)
    return {
        context, renderer, gl,
        assets: new spine.webgl.AssetManager(context),
        camera: renderer.camera
    }
}