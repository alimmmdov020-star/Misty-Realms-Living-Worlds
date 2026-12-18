/**
 * Pure `node:test` unit tests for the tavern physics & interaction engine.
 * Run with:  npm run test:physics     (node --import tsx --test src/engine/physics/tavernPhysics.test.ts)
 */
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { PerspectiveCamera, Vector3 } from 'three';
import {
  TIMBER_LOBBY_WORLD_REGISTRY as REG,
  type BarkeepStateId,
  type TavernEngineFrame,
  type TavernEvent,
} from '../tavernInteractionContract';
import { createTavernLayoutStore } from '../../store/useTavernLayoutStore';
import { TavernPhysicsEngineImpl, type TavernEngineOptions } from './TavernPhysicsEngineImpl';
import { PLAYER_HEIGHT, PLAYER_RADIUS, MAX_STEP_HEIGHT, TavernCollisionWorld } from './TavernCollisionWorld';

const DT = 1 / 60;

function makeEngine(opts: TavernEngineOptions = {}) {
  const store = createTavernLayoutStore();
  const events: TavernEvent[] = [];
  const engine = new TavernPhysicsEngineImpl({
    layoutStore: store,
    hooks: { onEvent: (e) => events.push({ ...e }) },
    ...opts,
  });
  return { engine, store, events };
}

function run(engine: TavernPhysicsEngineImpl, seconds: number, each?: (f: TavernEngineFrame) => void): TavernEngineFrame {
  let frame = engine.getFrame();
  const n = Math.round(seconds / DT);
  for (let i = 0; i < n; i++) {
    frame = engine.update(DT);
    if (each) each(frame);
  }
  return frame;
}

/** No solid collider may overlap the standing capsule (above step height). */
function assertNoClipping(engine: TavernPhysicsEngineImpl, label: string): void {
  const p = engine.controller.position;
  const pen = engine.world.penetration(p.x, p.z, PLAYER_RADIUS, p.y + MAX_STEP_HEIGHT + 0.001, p.y + PLAYER_HEIGHT, 'player');
  assert.ok(pen < 0.03, `${label}: capsule clips geometry by ${pen.toFixed(3)} m at (${p.x.toFixed(2)}, ${p.y.toFixed(2)}, ${p.z.toFixed(2)})`);
}

describe('registry contract', () => {
  it('exposes the required world coordinates', () => {
    assert.deepEqual(REG.groundFloor.x, [-7.1, 6.8]);
    assert.deepEqual(REG.groundFloor.z, [-9.5, 9.2]);
    assert.deepEqual([...REG.spawn.position], [0, 0, 5.95]);
    assert.equal(REG.stairs.endY, 3.42);
    assert.equal(REG.doors.length, 7);
    assert.deepEqual([...REG.beds[0].position], [-5.65, 0, -8.1]);
    assert.equal(REG.beds[1].lyingYaw, -Math.PI / 2);
    assert.deepEqual([...REG.barCounter.tapPos], [0.95, 1.16, -3.55]);
    assert.deepEqual(
      REG.tables.map((t) => [...t.position]),
      [[-3.9, 0, 3.2], [-0.15, 0, 2.45], [2.95, 0, 3.2]],
    );
  });
});

