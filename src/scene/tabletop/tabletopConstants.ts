/** Shared layout constants for Mode 1 (Seated at the oak table). */

/** Top surface of the long oak tavern table. */
export const TABLE_SURFACE_Y = 0.91;
/** Local origin of the tabletop map group (flush above oak tabletop, leaving room in front for dice). */
export const MAP_ORIGIN: readonly [number, number, number] = [0, 0.922, -0.22];
export const MAP_WIDTH = 0.94;
export const MAP_DEPTH = 0.62;
/** Maximum miniature relief height (meters). */
export const MAX_RELIEF = 0.085;
/** Thickness of the diorama base slab under relief zero. */
export const BASE_SLAB = 0.016;

/** Eye height used by the scry first-person camera. */
export const SCRY_EYE_HEIGHT = 1.7;
/**
 * The real-scale world is rendered in the same R3F scene but far away from the
 * tavern interior so the two layers can never visually overlap.
 */
export const SCRY_WORLD_OFFSET_X = 4000;

export const TRANSITION_SECONDS = 1.2;

/** Seated camera pose matching SeatedFirstPersonCamera at Table One. */
export const SEAT_CAMERA_POSITION: readonly [number, number, number] = [0, 1.74, 1.88];
export const SEAT_CAMERA_TARGET: readonly [number, number, number] = [0, 1.06, -0.35];
export const SEAT_FOV = 48;
