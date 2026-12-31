export interface SpineModel {
  skeleton: spine.Skeleton
  animationState: spine.AnimationState
  skeletonData: spine.SkeletonData
}

interface SpineModelOptions {
  dataPath: string
  atlasPath: string
  skin?: string
  animation?: string
  loop?: boolean
  x?: number
  y?: number
  scale?: number
}

export function createSpineModel(
  assets: spine.webgl.AssetManager,
  options: SpineModelOptions,
): SpineModel {
  const modelUrl = options.dataPath
  const atlasUrl = options.atlasPath

  const atlas = assets.get(atlasUrl) as spine.TextureAtlas
  const attachmentLoader = new spine.AtlasAttachmentLoader(atlas)
  const skeletonData =
    modelUrl.endsWith('json')
      ? new spine.SkeletonJson(attachmentLoader)
        .readSkeletonData(assets.get(modelUrl))
      : new spine.SkeletonBinary(attachmentLoader)
        .readSkeletonData(assets.get(modelUrl) as Uint8Array)

  const skeleton = new spine.Skeleton(skeletonData)

  if (options.skin) skeleton.setSkinByName(options.skin)
  else skeleton.setSkin(skeletonData.skins[skeletonData.skins.length - 1])
  skeleton.setToSetupPose()
  skeleton.setSlotsToSetupPose()

  skeleton.x = options.x ?? 0
  skeleton.y = options.y ?? 0
  skeleton.scaleX = options.scale ?? 1
  skeleton.scaleY = options.scale ?? 1

  const animationState = new spine.AnimationState(
    new spine.AnimationStateData(skeletonData),
  )

  if (options.animation) {
    if (skeletonData.findAnimation(options.animation)) {
      animationState.setAnimation(0, options.animation, options.loop ?? true)
    }
  }

  return { skeleton, animationState, skeletonData }
}