describe('TavernCollisionWorld / capsule controller', () => {
  it('stops the player at the west wall and slides along it', () => {
    const { engine } = makeEngine({ spawnProps: false });
    engine.teleportPlayer(-5, 0, 7, Math.PI / 2);
    engine.setMoveInput(0, 1, false); // forward = -X
    run(engine, 3, () => assertNoClipping(engine, 'west wall'));
    const x1 = engine.controller.position.x;
    assert.ok(x1 >= -7.1 + PLAYER_RADIUS - 0.03, `x=${x1}`);
    assert.ok(x1 < -6.6, 'player should be pressed against the wall');

    // diagonal into the wall: x stays clamped, z keeps advancing (slide along contact normal)
    engine.teleportPlayer(-6.5, 0, 7, Math.PI / 2);
    engine.setMoveInput(-1, 1, false); // forward(-X) + strafe left (= +Z side for yaw PI/2 is toward +Z)
    const z0 = engine.controller.position.z;
    run(engine, 1.5, () => assertNoClipping(engine, 'wall slide'));
    const p = engine.controller.position;
    assert.ok(p.x >= -7.1 + PLAYER_RADIUS - 0.03);
    assert.ok(Math.abs(p.z - z0) > 1.0, `expected slide along the wall, moved ${Math.abs(p.z - z0).toFixed(2)} m`);
  });

  it('cannot walk through a table or its chairs', () => {
    const { engine } = makeEngine();
    engine.teleportPlayer(0, 0, 5.95, 0);
    engine.setMoveInput(0, 1, true); // run north into table-2
    run(engine, 5, () => assertNoClipping(engine, 'table-2'));
    const p = engine.controller.position;
    assert.ok(p.z > 2.91 + 0.3, `player stopped south of table-2, z=${p.z.toFixed(2)}`);
  });

  it('cannot walk through the bar counter or the fireplace', () => {
    const { engine } = makeEngine({ spawnProps: false });
    engine.teleportPlayer(3.0, 0, 0, 0);
    engine.setMoveInput(0, 1, true);
    run(engine, 4, () => assertNoClipping(engine, 'bar'));
    assert.ok(engine.controller.position.z >= -2.95 + PLAYER_RADIUS - 0.03, `z=${engine.controller.position.z}`);

    engine.teleportPlayer(-4.5, 0, 0.5, Math.PI / 2);
    engine.setMoveInput(0, 1, true);
    run(engine, 4, () => assertNoClipping(engine, 'fireplace'));
    assert.ok(engine.controller.position.x >= -6.2 + PLAYER_RADIUS - 0.03, `x=${engine.controller.position.x}`);
  });

  it('closed doors block, open doors let the player through (dynamic leaf collider)', () => {
    const { engine, store } = makeEngine({ spawnProps: false });
    // closed entry doors
    engine.teleportPlayer(0, 0, 8.0, Math.PI);
    engine.setMoveInput(0, 1, false); // forward = +Z
    run(engine, 2.5, () => assertNoClipping(engine, 'closed entry'));
    assert.ok(engine.controller.position.z < 9.2, `blocked by closed doors, z=${engine.controller.position.z.toFixed(2)}`);

    store.getState().setDoorOpen('Door_Entry_L', true);
    store.getState().setDoorOpen('Door_Entry_R', true);
    engine.setMoveInput(0, 0, false);
    // the leaf meets the player: they are nudged aside (never clipped) and the doors finish opening
    const f = run(engine, 2.0, () => assertNoClipping(engine, 'door push'));
    assert.ok(f.doors.Door_Entry_L.angle > 1.7 && f.doors.Door_Entry_R.angle > 1.7, 'doors swung open');
    engine.teleportPlayer(0, 0, 8.0, Math.PI);
    engine.setMoveInput(0, 1, false);
    run(engine, 2.5, () => assertNoClipping(engine, 'open entry'));
    assert.ok(engine.controller.position.z > 9.6, `walked out onto the porch, z=${engine.controller.position.z.toFixed(2)}`);

    // guest room 01
    engine.teleportPlayer(-5.65, 0, -5.4, 0);
    engine.setMoveInput(0, 1, false);
    run(engine, 2, () => assertNoClipping(engine, 'room 01 closed'));
    assert.ok(engine.controller.position.z > -6.6 + PLAYER_RADIUS - 0.05, 'Door_Room_01 blocks while closed');
    engine.teleportPlayer(-5.0, 0, -4.2, 0); // step out of the swing arc, then open the door
    store.getState().toggleDoor('Door_Room_01');
    engine.setMoveInput(0, 0, false);
    run(engine, 1.5);
    engine.teleportPlayer(-5.65, 0, -5.4, 0);
    engine.setMoveInput(0, 1, false);
    run(engine, 2.5, () => assertNoClipping(engine, 'room 01 open'));
    assert.ok(engine.controller.position.z < -7.0, `entered the guest room, z=${engine.controller.position.z.toFixed(2)}`);
  });

  it('a swinging door stalls instead of clipping through a player standing in its arc', () => {
    const { engine, store } = makeEngine({ spawnProps: false });
    engine.teleportPlayer(-5.6, 0, -5.9, 0); // inside the swing arc of Door_Room_01
    store.getState().setDoorOpen('Door_Room_01', true);
    let blocked = false;
    run(engine, 1.5, (f) => {
      if (f.doors.Door_Room_01.blocked) blocked = true;
      assertNoClipping(engine, 'door swing');
    });
    assert.ok(blocked || engine.getFrame().doors.Door_Room_01.angle > 1.7);
  });

  it('climbs the east ramp to the 2F balcony (Y = 3.42) and stays there', () => {
    const { engine } = makeEngine({ spawnProps: false });
    engine.teleportPlayer(5.8, 0, 7.5, 0);
    engine.setMoveInput(0, 1, true);
    let sawStairs = false;
    let maxY = 0;
    const frame = run(engine, 9, (f) => {
      if (f.player.onStairs) sawStairs = true;
      maxY = Math.max(maxY, engine.controller.position.y);
      assertNoClipping(engine, 'stairs');
    });
    assert.ok(sawStairs, 'player walked on the stairs');
    assert.ok(Math.abs(engine.controller.position.y - 3.42) < 0.02, `top reached, y=${engine.controller.position.y.toFixed(3)}`);
    assert.ok(maxY < 3.45, 'no bouncing above the landing');
    assert.equal(frame.player.floorLevel, 2);
    assert.ok(engine.controller.grounded);
  });

  it('balcony railings keep the player on the 2F walkway; falling lands on the floor', () => {
    const { engine } = makeEngine({ spawnProps: false });
    // gallery west rail (x = 4.5)
    engine.teleportPlayer(5.8, 3.42, -2.5, Math.PI / 2);
    engine.setMoveInput(0, 1, true);
    run(engine, 3, () => assertNoClipping(engine, 'gallery rail'));
    assert.ok(engine.controller.position.x > 4.5 + PLAYER_RADIUS - 0.05, `x=${engine.controller.position.x}`);
    assert.ok(Math.abs(engine.controller.position.y - 3.42) < 0.02, 'did not fall');

    // hallway south rail (z = -4.2)
    engine.teleportPlayer(0, 3.42, -6, Math.PI);
    engine.setMoveInput(0, 1, true); // toward +Z
    run(engine, 3, () => assertNoClipping(engine, 'hall rail'));
    assert.ok(engine.controller.position.z < -4.3, `z=${engine.controller.position.z}`);
    assert.ok(Math.abs(engine.controller.position.y - 3.42) < 0.02);

    // a real jump over the rail drops the player to the ground floor
    engine.teleportPlayer(0, 3.42, -5.2, Math.PI);
    engine.setMoveInput(0, 1, true);
    let jumped = false;
    run(engine, 4, () => {
      if (!jumped && engine.controller.position.z > -4.75) {
        engine.jump();
        jumped = true;
      }
    });
    assert.ok(engine.controller.position.y < 0.05 || engine.controller.position.z < -4.3, 'either cleared the rail and fell, or was stopped by it');
  });

  it('steps up low ledges (<= 0.42 m) and is blocked by taller ones', () => {
    const { engine } = makeEngine({ spawnProps: false });
    engine.world.addBox('ledge-low', -0.6, 0.6, 0, 0.3, 6.5, 7.5, { walkableTop: true, surface: 'furniture' });
    engine.teleportPlayer(0, 0, 8.6, 0);
    engine.setMoveInput(0, 1, false);
    let maxY = 0;
    run(engine, 2.5, () => {
      maxY = Math.max(maxY, engine.controller.position.y);
    });
    assert.ok(Math.abs(maxY - 0.3) < 0.02, `stepped onto the 0.3 m ledge, maxY=${maxY}`);
    assert.ok(engine.controller.position.z < 6.4, 'walked across');
    assert.ok(engine.controller.position.y < 0.02, 'stepped back down');

    engine.world.addBox('ledge-high', 3.0, 4.2, 0, 0.6, 6.5, 7.5, { walkableTop: true, surface: 'furniture' });
    engine.teleportPlayer(3.6, 0, 8.6, 0);
    engine.setMoveInput(0, 1, false);
    run(engine, 2.5);
    assert.ok(engine.controller.position.z > 7.5 + PLAYER_RADIUS - 0.03, `0.6 m ledge blocks, z=${engine.controller.position.z}`);
  });

  it('applies gravity and jump landing', () => {
    const { engine } = makeEngine({ spawnProps: false });
    engine.teleportPlayer(0, 0, 7, 0);
    engine.jump();
    let maxY = 0;
    run(engine, 1.5, () => {
      maxY = Math.max(maxY, engine.controller.position.y);
    });
    assert.ok(maxY > 0.9 && maxY < 1.2, `jump apex ${maxY.toFixed(2)}`);
    assert.ok(engine.controller.grounded && Math.abs(engine.controller.position.y) < 1e-6);
  });

  it('raycast hits colliders and getSupport reports surfaces', () => {
    const w = new TavernCollisionWorld(REG);
    const hit = w.raycast(new Vector3(0, 1.0, 0), new Vector3(0, 0, -1), 10);
    assert.ok(hit && hit.colliderId === 'bar-counter', `hit ${hit?.colliderId}`);
    assert.ok(Math.abs(hit.t - (3.38 - 0.43)) < 1e-6);
    assert.equal(w.getSupport(0, -3.2, 2)?.surface, 'bar');
    assert.equal(w.getSupport(-3.9, 3.2, 2)?.surface, 'table');
    const ramp = w.getSupport(5.8, 2.6, 5);
    assert.ok(ramp && ramp.surface === 'stairs' && Math.abs(ramp.y - (3.42 * 3) / 6) < 1e-9);
  });
});

