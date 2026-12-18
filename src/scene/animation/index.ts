export {
  HUMANOID_BONE_NAMES,
  HumanoidRig,
  RigPose,
  createBoneRecord,
  createLocalPose,
  mapHumanoidBones,
  normalizeBoneKey,
  type BindPoseSnapshot,
  type BoneMap,
  type BoneMapResult,
  type CharacterFrame,
  type EyeBones,
  type HumanoidBoneName,
  type HumanoidRigOptions,
  type LocalPose,
} from './boneMapper';

export {
  ANIMATION_STATES,
  CharacterAnimationController,
  mapClipsToStates,
  type AnimationState,
  type AnimationUpdateParams,
  type CharacterAnimationOptions,
  type ClipStateMap,
  type SocketName,
} from './CharacterAnimationController';
