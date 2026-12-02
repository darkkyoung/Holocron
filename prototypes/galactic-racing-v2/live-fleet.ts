import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { portrait, racerModel } from './racer-model';
import type { Entry } from '../../lib/racing-broadcast/projection';

// Preserve the prototype's dimensions, normals and linear-space Lambert colours.
// Only the body colour and the broadcast overlays vary from car to car.
function vehicleGeometry() {
  const template = racerModel('#ffffff');
  const parts: T.BufferGeometry[] = [];
  for (const mesh of template.group.children) {
    if (mesh === template.body || !(mesh instanceof T.Mesh) || !(mesh.material instanceof T.MeshLambertMaterial)) continue;
    mesh.updateMatrix();
    const geometry: T.BufferGeometry = mesh.geometry;
    geometry.applyMatrix4(mesh.matrix);
    const colors = new Float32Array(3 * geometry.getAttribute('position').count);
    for (let i = 0; i < colors.length; i += 3) mesh.material.color.toArray(colors,i);
    geometry.setAttribute('color',new T.BufferAttribute(colors,3));
    parts.push(geometry);
    mesh.material.dispose();
  }
  const details = mergeGeometries(parts);
  for (const part of parts) part.dispose();
  template.body.material.dispose();
  if (!details) {
    template.body.geometry.dispose();
    throw new Error('RACING_VEHICLE_GEOMETRY');
  }
  details.computeBoundingSphere();
  return {body:template.body.geometry, bodyPosition:template.body.position, details};
}

export function fleetAssets() {
  const shape = vehicleGeometry();
  const detailMaterial = new T.MeshLambertMaterial({vertexColors:true});
  const ringGeometry = new T.TorusGeometry(4,.32,6,32);
  const trailGeometry = new T.BoxGeometry(1.7,.5,13);
  const active = new Set<ReturnType<typeof vehicle>>();
  let disposed = false;

  function vehicle(entry: Entry, index: number) {
    if (disposed) throw new Error('RACING_FLEET_DISPOSED');
    const group = new T.Group();
    const body = new T.Mesh(shape.body,new T.MeshLambertMaterial({color:entry.color}));
    body.position.copy(shape.bodyPosition);
    const details = new T.Mesh(shape.details,detailMaterial);
    const badge = new T.Sprite(new T.SpriteMaterial({map:portrait(entry.name,entry.color,index)}));
    badge.scale.set(5,6.25,1);
    badge.position.y = 6;
    const ring = new T.Mesh(ringGeometry,new T.MeshBasicMaterial());
    ring.rotation.x = Math.PI / 2;
    ring.position.y = .45;
    const trail = new T.Mesh(trailGeometry,new T.MeshLambertMaterial({color:0xffd747}));
    trail.position.set(0,.6,-8);
    group.add(body,details,badge,ring,trail);
    const car = {group,body,badge,ring,trail};
    active.add(car);
    return car;
  }

  function releaseVehicle(car: ReturnType<typeof vehicle>) {
    if (!active.delete(car)) return;
    car.group.removeFromParent();
    car.group.clear();
    car.body.material.dispose();
    car.ring.material.dispose();
    car.trail.material.dispose();
    car.badge.material.map?.dispose();
    car.badge.material.dispose();
  }

  function dispose() {
    if (disposed) return;
    disposed = true;
    for (const car of active) releaseVehicle(car);
    shape.body.dispose();
    shape.details.dispose();
    detailMaterial.dispose();
    ringGeometry.dispose();
    trailGeometry.dispose();
  }

  return {vehicle,releaseVehicle,dispose};
}
