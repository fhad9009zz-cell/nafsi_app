import { CUSTOM_CHARACTER_GLB_URL, GLB_ANIMATION_CLIPS } from '@/constants/model3d';
import type { CharacterPosture, DayAtmospherePhase } from '@/types/phase2';

export interface ThreeScenePropsPayload {
  phase: DayAtmospherePhase;
  posture: CharacterPosture;
  evolutionLevel: 0 | 1 | 2 | 3 | 4;
  auraBoost: number;
  transitiveStarsCount: number;
}

export interface Nafsi3DStageHandle {
  playAction: (action: 'Tasbeeh' | 'Jump') => void;
}

export interface Nafsi3DStageProps extends ThreeScenePropsPayload {
  onSceneTap: () => void;
}

export function buildNafsiThreeHtml(initial: ThreeScenePropsPayload): string {
  const safeInitial = JSON.stringify({
    ...initial,
    glbUrl: CUSTOM_CHARACTER_GLB_URL,
    clipNames: GLB_ANIMATION_CLIPS,
  });

  return `<!DOCTYPE html>
<html lang="ar">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
<style>
  html, body {
    margin: 0;
    padding: 0;
    width: 100%;
    height: 100%;
    overflow: hidden;
    background: #0B0F14;
    touch-action: none;
    user-select: none;
    -webkit-user-select: none;
  }
  canvas {
    display: block;
    width: 100%;
    height: 100%;
  }
</style>
<script src="https://cdn.jsdelivr.net/npm/three@0.147.0/build/three.min.js"></script>
<script src="https://cdn.jsdelivr.net/npm/three@0.147.0/examples/js/controls/OrbitControls.js"></script>
<script src="https://cdn.jsdelivr.net/npm/three@0.147.0/examples/js/loaders/GLTFLoader.js"></script>
</head>
<body>
<script>
(function () {
  var INITIAL = ${safeInitial};

  function postToRN(payload) {
    var msg = JSON.stringify(payload);
    if (window.ReactNativeWebView && window.ReactNativeWebView.postMessage) {
      window.ReactNativeWebView.postMessage(msg);
    } else if (window.parent && window.parent !== window) {
      window.parent.postMessage(msg, '*');
    }
  }

  if (typeof THREE === 'undefined') {
    postToRN({ type: 'ENGINE_FALLBACK', reason: 'THREE_NOT_LOADED' });
    return;
  }

  try {
    var state = {
      phase: INITIAL.phase,
      posture: INITIAL.posture,
      evolutionLevel: INITIAL.evolutionLevel,
      auraBoost: INITIAL.auraBoost,
      transitiveStarsCount: INITIAL.transitiveStarsCount,
      paused: false,
      actionType: 'Idle',
      actionTimer: 0,
      actionDuration: 1.4
    };

    var scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x7ca2b3, 0.024);

    var camera = new THREE.PerspectiveCamera(
      44,
      window.innerWidth / Math.max(1, window.innerHeight),
      0.1,
      180
    );
    camera.position.set(0.4, 2.35, 6.2);

    var renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: 'high-performance'
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.outputEncoding = THREE.sRGBEncoding;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    document.body.appendChild(renderer.domElement);

    var controls = new THREE.OrbitControls(camera, renderer.domElement);
    controls.target.set(0, 0.95, 0);
    controls.enableDamping = true;
    controls.dampingFactor = 0.06;
    controls.enableZoom = false;
    controls.enablePan = false;
    controls.minPolarAngle = Math.PI * 0.25;
    controls.maxPolarAngle = Math.PI * 0.47;
    controls.rotateSpeed = 0.65;
    controls.update();

    var pointerStart = { x: 0, y: 0, t: 0 };
    renderer.domElement.addEventListener('pointerdown', function (e) {
      pointerStart.x = e.clientX;
      pointerStart.y = e.clientY;
      pointerStart.t = Date.now();
    });
    renderer.domElement.addEventListener('pointerup', function (e) {
      var dx = e.clientX - pointerStart.x;
      var dy = e.clientY - pointerStart.y;
      var dist = Math.sqrt(dx * dx + dy * dy);
      var dt = Date.now() - pointerStart.t;
      if (dist < 10 && dt < 320) {
        triggerAction('Tasbeeh');
        postToRN({ type: 'SCENE_TAP' });
      }
    });

    var hemiLight = new THREE.HemisphereLight(0xdff2ff, 0x4b5c47, 0.85);
    scene.add(hemiLight);

    var sunLight = new THREE.DirectionalLight(0xfff1d0, 1.55);
    sunLight.position.set(7, 11, 6);
    sunLight.castShadow = true;
    sunLight.shadow.mapSize.width = 1024;
    sunLight.shadow.mapSize.height = 1024;
    sunLight.shadow.camera.near = 1;
    sunLight.shadow.camera.far = 35;
    sunLight.shadow.camera.left = -10;
    sunLight.shadow.camera.right = 10;
    sunLight.shadow.camera.top = 10;
    sunLight.shadow.camera.bottom = -10;
    sunLight.shadow.bias = -0.0008;
    scene.add(sunLight);

    var rimLight = new THREE.DirectionalLight(0x88c9b9, 0.55);
    rimLight.position.set(-6, 4, -7);
    scene.add(rimLight);

    var skyUniforms = {
      topColor: { value: new THREE.Color(0x3a6d85) },
      bottomColor: { value: new THREE.Color(0xf0dfc2) },
      offset: { value: 6.0 },
      exponent: { value: 0.7 }
    };
    var skyGeo = new THREE.SphereGeometry(90, 24, 16);
    var skyMat = new THREE.ShaderMaterial({
      uniforms: skyUniforms,
      side: THREE.BackSide,
      depthWrite: false,
      vertexShader: [
        'varying vec3 vWorldPosition;',
        'void main() {',
        '  vec4 worldPos = modelMatrix * vec4(position, 1.0);',
        '  vWorldPosition = worldPos.xyz;',
        '  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);',
        '}'
      ].join('\\n'),
      fragmentShader: [
        'uniform vec3 topColor;',
        'uniform vec3 bottomColor;',
        'uniform float offset;',
        'uniform float exponent;',
        'varying vec3 vWorldPosition;',
        'void main() {',
        '  float h = normalize(vWorldPosition + vec3(0.0, offset, 0.0)).y;',
        '  gl_FragColor = vec4(mix(bottomColor, topColor, max(pow(max(h, 0.0), exponent), 0.0)), 1.0);',
        '}'
      ].join('\\n')
    });
    scene.add(new THREE.Mesh(skyGeo, skyMat));

    var orbGroup = new THREE.Group();
    var orbMesh = new THREE.Mesh(
      new THREE.SphereGeometry(1.55, 24, 24),
      new THREE.MeshBasicMaterial({ color: 0xffe8a3 })
    );
    var orbHalo = new THREE.Mesh(
      new THREE.SphereGeometry(2.45, 24, 24),
      new THREE.MeshBasicMaterial({
        color: 0xffd77d,
        transparent: true,
        opacity: 0.22
      })
    );
    orbGroup.add(orbMesh);
    orbGroup.add(orbHalo);
    orbGroup.position.set(-8, 12, -26);
    scene.add(orbGroup);

    var cloudsGroup = new THREE.Group();
    var cloudMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.95,
      metalness: 0.0,
      transparent: true,
      opacity: 0.86
    });
    function createCloud(x, y, z, s) {
      var g = new THREE.Group();
      var parts = [
        [0, 0, 0, 1.15],
        [1.05, -0.15, 0.1, 0.85],
        [-1.0, -0.18, -0.1, 0.82],
        [0.4, 0.35, -0.05, 0.78]
      ];
      for (var i = 0; i < parts.length; i++) {
        var m = new THREE.Mesh(new THREE.SphereGeometry(parts[i][3], 14, 12), cloudMat);
        m.position.set(parts[i][0], parts[i][1], parts[i][2]);
        m.scale.set(1.25, 0.68, 0.85);
        g.add(m);
      }
      g.position.set(x, y, z);
      g.scale.setScalar(s);
      return g;
    }
    cloudsGroup.add(createCloud(7, 8.5, -18, 1.3));
    cloudsGroup.add(createCloud(-10, 10, -24, 1.55));
    cloudsGroup.add(createCloud(13, 11, -28, 1.2));
    scene.add(cloudsGroup);

    var maxStars = 42;
    var starGeo = new THREE.BufferGeometry();
    var starPositions = new Float32Array(maxStars * 3);
    for (var si = 0; si < maxStars; si++) {
      var angle = (si / maxStars) * Math.PI * 2 + (si % 5) * 0.4;
      var rad = 24 + (si % 7) * 4;
      starPositions[si * 3] = Math.cos(angle) * rad;
      starPositions[si * 3 + 1] = 8 + (si % 9) * 1.9;
      starPositions[si * 3 + 2] = Math.sin(angle) * rad - 8;
    }
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
    var starMat = new THREE.PointsMaterial({
      color: 0xfff0b3,
      size: 0.42,
      transparent: true,
      opacity: 0.9
    });
    var starPoints = new THREE.Points(starGeo, starMat);
    scene.add(starPoints);

    var terrainSize = 66;
    var terrainSeg = 52;
    var terrainGeo = new THREE.PlaneGeometry(terrainSize, terrainSize, terrainSeg, terrainSeg);
    terrainGeo.rotateX(-Math.PI / 2);

    var posAttr = terrainGeo.attributes.position;
    var terrainColors = new Float32Array(posAttr.count * 3);
    var baseHeights = new Float32Array(posAttr.count);

    for (var vi = 0; vi < posAttr.count; vi++) {
      var vx = posAttr.getX(vi);
      var vz = posAttr.getZ(vi);
      var distFromCenter = Math.sqrt(vx * vx + vz * vz);

      var riverCenterX = -3.2 + Math.sin(vz * 0.18) * 1.35;
      var distToRiver = Math.abs(vx - riverCenterX);
      var riverCarve = distToRiver < 2.2 ? -0.45 * Math.cos((distToRiver / 2.2) * (Math.PI / 2)) : 0;

      var rimRise = Math.max(0, distFromCenter - 8.5);
      var mountains =
        rimRise > 0
          ? Math.pow(rimRise * 0.16, 1.35) *
            (0.65 + 0.35 * Math.sin(vx * 0.32) * Math.cos(vz * 0.28))
          : 0;
      if (vz > 6 && distFromCenter < 12) {
        mountains *= 0.25;
      }

      var hVal = riverCarve + mountains + Math.sin(vx * 0.4) * Math.cos(vz * 0.4) * 0.06;
      if (distFromCenter < 3.0) {
        hVal = Math.max(-0.04, Math.min(0.05, hVal * 0.2));
      }
      posAttr.setY(vi, hVal);
      baseHeights[vi] = hVal;
    }
    terrainGeo.setAttribute('color', new THREE.BufferAttribute(terrainColors, 3));
    terrainGeo.computeVertexNormals();

    var terrainMat = new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.92,
      metalness: 0.04
    });
    var terrainMesh = new THREE.Mesh(terrainGeo, terrainMat);
    terrainMesh.receiveShadow = true;
    scene.add(terrainMesh);

    function paintTerrain(level, isNight) {
      var colAttr = terrainGeo.attributes.color;
      var sandDry = new THREE.Color(isNight ? 0x2c2823 : 0x9b876e);
      var grassLush = new THREE.Color(isNight ? 0x1d4739 : 0x4b875f);
      var mtnRock = new THREE.Color(isNight ? 0x24303c : 0x6f7c82);
      var bankEarth = new THREE.Color(isNight ? 0x262925 : 0x7b6f59);

      var greenFactor = level === 0 ? 0.08 : level === 1 ? 0.45 : level === 2 ? 0.72 : 1.0;

      for (var i = 0; i < posAttr.count; i++) {
        var hy = baseHeights[i];
        var c = sandDry.clone().lerp(grassLush, greenFactor);
        if (hy < -0.1) {
          c.lerp(bankEarth, 0.7);
        } else if (hy > 1.8) {
          c.lerp(mtnRock, Math.min(1, (hy - 1.8) / 3.2));
        }
        colAttr.setXYZ(i, c.r, c.g, c.b);
      }
      colAttr.needsUpdate = true;
    }

    var waterGeo = new THREE.PlaneGeometry(4.4, 52, 16, 48);
    waterGeo.rotateX(-Math.PI / 2);
    var waterPos = waterGeo.attributes.position;
    for (var wi = 0; wi < waterPos.count; wi++) {
      var wz = waterPos.getZ(wi);
      var curveX = -3.2 + Math.sin(wz * 0.18) * 1.35;
      waterPos.setX(wi, waterPos.getX(wi) + curveX);
    }
    waterGeo.computeVertexNormals();
    var waterMat = new THREE.MeshStandardMaterial({
      color: 0x4ba9bd,
      roughness: 0.16,
      metalness: 0.65,
      transparent: true,
      opacity: 0.88
    });
    var waterMesh = new THREE.Mesh(waterGeo, waterMat);
    waterMesh.position.y = -0.16;
    waterMesh.receiveShadow = true;
    scene.add(waterMesh);

    var stoneMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(1.15, 1.32, 0.14, 24),
      new THREE.MeshStandardMaterial({ color: 0xb9ae97, roughness: 0.88 })
    );
    stoneMesh.position.set(0, 0.04, 0);
    stoneMesh.receiveShadow = true;
    stoneMesh.castShadow = true;
    scene.add(stoneMesh);

    var floraGroup = new THREE.Group();
    scene.add(floraGroup);

    function createPalmTree(x, z, scale) {
      var palm = new THREE.Group();
      var trunkMat = new THREE.MeshStandardMaterial({ color: 0x6b4d35, roughness: 0.92 });
      var leafMat = new THREE.MeshStandardMaterial({ color: 0x458b5c, roughness: 0.72 });

      for (var seg = 0; seg < 6; seg++) {
        var cyl = new THREE.Mesh(
          new THREE.CylinderGeometry(0.11 - seg * 0.01, 0.13 - seg * 0.01, 0.55, 8),
          trunkMat
        );
        cyl.position.set(seg * 0.04, seg * 0.48 + 0.25, 0);
        cyl.rotation.z = -0.05;
        cyl.castShadow = true;
        palm.add(cyl);
      }

      var crown = new THREE.Group();
      crown.position.set(0.22, 3.05, 0);
      for (var f = 0; f < 7; f++) {
        var frond = new THREE.Mesh(new THREE.ConeGeometry(0.22, 1.55, 5), leafMat);
        frond.scale.set(1.0, 1.0, 0.22);
        var ang = (f / 7) * Math.PI * 2;
        frond.position.set(Math.cos(ang) * 0.65, 0.15, Math.sin(ang) * 0.65);
        frond.rotation.order = 'YXZ';
        frond.rotation.y = -ang + Math.PI / 2;
        frond.rotation.x = Math.PI * 0.38;
        frond.castShadow = true;
        crown.add(frond);
      }
      palm.add(crown);
      palm.position.set(x, 0, z);
      palm.scale.setScalar(scale);
      palm.userData = { crown: crown, seed: x + z };
      return palm;
    }

    function createOliveTree(x, z, scale) {
      var tree = new THREE.Group();
      var trunk = new THREE.Mesh(
        new THREE.CylinderGeometry(0.11, 0.16, 1.25, 8),
        new THREE.MeshStandardMaterial({ color: 0x5c432e, roughness: 0.9 })
      );
      trunk.position.y = 0.6;
      trunk.castShadow = true;
      tree.add(trunk);

      var canopyMat = new THREE.MeshStandardMaterial({ color: 0x4f8c66, roughness: 0.78 });
      var blobs = [
        [0, 1.6, 0, 0.68],
        [0.42, 1.35, 0.25, 0.48],
        [-0.4, 1.4, -0.22, 0.5]
      ];
      for (var b = 0; b < blobs.length; b++) {
        var m = new THREE.Mesh(new THREE.DodecahedronGeometry(blobs[b][3], 1), canopyMat);
        m.position.set(blobs[b][0], blobs[b][1], blobs[b][2]);
        m.castShadow = true;
        tree.add(m);
      }
      tree.position.set(x, 0, z);
      tree.scale.setScalar(scale);
      return tree;
    }

    var palms = [
      createPalmTree(2.9, -2.2, 1.05),
      createPalmTree(4.3, -4.4, 0.88),
      createPalmTree(-6.2, -3.5, 0.95)
    ];
    for (var pi = 0; pi < palms.length; pi++) floraGroup.add(palms[pi]);

    var olives = [
      createOliveTree(-2.1, -4.8, 1.0),
      createOliveTree(2.2, 1.6, 0.78)
    ];
    for (var oi = 0; oi < olives.length; oi++) floraGroup.add(olives[oi]);

    var rippleRing = new THREE.Mesh(
      new THREE.RingGeometry(0.4, 0.52, 36),
      new THREE.MeshBasicMaterial({
        color: 0xfbe397,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0
      })
    );
    rippleRing.rotation.x = -Math.PI / 2;
    rippleRing.position.y = 0.14;
    scene.add(rippleRing);

    var moteCount = 26;
    var moteGeo = new THREE.BufferGeometry();
    var motePos = new Float32Array(moteCount * 3);
    for (var mi = 0; mi < moteCount; mi++) {
      motePos[mi * 3] = (Math.random() - 0.5) * 3.4;
      motePos[mi * 3 + 1] = Math.random() * 2.8 + 0.2;
      motePos[mi * 3 + 2] = (Math.random() - 0.5) * 3.4;
    }
    moteGeo.setAttribute('position', new THREE.BufferAttribute(motePos, 3));
    var moteMat = new THREE.PointsMaterial({
      color: 0xffe9a6,
      size: 0.085,
      transparent: true,
      opacity: 0.0
    });
    var motes = new THREE.Points(moteGeo, moteMat);
    scene.add(motes);

    var heroRoot = new THREE.Group();
    heroRoot.position.set(0, 0.11, 0);
    scene.add(heroRoot);

    var proceduralHero = new THREE.Group();
    heroRoot.add(proceduralHero);

    var thobeMat = new THREE.MeshStandardMaterial({ color: 0xf3efe6, roughness: 0.78 });
    var bishtMat = new THREE.MeshStandardMaterial({ color: 0x1b2634, roughness: 0.72 });
    var goldTrimMat = new THREE.MeshStandardMaterial({ color: 0xd4ad58, roughness: 0.32, metalness: 0.72 });
    var skinMat = new THREE.MeshStandardMaterial({ color: 0xcfaa8b, roughness: 0.65 });
    var ghutraMat = new THREE.MeshStandardMaterial({ color: 0xf7f5ef, roughness: 0.72 });
    var iqalMat = new THREE.MeshStandardMaterial({ color: 0x121519, roughness: 0.5 });

    var bodyPivot = new THREE.Group();
    proceduralHero.add(bodyPivot);

    var thobeSkirt = new THREE.Mesh(
      new THREE.CylinderGeometry(0.24, 0.36, 1.05, 18),
      thobeMat
    );
    thobeSkirt.position.y = 0.54;
    thobeSkirt.castShadow = true;
    thobeSkirt.receiveShadow = true;
    bodyPivot.add(thobeSkirt);

    var thobeTorso = new THREE.Mesh(
      new THREE.CylinderGeometry(0.23, 0.24, 0.45, 16),
      thobeMat
    );
    thobeTorso.position.y = 1.24;
    thobeTorso.castShadow = true;
    bodyPivot.add(thobeTorso);

    var bishtBack = new THREE.Mesh(
      new THREE.CylinderGeometry(0.26, 0.39, 1.32, 18, 1, true, Math.PI * 0.2, Math.PI * 1.6),
      bishtMat
    );
    bishtBack.position.y = 0.8;
    bishtBack.material.side = THREE.DoubleSide;
    bishtBack.castShadow = true;
    bodyPivot.add(bishtBack);

    var leftTrim = new THREE.Mesh(new THREE.BoxGeometry(0.035, 1.28, 0.03), goldTrimMat);
    leftTrim.position.set(-0.17, 0.81, 0.23);
    bodyPivot.add(leftTrim);

    var rightTrim = new THREE.Mesh(new THREE.BoxGeometry(0.035, 1.28, 0.03), goldTrimMat);
    rightTrim.position.set(0.17, 0.81, 0.23);
    bodyPivot.add(rightTrim);

    var leftArmGroup = new THREE.Group();
    leftArmGroup.position.set(-0.27, 1.36, 0);
    var leftSleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 0.52, 12), bishtMat);
    leftSleeve.position.y = -0.24;
    leftSleeve.castShadow = true;
    leftArmGroup.add(leftSleeve);
    bodyPivot.add(leftArmGroup);

    var rightArmGroup = new THREE.Group();
    rightArmGroup.position.set(0.27, 1.36, 0);
    var rightSleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 0.52, 12), bishtMat);
    rightSleeve.position.y = -0.24;
    rightSleeve.castShadow = true;
    rightArmGroup.add(rightSleeve);
    bodyPivot.add(rightArmGroup);

    var headGroup = new THREE.Group();
    headGroup.position.set(0, 1.64, 0);
    var smoothHead = new THREE.Mesh(new THREE.SphereGeometry(0.175, 24, 20), skinMat);
    smoothHead.castShadow = true;
    headGroup.add(smoothHead);

    var ghutraCap = new THREE.Mesh(
      new THREE.SphereGeometry(0.188, 24, 18, 0, Math.PI * 2, 0, Math.PI * 0.58),
      ghutraMat
    );
    ghutraCap.position.y = 0.015;
    ghutraCap.castShadow = true;
    headGroup.add(ghutraCap);

    var ghutraDrape = new THREE.Mesh(
      new THREE.CylinderGeometry(0.19, 0.27, 0.44, 18, 1, true, Math.PI * 0.35, Math.PI * 1.3),
      ghutraMat
    );
    ghutraDrape.position.set(0, -0.15, -0.02);
    ghutraDrape.material.side = THREE.DoubleSide;
    ghutraDrape.castShadow = true;
    headGroup.add(ghutraDrape);

    var iqalRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.175, 0.024, 10, 26),
      iqalMat
    );
    iqalRing.rotation.x = Math.PI / 2;
    iqalRing.position.y = 0.095;
    headGroup.add(iqalRing);

    bodyPivot.add(headGroup);

    var matMesh = new THREE.Mesh(
      new THREE.BoxGeometry(1.5, 0.06, 0.9),
      new THREE.MeshStandardMaterial({ color: 0x7a6a53, roughness: 0.9 })
    );
    matMesh.position.set(0, 0.06, 0);
    matMesh.receiveShadow = true;
    matMesh.visible = false;
    heroRoot.add(matMesh);

    var mixer = null;
    var glbActions = {};
    var activeGlbAction = null;
    var glbLoaded = false;

    function findClipAction(clipCandidates) {
      for (var c = 0; c < clipCandidates.length; c++) {
        if (glbActions[clipCandidates[c]]) return glbActions[clipCandidates[c]];
      }
      return null;
    }

    function playGlbClip(typeKey) {
      if (!glbLoaded || !mixer) return;
      var candidates = INITIAL.clipNames[typeKey] || INITIAL.clipNames.idle;
      var nextAct = findClipAction(candidates) || findClipAction(INITIAL.clipNames.idle);
      if (!nextAct) return;
      if (activeGlbAction && activeGlbAction !== nextAct) {
        activeGlbAction.fadeOut(0.35);
      }
      nextAct.reset().fadeIn(0.35).play();
      if (typeKey !== 'idle') {
        nextAct.setLoop(THREE.LoopOnce, 1);
        nextAct.clampWhenFinished = true;
      } else {
        nextAct.setLoop(THREE.LoopRepeat, Infinity);
      }
      activeGlbAction = nextAct;
    }

    if (INITIAL.glbUrl && INITIAL.glbUrl.length > 4) {
      var loader = new THREE.GLTFLoader();
      loader.load(
        INITIAL.glbUrl,
        function (gltf) {
          var model = gltf.scene;
          model.traverse(function (obj) {
            if (obj.isMesh) {
              obj.castShadow = true;
              obj.receiveShadow = true;
            }
          });
          var box = new THREE.Box3().setFromObject(model);
          var size = new THREE.Vector3();
          box.getSize(size);
          var targetHeight = 1.82;
          var sFactor = size.y > 0 ? targetHeight / size.y : 1.0;
          model.scale.setScalar(sFactor);
          box.setFromObject(model);
          model.position.y -= box.min.y;

          proceduralHero.visible = false;
          heroRoot.add(model);

          if (gltf.animations && gltf.animations.length > 0) {
            mixer = new THREE.AnimationMixer(model);
            for (var ai = 0; ai < gltf.animations.length; ai++) {
              var clip = gltf.animations[ai];
              glbActions[clip.name] = mixer.clipAction(clip);
            }
            glbLoaded = true;
            playGlbClip('idle');
          }
          postToRN({ type: 'ENGINE_READY', usingGlb: true });
        },
        undefined,
        function () {
          postToRN({ type: 'ENGINE_READY', usingGlb: false });
        }
      );
    } else {
      postToRN({ type: 'ENGINE_READY', usingGlb: false });
    }

    function applyAtmosphereAndEvolution() {
      var p = state.phase;
      var lv = state.evolutionLevel;
      var isNight = p === 'night' || p === 'last_third_night';

      if (isNight) {
        skyUniforms.topColor.value.setHex(0x060a14);
        skyUniforms.bottomColor.value.setHex(lv >= 2 ? 0x162d38 : 0x131924);
        scene.fog.color.setHex(0x101c28);
        sunLight.color.setHex(0xa8c8e8);
        sunLight.intensity = 0.72 + state.auraBoost * 0.25;
        sunLight.position.set(-7, 10, 5);
        hemiLight.color.setHex(0x527294);
        hemiLight.groundColor.setHex(0x10181f);
        hemiLight.intensity = 0.55;
        orbMesh.material.color.setHex(0xf7e3a6);
        orbHalo.material.color.setHex(0xc8a45d);
        orbGroup.position.set(-7, 11.5, -26);
        cloudMat.color.setHex(0x3a4d63);
        cloudMat.opacity = 0.45;
      } else if (p === 'fajr_dawn') {
        skyUniforms.topColor.value.setHex(0x1e2c44);
        skyUniforms.bottomColor.value.setHex(0xe2a878);
        scene.fog.color.setHex(0xb88f79);
        sunLight.color.setHex(0xffcb94);
        sunLight.intensity = 1.25;
        sunLight.position.set(-8, 6, 4);
        hemiLight.color.setHex(0x889ec4);
        hemiLight.groundColor.setHex(0x3f4038);
        hemiLight.intensity = 0.75;
        orbMesh.material.color.setHex(0xffdf9e);
        orbGroup.position.set(-8, 8, -26);
        cloudMat.color.setHex(0xf4d2bc);
        cloudMat.opacity = 0.75;
      } else if (p === 'maghrib_sunset') {
        skyUniforms.topColor.value.setHex(0x2d2442);
        skyUniforms.bottomColor.value.setHex(0xe08d58);
        scene.fog.color.setHex(0xb37459);
        sunLight.color.setHex(0xffae6e);
        sunLight.intensity = 1.35;
        sunLight.position.set(8, 5, 5);
        hemiLight.color.setHex(0xc98a73);
        hemiLight.groundColor.setHex(0x38322c);
        hemiLight.intensity = 0.72;
        orbMesh.material.color.setHex(0xffb878);
        orbGroup.position.set(8, 6.5, -26);
        cloudMat.color.setHex(0xf5bba1);
        cloudMat.opacity = 0.78;
      } else {
        skyUniforms.topColor.value.setHex(lv === 0 ? 0x5c6973 : 0x3b7491);
        skyUniforms.bottomColor.value.setHex(lv === 0 ? 0xcfc4b0 : 0xf4e4c1);
        scene.fog.color.setHex(lv === 0 ? 0xafa798 : 0x9fc2cd);
        sunLight.color.setHex(0xfff1cc);
        sunLight.intensity = 1.55 + state.auraBoost * 0.25;
        sunLight.position.set(7, 11, 6);
        hemiLight.color.setHex(0xcde8f5);
        hemiLight.groundColor.setHex(0x4b5c47);
        hemiLight.intensity = 0.85;
        orbMesh.material.color.setHex(0xfff3be);
        orbHalo.material.color.setHex(0xffd77d);
        orbGroup.position.set(-7, 11.5, -26);
        cloudMat.color.setHex(0xffffff);
        cloudMat.opacity = lv === 0 ? 0.45 : 0.88;
      }

      paintTerrain(lv, isNight);
      waterMesh.visible = lv >= 1;
      for (var pi = 0; pi < palms.length; pi++) {
        palms[pi].visible = lv >= 1 && (pi === 0 || lv >= 2);
      }
      for (var oi = 0; oi < olives.length; oi++) {
        olives[oi].visible = lv >= 2 && (oi === 0 || lv >= 3);
      }

      var targetStars = isNight ? Math.max(18, state.transitiveStarsCount) : state.transitiveStarsCount;
      starGeo.setDrawRange(0, Math.min(maxStars, targetStars));
      starMat.opacity = isNight ? 0.92 : Math.min(0.85, state.auraBoost + 0.15);

      moteMat.opacity = lv >= 2 || state.auraBoost > 0.1 ? Math.min(0.85, 0.25 + state.auraBoost * 0.6) : 0;

      if (!glbLoaded) {
        matMesh.visible = state.posture === 'sleeping' || state.posture === 'sitting';
        if (state.posture === 'sleeping') {
          bodyPivot.rotation.set(0, 0, -Math.PI / 2);
          bodyPivot.position.set(-0.65, 0.34, 0);
        } else if (state.posture === 'sitting') {
          bodyPivot.rotation.set(0, 0, 0);
          bodyPivot.position.set(0, -0.34, 0);
          thobeSkirt.scale.set(1.22, 0.65, 1.22);
          bishtBack.scale.set(1.18, 0.72, 1.18);
        } else {
          bodyPivot.rotation.set(0, 0, 0);
          bodyPivot.position.set(0, 0, 0);
          thobeSkirt.scale.set(1, 1, 1);
          bishtBack.scale.set(1, 1, 1);
        }
      }
    }

    function triggerAction(typeName) {
      state.actionType = typeName;
      state.actionTimer = 0;
      state.actionDuration = typeName === 'Jump' ? 1.25 : 1.5;
      rippleRing.scale.setScalar(1);
      rippleRing.material.opacity = 0.85;
      if (glbLoaded) {
        playGlbClip(typeName === 'Jump' ? 'jump' : 'tasbeeh');
      }
    }

    window.nafsiBridge = {
      updateState: function (nextProps) {
        if (!nextProps) return;
        state.phase = nextProps.phase || state.phase;
        state.posture = nextProps.posture || state.posture;
        if (typeof nextProps.evolutionLevel === 'number') state.evolutionLevel = nextProps.evolutionLevel;
        if (typeof nextProps.auraBoost === 'number') state.auraBoost = nextProps.auraBoost;
        if (typeof nextProps.transitiveStarsCount === 'number') state.transitiveStarsCount = nextProps.transitiveStarsCount;
        applyAtmosphereAndEvolution();
      },
      playAction: function (actionName) {
        triggerAction(actionName);
      },
      setPaused: function (isPaused) {
        state.paused = Boolean(isPaused);
      }
    };

    applyAtmosphereAndEvolution();

    var clock = new THREE.Clock();
    function animate() {
      requestAnimationFrame(animate);
      if (state.paused) return;

      var dt = Math.min(clock.getDelta(), 0.05);
      var elapsed = clock.getElapsedTime();

      if (mixer) {
        mixer.update(dt);
      }

      cloudsGroup.position.x = Math.sin(elapsed * 0.14) * 2.2;
      starPoints.rotation.y = elapsed * 0.015;

      for (var pi = 0; pi < palms.length; pi++) {
        var c = palms[pi].userData.crown;
        if (c) {
          c.rotation.z = Math.sin(elapsed * 1.4 + palms[pi].userData.seed) * 0.05;
        }
      }

      if (waterMesh.visible) {
        waterMesh.position.y = -0.16 + Math.sin(elapsed * 1.8) * 0.015;
      }

      if (moteMat.opacity > 0) {
        var mp = moteGeo.attributes.position;
        for (var m = 0; m < moteCount; m++) {
          var ny = mp.getY(m) + dt * 0.42;
          if (ny > 3.1) ny = 0.25;
          mp.setY(m, ny);
        }
        mp.needsUpdate = true;
      }

      if (rippleRing.material.opacity > 0) {
        rippleRing.scale.addScalar(dt * 2.8);
        rippleRing.material.opacity = Math.max(0, rippleRing.material.opacity - dt * 0.75);
      }

      if (!glbLoaded) {
        if (state.actionType === 'Jump') {
          state.actionTimer += dt;
          var pJump = Math.min(1, state.actionTimer / state.actionDuration);
          var arc = Math.sin(pJump * Math.PI);
          heroRoot.position.y = 0.11 + arc * 0.85;
          leftArmGroup.rotation.z = -arc * 1.1;
          rightArmGroup.rotation.z = arc * 1.1;
          if (pJump >= 1) {
            state.actionType = 'Idle';
            heroRoot.position.y = 0.11;
          }
        } else if (state.actionType === 'Tasbeeh') {
          state.actionTimer += dt;
          var pTas = Math.min(1, state.actionTimer / state.actionDuration);
          var wave = Math.sin(pTas * Math.PI);
          rightArmGroup.rotation.x = -wave * 0.75;
          headGroup.rotation.x = wave * 0.16;
          if (pTas >= 1) {
            state.actionType = 'Idle';
            rightArmGroup.rotation.x = 0;
            headGroup.rotation.x = 0;
          }
        } else {
          if (state.posture === 'walking') {
            bodyPivot.position.y = Math.abs(Math.sin(elapsed * 3.2)) * 0.04;
            leftArmGroup.rotation.x = Math.sin(elapsed * 3.2) * 0.22;
            rightArmGroup.rotation.x = -Math.sin(elapsed * 3.2) * 0.22;
          } else {
            var breath = Math.sin(elapsed * 1.8) * 0.015;
            thobeTorso.scale.set(1 + breath, 1, 1 + breath);
            leftArmGroup.rotation.z = -0.05 + Math.sin(elapsed * 1.5) * 0.02;
            rightArmGroup.rotation.z = 0.05 - Math.sin(elapsed * 1.5) * 0.02;
          }
        }
      } else if (state.actionType !== 'Idle') {
        state.actionTimer += dt;
        if (state.actionTimer >= state.actionDuration) {
          state.actionType = 'Idle';
          playGlbClip('idle');
        }
      }

      controls.update();
      renderer.render(scene, camera);
    }
    animate();

    window.addEventListener('resize', function () {
      camera.aspect = window.innerWidth / Math.max(1, window.innerHeight);
      camera.updateProjectionMatrix();
      renderer.setSize(window.innerWidth, window.innerHeight);
    });
  } catch (err) {
    postToRN({ type: 'ENGINE_FALLBACK', reason: String(err) });
  }
})();
</script>
</body>
</html>`;
}