describe('PropPhysicsSystem', () => {
  it('throws a mug in a realistic arc, bounces and comes to rest on the floor', () => {
    const { engine, events } = makeEngine({ spawnProps: false });
    engine.teleportPlayer(-5, 0, 7.5, -Math.PI / 2);
    const mug = engine.props.spawn({ id: 't-mug', kind: 'mug', position: [-4.6, 1.4, 7.5], liquid: 0 });
    assert.ok(engine.props.grab('t-mug'));
    const cam = new PerspectiveCamera();
    cam.position.set(-5, 1.58, 7.5);
    cam.lookAt(10, 1.58, 7.5);
    cam.updateMatrixWorld();
    assert.ok(engine.throwHeldProp(cam, 0.5));
    const startY = mug.pos.y;
    let apex = startY;
    let apexIndex = 0;
    let landedIndex = -1;
    const ys: number[] = [];
    run(engine, 4, () => {
      ys.push(mug.pos.y);
      if (mug.pos.y > apex) {
        apex = mug.pos.y;
        apexIndex = ys.length - 1;
      }
      if (landedIndex < 0 && mug.pos.y < 0.12 && ys.length > 5) landedIndex = ys.length - 1;
    });
    const throwEvent = events.find((e) => e.type === 'throw');
    assert.ok(throwEvent && throwEvent.type === 'throw' && Math.abs(throwEvent.speed - 7.45) < 0.01);
    assert.ok(apex > startY + 0.01 && apexIndex >= 2, 'rises along an arc before falling');
    assert.ok(landedIndex > apexIndex, 'lands after the apex');
    const flightSeconds = (landedIndex + 1) * DT;
    assert.ok(flightSeconds > 0.35 && flightSeconds < 0.9, `flight time ${flightSeconds.toFixed(2)}s`);
    assert.ok(mug.pos.x - -4.6 > 2.5, `travelled ${(mug.pos.x + 4.6).toFixed(2)} m`);
    assert.ok(mug.pos.x < 6.7, 'stayed inside the building');
    assert.ok(events.some((e) => e.type === 'impact'), 'landing emitted an impact event');
    assert.ok(mug.asleep, 'mug came to rest');
    assert.ok(mug.pos.y < 0.12 && mug.pos.y > 0.03, `resting height ${mug.pos.y.toFixed(3)}`);
  });

  it('thrown chairs collide with walls and never leave the room', () => {
    const { engine } = makeEngine({ spawnProps: false });
    engine.teleportPlayer(-4, 0, 7.5, Math.PI / 2);
    const chair = engine.props.spawn({ id: 't-chair', kind: 'chair', position: [-4.8, 1.2, 7.5] });
    assert.ok(engine.props.grab('t-chair'));
    const cam = new PerspectiveCamera();
    cam.position.set(-4, 1.58, 7.5);
    cam.lookAt(-20, 1.58, 7.5);
    cam.updateMatrixWorld();
    assert.ok(engine.throwHeldProp(cam, 1));
    let minX = Infinity;
    let impacts = 0;
    engine.props.setEventSink((e) => {
      if (e.type === 'impact') impacts++;
    });
    run(engine, 4, () => {
      minX = Math.min(minX, chair.pos.x);
    });
    assert.ok(minX > -7.1, `chair centre never passed the wall, minX=${minX.toFixed(2)}`);
    assert.ok(impacts > 0, 'wall impact produced events');
    assert.ok(chair.pos.y < 0.6);
  });

  it('chairs, mugs and barrels rest on floor, tabletop and bar counter', () => {
    const { engine } = makeEngine({ spawnProps: false });
    const chair = engine.props.spawn({ id: 'r-chair', kind: 'chair', position: [-2, 1.0, 7] });
    const barrel = engine.props.spawn({ id: 'r-barrel', kind: 'barrel', position: [2, 1.2, 7] });
    const onTable = engine.props.spawn({ id: 'r-mug-table', kind: 'mug', position: [-4.5, 1.4, 3.4] });
    const onBar = engine.props.spawn({ id: 'r-mug-bar', kind: 'mug', position: [-0.4, 1.7, -3.4], liquid: 0.5 });
    run(engine, 4);
    for (const b of [chair, barrel, onTable, onBar]) assert.ok(b.asleep, `${b.id} asleep`);
    const origin = new Vector3();
    assert.ok(Math.abs(chair.getOrigin(origin).y) < 0.03 && chair.uprightness() > 0.95, 'chair stands on its feet');
    assert.ok(Math.abs(barrel.getOrigin(origin).y) < 0.03, 'barrel on floor');
    assert.ok(Math.abs(onTable.getOrigin(origin).y - 0.78) < 0.03 && onTable.lastSurface === 'table', 'mug on tabletop');
    assert.ok(Math.abs(onBar.getOrigin(origin).y - 1.15) < 0.03 && onBar.lastSurface === 'bar', 'mug on bar counter');
  });

  it('a knocked-over chair can be picked up and rotated upright', () => {
    const { engine } = makeEngine({ spawnProps: false });
    engine.teleportPlayer(0, 0, 7.6, 0);
    const chair = engine.props.spawn({ id: 'k-chair', kind: 'chair', position: [0, 0.5, 6.7] });
    // knock it on its back
    chair.quat.setFromAxisAngle(new Vector3(1, 0, 0), Math.PI / 2);
    chair.setOrigin(0, 0.5, 6.7);
    run(engine, 3);
    assert.ok(chair.uprightness() < 0.3, `chair lies on its side (${chair.uprightness().toFixed(2)})`);
    engine.look(0, -0.8);
    run(engine, 0.2);
    assert.equal(engine.getFrame().highlightedPropId, 'k-chair');
    assert.ok(engine.grabOrRelease());
    run(engine, 1.2);
    assert.ok(chair.uprightness() > 0.95, 'held chair self-rights');
    engine.rotateHeldProp(Math.PI / 2, 0);
    run(engine, 1);
    assert.ok(engine.grabOrRelease(), 'set down');
    run(engine, 2.5);
    assert.ok(chair.asleep && chair.uprightness() > 0.95);
  });

  it('highlights, grabs, rotates, charges and throws with the crosshair workflow', () => {
    const { engine, events } = makeEngine({ spawnProps: false });
    engine.teleportPlayer(0, 0, 7.6, 0);
    engine.props.spawn({ id: 'g-mug', kind: 'mug', position: [0, 0, 6.5], liquid: 0.5 });
    engine.look(0, -0.945);
    let f = run(engine, 0.3);
    assert.equal(f.highlightedPropId, 'g-mug');
    assert.equal(f.prompt?.kind, 'grab');
    assert.equal(f.prompt?.keyHint, 'F');

    assert.ok(engine.grabOrRelease());
    f = run(engine, 1.2);
    assert.equal(f.heldPropId, 'g-mug');
    const mug = engine.props.get('g-mug');
    assert.ok(mug);
    const expected = new Vector3(f.player.eye.x, f.player.eye.y, f.player.eye.z).addScaledVector(
      new Vector3(-Math.sin(0) * Math.cos(-0.945), Math.sin(-0.945), -Math.cos(0) * Math.cos(-0.945)),
      1.15,
    );
    expected.y -= 0.12;
    assert.ok(mug.pos.distanceTo(expected) < 0.12, `held prop sits at the hold point (${mug.pos.distanceTo(expected).toFixed(3)} m off)`);

    const qBefore = mug.quat.clone();
    engine.rotateHeldProp(1.2, 0);
    run(engine, 1);
    assert.ok(mug.quat.angleTo(qBefore) > 0.8, 'held prop rotated');

    // charge + throw
    engine.setThrowCharging(true);
    f = run(engine, 0.6);
    assert.ok(f.isCharging && f.throwCharge > 0.4 && f.throwCharge < 0.7, `charge ${f.throwCharge.toFixed(2)}`);
    engine.setThrowCharging(false);
    f = run(engine, 0.05);
    assert.equal(f.heldPropId, null);
    assert.ok(events.some((e) => e.type === 'throw'));
    assert.equal(f.animation.state, 'throw');
    assert.ok(mug.speed() > 2);
  });

  it('held props never clip into walls', () => {
    const { engine } = makeEngine({ spawnProps: false });
    engine.teleportPlayer(-6.7, 0, 5, Math.PI / 2); // facing the west wall
    engine.props.spawn({ id: 'w-chair', kind: 'chair', position: [-6.7, 0, 4.4], yaw: 0 });
    engine.props.grab('w-chair');
    let minX = Infinity;
    run(engine, 2, () => {
      const c = engine.props.get('w-chair');
      if (c) minX = Math.min(minX, c.pos.x);
    });
    assert.ok(minX > -7.1 + 0.2, `chair COM stays inside the room: ${minX.toFixed(2)}`);
  });

  it('drinking from a held mug drains the liquid and fires drink events', () => {
    const { engine, events } = makeEngine({ spawnProps: false });
    engine.teleportPlayer(0, 0, 7, 0);
    engine.props.spawn({ id: 'd-mug', kind: 'mug', position: [0, 0, 6.2], liquid: 1 });
    engine.props.grab('d-mug');
    engine.primaryAction(true);
    const f = run(engine, 2.5);
    const mug = engine.props.get('d-mug');
    assert.ok(mug && mug.liquid < 0.8, `liquid ${mug?.liquid.toFixed(2)}`);
    assert.equal(f.animation.state, 'drink');
    assert.ok(events.some((e) => e.type === 'drink'));
    engine.primaryAction(false);
    run(engine, 0.5);
    assert.notEqual(engine.getFrame().animation.state, 'drink');
  });
});

