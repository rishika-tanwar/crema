// The parts of three.js that Crema uses, bundled into js/vendor/three.min.js as window.T3.
// To make it again:  npm i --no-save three@0.186.0
//   npx esbuild tools/three-entry.mjs --bundle --minify --format=iife --global-name=T3 --outfile=js/vendor/three.min.js
export {
  WebGLRenderer, Scene, PerspectiveCamera, Group, Mesh, InstancedMesh, Object3D, Color, Vector2, Vector3,
  LatheGeometry, TubeGeometry, CircleGeometry, SphereGeometry, PlaneGeometry, CylinderGeometry, ExtrudeGeometry, BufferGeometry,
  Float32BufferAttribute, Shape, CatmullRomCurve3, SplineCurve,
  MeshPhysicalMaterial, MeshStandardMaterial, MeshBasicMaterial, ShaderMaterial,
  CanvasTexture, DirectionalLight, HemisphereLight, PMREMGenerator,
  SRGBColorSpace, NeutralToneMapping, DoubleSide, MathUtils
} from "three";
export { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