describe('TavernInteractionSystem', () => {
  it('emits one door prompt and toggles the nearest hinged door through the layout store', () => {
    const { engine, store, events } = makeEngine({ spawnProps: false });
    engine.teleportPlayer(-5.65, 0, -5.5, 0);
    let f = run(engine, 0.2);
    assert.ok(f.prompt);
    assert.equal(f.prompt.kind, 'door');
    assert.equal(f.prompt.targetId, 'Door_Room_01');
    assert.equal(f.prompt.keyHint, 'E');
    assert.ok(f.prompt.labelEn.length > 0 && f.prompt.labelAz.length > 0);

    assert.ok(engine.interact());
    assert.equal(store.getState().openDoors.Door_Room_01, true);
    f = run(engine, 1.2);
    assert.ok(f.doors.Door_Room_01.angle > 1.7);
    assert.ok(events.some((e) => e.type === 'door_toggle' && e.doorId === 'Door_Room_01' && e.open));
    assert.equal(f.prompt?.labelEn.startsWith('Close'), true);
    assert.equal(f.animation.state === 'interact' || f.animation.state === 'idle', true);
    engine.interact();
    f = run(engine, 1.2);
    assert.equal(store.getState().openDoors.Door_Room_01, false);
    assert.ok(f.doors.Door_Room_01.angle < 0.01);
  });

  it('sits on a bar stool, then stands up at a collision-free exit', () => {
    const { engine } = makeEngine({ spawnProps: false });
    engine.teleportPlayer(0.6, 0, -1.9, 0);
    let f = run(engine, 0.2);
    assert.equal(f.prompt?.kind, 'sit');
    assert.equal(f.prompt?.targetId, 'stool-3');
    assert.ok(engine.interact());
    f = run(engine, 1.2);
    assert.equal(f.player.posture, 'sit');
    assert.equal(f.player.postureTransition, 'settled');
    assert.ok(Math.abs(f.player.position.x - 0.6) < 1e-3 && Math.abs(f.player.position.z + 2.45) < 1e-3);
    assert.ok(Math.abs(f.player.position.y - 0.26) < 1e-3, 'stool seat offset');
    assert.equal(f.animation.state, 'sit');
    assert.equal(f.prompt?.kind, 'stand');

    // movement keys stand the player up again
    engine.setMoveInput(0, 0, false);
    run(engine, 0.1);
    engine.setMoveInput(0, 1, false);
    f = run(engine, 0.1);
    assert.equal(f.player.posture, 'stand');
    engine.setMoveInput(0, 0, false);
    f = run(engine, 1.0);
    assert.equal(f.player.postureTransition, 'none');
    const p = engine.controller.position;
    assert.ok(engine.world.isCapsuleFree(p.x, p.y, p.z), 'exit position is collision free');
    assert.ok(Math.hypot(p.x - 0.6, p.z + 2.45) > 0.55, 'not inside the stool');
    assert.ok(engine.controller.grounded);
  });

  it('sits on an upright chair beside a table and exits without clipping the table', () => {
    const { engine } = makeEngine();
    engine.teleportPlayer(-0.53, 0, 4.2, 0);
    let f = run(engine, 0.3);
    assert.equal(f.prompt?.kind, 'sit');
    assert.equal(f.prompt?.targetId, 'chair-2-3');
    assert.ok(engine.interact());
    f = run(engine, 1);
    assert.equal(f.player.posture, 'sit');
    const chair = engine.props.get('chair-2-3');
    assert.ok(chair && chair.occupied, 'chair is frozen while occupied');
    assert.ok(engine.interact(), 'E stands up');
    f = run(engine, 1.2);
    assert.equal(f.player.posture, 'stand');
    assert.equal(f.player.postureTransition, 'none');
    const p = engine.controller.position;
    assert.ok(engine.world.isCapsuleFree(p.x, p.y, p.z));
    assert.ok(!chair.occupied);
  });

  it('lies down in guest-bed-1, runs the rest fade (Day -> Night) and wakes beside the bed', () => {
    const { engine, store, events } = makeEngine({ spawnProps: false });
    engine.teleportPlayer(-5.65, 0, -7.0, 0);
    let f = run(engine, 0.2);
    assert.equal(f.prompt?.kind, 'sleep');
    assert.equal(f.prompt?.targetId, 'guest-bed-1');
    assert.equal(store.getState().timeOfDay, 'day');
    assert.ok(engine.interact());
    f = run(engine, 1.2);
    assert.equal(f.player.posture, 'sleep');
    assert.equal(f.animation.state, 'sleep');
    assert.ok(Math.abs(f.player.position.x + 5.65) < 1e-3 && Math.abs(f.player.position.z + 8.1) < 1e-3);
    assert.ok(Math.abs(f.player.position.y - 0.62) < 1e-3, 'mattressY');
    assert.ok(Math.abs(f.player.bodyYaw - Math.PI / 2) < 1e-3, 'lyingYaw');

    let maxFade = 0;
    f = run(engine, 2.2, (fr) => {
      maxFade = Math.max(maxFade, fr.fade);
    });
    assert.ok(maxFade > 0.99, 'screen fades to black');
    assert.equal(store.getState().timeOfDay, 'night');
    assert.ok(f.fade < 0.01, 'fade returned');
    assert.ok(events.some((e) => e.type === 'rest_cycle' && e.to === 'night'));

    assert.ok(engine.interact());
    f = run(engine, 1.5);
    assert.equal(f.player.posture, 'stand');
    assert.equal(f.player.postureTransition, 'none');
    const p = engine.controller.position;
    assert.ok(engine.world.isCapsuleFree(p.x, p.y, p.z), 'woke up at a free spot');
    assert.ok(p.z > -7.7 && p.z < -6.7, `beside the bed, z=${p.z.toFixed(2)}`);
    assert.ok(events.some((e) => e.type === 'wake'));
  });

  it('guest-bed-2 uses lyingYaw = -PI/2', () => {
    const { engine } = makeEngine({ spawnProps: false });
    engine.teleportPlayer(5.65, 0, -7.0, 0);
    run(engine, 0.2);
    assert.ok(engine.interact());
    const f = run(engine, 1.2);
    assert.equal(f.player.bedId, 'guest-bed-2');
    assert.ok(Math.abs(f.player.bodyYaw + Math.PI / 2) < 1e-3);
  });
});

describe('BarkeepServiceController', () => {
  it('runs idle -> taking_order -> walking_to_tap -> pouring_ale -> sliding_mug -> served and serves a grabbable mug', () => {
    const { engine, events } = makeEngine({ spawnProps: false });
    engine.teleportPlayer(1.2, 0, -1.7, 0);
    assert.equal(engine.getFrame().barkeep.state, 'idle');
    assert.ok(engine.orderAle());
    assert.equal(engine.orderAle(), false, 'busy barkeep ignores a second order');

    const seen: BarkeepStateId[] = ['taking_order'];
    let sawStream = false;
    let lastLiquid = -1;
    let monotonic = true;
    let maxFoam = 0;
    let reachedTap = false;
    let f = engine.getFrame();
    for (let i = 0; i < 60 * 25 && !(f.barkeep.state === 'idle' && seen.includes('served')); i++) {
      f = engine.update(DT);
      const s = f.barkeep.state;
      if (seen[seen.length - 1] !== s) seen.push(s);
      if (s === 'pouring_ale') {
        sawStream ||= f.barkeep.stream.active;
        const mug = engine.props.get(f.barkeep.mugId ?? '');
        if (mug) {
          if (mug.liquid < lastLiquid - 1e-9) monotonic = false;
          lastLiquid = mug.liquid;
          maxFoam = Math.max(maxFoam, mug.foam);
          assert.ok(Math.abs(mug.pos.x - REG.barCounter.tapPos[0]) < 1e-6, 'mug sits under the tap while pouring');
        }
        if (Math.abs(f.barkeep.position.x - 0.95) < 0.03) reachedTap = true;
      }
    }
    assert.deepEqual(seen, ['taking_order', 'walking_to_tap', 'pouring_ale', 'sliding_mug', 'served', 'idle']);
    assert.ok(sawStream, 'particle stream active while pouring');
    assert.ok(monotonic && lastLiquid > 0.99, 'liquid fill rose from 0 to 1');
    assert.ok(maxFoam > 0.05, 'foam head formed');
    assert.ok(reachedTap, 'barkeep stood at the tap');
    assert.ok(events.some((e) => e.type === 'pour_start') && events.some((e) => e.type === 'pour_end'));
    assert.ok(events.some((e) => e.type === 'mug_served'));
    assert.equal(f.barkeep.servedCount, 1);

    const mug = engine.props.get('ale-mug-1');
    assert.ok(mug, 'ale tankard spawned');
    assert.equal(mug.modelUrl, REG.aleTankardModelUrl);
    assert.ok(mug.grabbable && !mug.kinematic && mug.attachedTo === null);
    const o = mug.getOrigin(new Vector3());
    // customer stood at x=1.2 -> mug stops on the serve line z=-3.05 at that x
    assert.ok(Math.abs(o.x - 1.2) < 0.05 && Math.abs(o.z - REG.barCounter.serveCounterPos[2]) < 0.05, `served at (${o.x.toFixed(3)}, ${o.z.toFixed(3)})`);
    assert.ok(Math.abs(o.y - 1.15) < 0.03);
    assert.ok(mug.liquid > 0.99);

    // the served mug is a normal physics prop: pick it up and drink
    assert.ok(engine.props.grab('ale-mug-1'));
    engine.primaryAction(true);
    run(engine, 2.5);
    assert.ok(mug.liquid < 0.8, 'drank from the served mug');
  });

  it('wood-friction slide: the mug decelerates and stops exactly at the serve point', () => {
    const { engine } = makeEngine({ spawnProps: false });
    const mug = engine.props.spawn({ id: 's-mug', kind: 'mug', position: [0, 1.15, -3.7], liquid: 1 });
    engine.props.slideProp('s-mug', 0, 1.15, -3.7, 0, -3.05, 0.35);
    const speeds: number[] = [];
    run(engine, 1.5, () => speeds.push(mug.vel.length()));
    assert.ok(speeds[0] > 1.5, 'starts fast');
    assert.ok(speeds[10] < speeds[0] && speeds[20] < speeds[10], 'decelerates');
    const o = mug.getOrigin(new Vector3());
    assert.ok(Math.abs(o.z + 3.05) < 0.01, `stopped at z=${o.z.toFixed(4)}`);
    assert.ok(mug.asleep);
  });

  it('an empty mug placed on the bar counter triggers an automatic order and is refilled', () => {
    const { engine } = makeEngine({ spawnProps: false });
    engine.teleportPlayer(-1.0, 0, -1.7, 0);
    engine.props.spawn({ id: 'empty-mug', kind: 'mug', position: [-1.0, 1.4, -3.3], liquid: 0 });
    let f = run(engine, 1.5);
    assert.notEqual(f.barkeep.state, 'idle', 'barkeep noticed the empty mug');
    f = run(engine, 20);
    assert.equal(f.barkeep.state, 'idle');
    assert.equal(f.barkeep.servedCount, 1);
    const mug = engine.props.get('empty-mug');
    assert.ok(mug && mug.liquid > 0.99);
    assert.equal(engine.props.bodies.filter((b) => b.kind === 'mug').length, 1, 'no extra mug was spawned');
  });

  it('shows an [E] Order Ale prompt at the bar and disables it while busy', () => {
    const { engine } = makeEngine({ spawnProps: false });
    engine.teleportPlayer(3.0, 0, -1.8, 0);
    let f = run(engine, 0.2);
    assert.equal(f.prompt?.kind, 'order_ale');
    assert.equal(f.prompt?.enabled, true);
    assert.ok(engine.interact());
    f = run(engine, 0.3);
    assert.equal(f.prompt?.kind, 'order_ale');
    assert.equal(f.prompt?.enabled, false);
  });
});
