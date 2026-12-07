export const THREE_ENV_CHUNK_JS = `
    function makeFabricTexture(baseHex, lineHex, weaveAlpha) {
      var c = document.createElement('canvas');
      c.width = 128;
      c.height = 128;
      var ctx = c.getContext('2d');
      ctx.fillStyle = baseHex;
      ctx.fillRect(0, 0, 128, 128);
      ctx.strokeStyle = lineHex;
      ctx.globalAlpha = weaveAlpha;
      ctx.lineWidth = 1;
      for (var i = 0; i < 128; i += 4) {
        ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, 128); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(128, i); ctx.stroke();
      }
      var tex = new THREE.CanvasTexture(c);
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.RepeatWrapping;
      tex.repeat.set(3, 3);
      return tex;
    }

    function makeZariTexture() {
      var c = document.createElement('canvas');
      c.width = 128;
      c.height = 256;
      var ctx = c.getContext('2d');
      ctx.fillStyle = '#c59938';
      ctx.fillRect(0, 0, 128, 256);
      ctx.fillStyle = '#fbe397';
      for (var y = 0; y < 256; y += 16) {
        ctx.fillRect(8, y + 2, 112, 4);
        ctx.beginPath();
        ctx.arc(64, y + 10, 6, 0, Math.PI * 2);
        ctx.fill();
      }
      var tex = new THREE.CanvasTexture(c);
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.RepeatWrapping;
      tex.repeat.set(1, 5);
      return tex;
    }

    function makeStoneTexture() {
      var c = document.createElement('canvas');
      c.width = 128;
      c.height = 128;
      var ctx = c.getContext('2d');
      ctx.fillStyle = '#cfc3aa';
      ctx.fillRect(0, 0, 128, 128);
      for (var i = 0; i < 240; i++) {
        ctx.fillStyle = i % 2 === 0 ? 'rgba(90,78,58,0.12)' : 'rgba(255,250,238,0.16)';
        ctx.fillRect((i * 37) % 128, (i * 53) % 128, 4, 3);
      }
      ctx.strokeStyle = 'rgba(110,95,72,0.22)';
      ctx.strokeRect(2, 2, 124, 60);
      ctx.strokeRect(2, 66, 124, 60);
      var tex = new THREE.CanvasTexture(c);
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.RepeatWrapping;
      tex.repeat.set(2, 2);
      return tex;
    }

    function makeWaterTexture() {
      var c = document.createElement('canvas');
      c.width = 128;
      c.height = 128;
      var ctx = c.getContext('2d');
      var grad = ctx.createLinearGradient(0, 0, 128, 128);
      grad.addColorStop(0, '#44a1b8');
      grad.addColorStop(0.5, '#72cadb');
      grad.addColorStop(1, '#39889e');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 128, 128);
      ctx.strokeStyle = 'rgba(255,255,255,0.32)';
      ctx.lineWidth = 2;
      for (var w = 8; w < 128; w += 20) {
        ctx.beginPath();
        ctx.moveTo(0, w);
        ctx.quadraticCurveTo(32, w - 6, 64, w);
        ctx.quadraticCurveTo(96, w + 6, 128, w);
        ctx.stroke();
      }
      var tex = new THREE.CanvasTexture(c);
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.RepeatWrapping;
      tex.repeat.set(2, 10);
      return tex;
    }

    var thobeTex = makeFabricTexture('#f6f2e8', '#dfd7c5', 0.35);
    var bishtTex = makeFabricTexture('#182433', '#2e4157', 0.34);
    var abayaTex = makeFabricTexture('#1d2e32', '#345258', 0.34);
    var zariTex = makeZariTexture();
    var stoneTex = makeStoneTexture();
    var waterTex = makeWaterTexture();

    var hemiLight = new THREE.HemisphereLight(0xdff2ff, 0x4b5c47, 0.92);
    scene.add(hemiLight);

    var sunLight = new THREE.DirectionalLight(0xfff1d0, 1.62);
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

    var rimLight = new THREE.DirectionalLight(0x9be0ca, 0.62);
    rimLight.position.set(-6, 5, -7);
    scene.add(rimLight);

    var lanternPointLight = new THREE.PointLight(0xffb85c, 0.9, 9, 1.8);
    lanternPointLight.position.set(-2.35, 1.65, -1.65);
    scene.add(lanternPointLight);

    var skyUniforms = {
      topColor: { value: new THREE.Color(0x3a6d85) },
      bottomColor: { value: new THREE.Color(0xf0dfc2) },
      offset: { value: 6.0 },
      exponent: { value: 0.7 }
    };
    var skyMesh = new THREE.Mesh(
      new THREE.SphereGeometry(95, 24, 16),
      new THREE.ShaderMaterial({
        uniforms: skyUniforms,
        side: THREE.BackSide,
        depthWrite: false,
        vertexShader: 'varying vec3 vWorldPosition; void main() { vec4 wp = modelMatrix * vec4(position, 1.0); vWorldPosition = wp.xyz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
        fragmentShader: 'uniform vec3 topColor; uniform vec3 bottomColor; uniform float offset; uniform float exponent; varying vec3 vWorldPosition; void main() { float h = normalize(vWorldPosition + vec3(0.0, offset, 0.0)).y; gl_FragColor = vec4(mix(bottomColor, topColor, max(pow(max(h, 0.0), exponent), 0.0)), 1.0); }'
      })
    );
    scene.add(skyMesh);

    var orbGroup = new THREE.Group();
    var orbMesh = new THREE.Mesh(new THREE.SphereGeometry(1.75, 24, 24), new THREE.MeshBasicMaterial({ color: 0xffe8a3 }));
    var orbHalo = new THREE.Mesh(new THREE.SphereGeometry(2.95, 24, 24), new THREE.MeshBasicMaterial({ color: 0xffd77d, transparent: true, opacity: 0.25 }));
    orbGroup.add(orbMesh);
    orbGroup.add(orbHalo);
    orbGroup.position.set(-7, 11.5, -28);
    scene.add(orbGroup);

    var cloudsGroup = new THREE.Group();
    var cloudMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.95, transparent: true, opacity: 0.88 });
    function createCloud(x, y, z, s) {
      var g = new THREE.Group();
      var parts = [[0,0,0,1.2],[1.1,-0.15,0.1,0.9],[-1.05,-0.18,-0.1,0.85],[0.42,0.38,-0.05,0.8]];
      for (var i = 0; i < parts.length; i++) {
        var m = new THREE.Mesh(new THREE.SphereGeometry(parts[i][3], 14, 12), cloudMat);
        m.position.set(parts[i][0], parts[i][1], parts[i][2]);
        m.scale.set(1.28, 0.68, 0.88);
        g.add(m);
      }
      g.position.set(x, y, z);
      g.scale.setScalar(s);
      return g;
    }
    cloudsGroup.add(createCloud(6.5, 8.2, -18, 1.35));
    cloudsGroup.add(createCloud(-10, 9.8, -24, 1.6));
    cloudsGroup.add(createCloud(13, 10.6, -28, 1.25));
    scene.add(cloudsGroup);

    var birds = [];
    var birdMat = new THREE.MeshBasicMaterial({ color: 0x263442, side: THREE.DoubleSide });
    for (var bi = 0; bi < 4; bi++) {
      var b = new THREE.Group();
      var lw = new THREE.Mesh(new THREE.PlaneGeometry(0.28, 0.09), birdMat); lw.position.x = -0.14;
      var rw = new THREE.Mesh(new THREE.PlaneGeometry(0.28, 0.09), birdMat); rw.position.x = 0.14;
      b.add(lw); b.add(rw);
      b.position.set(-4 + bi * 2.2, 5.4 + (bi % 2) * 0.8, -11 - bi * 1.4);
      b.userData = { lw: lw, rw: rw, offset: bi * 1.3 };
      scene.add(b);
      birds.push(b);
    }

    var maxStars = 48;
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
    var starMat = new THREE.PointsMaterial({ color: 0xfff0b3, size: 0.46, transparent: true, opacity: 0.92 });
    var starPoints = new THREE.Points(starGeo, starMat);
    scene.add(starPoints);

    var terrainGeo = new THREE.PlaneGeometry(68, 68, 56, 56);
    terrainGeo.rotateX(-Math.PI / 2);
    var posAttr = terrainGeo.attributes.position;
    var terrainColors = new Float32Array(posAttr.count * 3);
    var baseHeights = new Float32Array(posAttr.count);
    for (var vi = 0; vi < posAttr.count; vi++) {
      var vx = posAttr.getX(vi);
      var vz = posAttr.getZ(vi);
      var dist = Math.sqrt(vx * vx + vz * vz);
      var rCenterX = -2.8 + Math.sin(vz * 0.18) * 1.25;
      var dRiver = Math.abs(vx - rCenterX);
      var rCarve = dRiver < 2.25 ? -0.48 * Math.cos((dRiver / 2.25) * (Math.PI / 2)) : 0;
      var rimRise = Math.max(0, dist - 8.2);
      var mtn = rimRise > 0 ? Math.pow(rimRise * 0.17, 1.38) * (0.65 + 0.35 * Math.sin(vx * 0.32) * Math.cos(vz * 0.28)) : 0;
      if (vz > 5 && dist < 12) mtn *= 0.2;
      var hv = rCarve + mtn + Math.sin(vx * 0.4) * Math.cos(vz * 0.4) * 0.05;
      if (dist < 2.8) hv = Math.max(-0.03, Math.min(0.04, hv * 0.18));
      posAttr.setY(vi, hv);
      baseHeights[vi] = hv;
    }
    terrainGeo.setAttribute('color', new THREE.BufferAttribute(terrainColors, 3));
    terrainGeo.computeVertexNormals();
    var terrainMesh = new THREE.Mesh(terrainGeo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, metalness: 0.04 }));
    terrainMesh.receiveShadow = true;
    scene.add(terrainMesh);

    function paintTerrain(level, isNight) {
      var colAttr = terrainGeo.attributes.color;
      var sandDry = new THREE.Color(isNight ? 0x2b2722 : 0xa38e73);
      var grassLush = new THREE.Color(isNight ? 0x1b4739 : 0x48895d);
      var mtnRock = new THREE.Color(isNight ? 0x23303d : 0x707e85);
      var bankEarth = new THREE.Color(isNight ? 0x252824 : 0x7c7058);
      var gf = level === 0 ? 0.1 : level === 1 ? 0.48 : level === 2 ? 0.76 : 1.0;
      for (var i = 0; i < posAttr.count; i++) {
        var hy = baseHeights[i];
        var c = sandDry.clone().lerp(grassLush, gf);
        if (hy < -0.09) c.lerp(bankEarth, 0.72);
        else if (hy > 1.7) c.lerp(mtnRock, Math.min(1, (hy - 1.7) / 3.0));
        colAttr.setXYZ(i, c.r, c.g, c.b);
      }
      colAttr.needsUpdate = true;
    }

    var waterGroup = new THREE.Group();
    var waterGeo = new THREE.PlaneGeometry(4.2, 54, 16, 50);
    waterGeo.rotateX(-Math.PI / 2);
    var waterPos = waterGeo.attributes.position;
    for (var wi = 0; wi < waterPos.count; wi++) {
      var wz = waterPos.getZ(wi);
      waterPos.setX(wi, waterPos.getX(wi) + (-2.8 + Math.sin(wz * 0.18) * 1.25));
    }
    waterGeo.computeVertexNormals();
    var waterMesh = new THREE.Mesh(waterGeo, new THREE.MeshStandardMaterial({ map: waterTex, color: 0x6ac8dc, roughness: 0.14, metalness: 0.58, transparent: true, opacity: 0.9 }));
    waterMesh.position.y = -0.15;
    waterMesh.receiveShadow = true;
    waterGroup.add(waterMesh);
    scene.add(waterGroup);

    var waterRippleMesh = new THREE.Mesh(
      new THREE.RingGeometry(0.25, 0.4, 32),
      new THREE.MeshBasicMaterial({ color: 0xcff8ff, side: THREE.DoubleSide, transparent: true, opacity: 0 })
    );
    waterRippleMesh.rotation.x = -Math.PI / 2;
    waterRippleMesh.position.set(-2.6, -0.11, 0.8);
    scene.add(waterRippleMesh);

    var platformGroup = new THREE.Group();
    var stoneBase = new THREE.Mesh(new THREE.CylinderGeometry(1.38, 1.56, 0.16, 32), new THREE.MeshStandardMaterial({ map: stoneTex, roughness: 0.85 }));
    stoneBase.position.y = 0.05; stoneBase.receiveShadow = true; stoneBase.castShadow = true;
    var stoneRim = new THREE.Mesh(new THREE.TorusGeometry(1.38, 0.045, 10, 36), new THREE.MeshStandardMaterial({ map: zariTex, color: 0xe6be63, roughness: 0.3, metalness: 0.7 }));
    stoneRim.rotation.x = Math.PI / 2; stoneRim.position.y = 0.13;
    platformGroup.add(stoneBase); platformGroup.add(stoneRim);
    scene.add(platformGroup);

    var lanternGroup = new THREE.Group();
    lanternGroup.position.set(-2.35, 0, -1.65);
    var archMat = new THREE.MeshStandardMaterial({ map: stoneTex, roughness: 0.86 });
    var colL = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 2.05, 12), archMat); colL.position.set(-0.55, 1.02, 0); colL.castShadow = true;
    var colR = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 2.05, 12), archMat); colR.position.set(0.55, 1.02, 0); colR.castShadow = true;
    var archTop = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.11, 10, 20, Math.PI), archMat); archTop.position.set(0, 2.04, 0); archTop.castShadow = true;
    var brassMat = new THREE.MeshStandardMaterial({ color: 0x9c7432, metalness: 0.78, roughness: 0.28 });
    var lChain = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.45, 6), brassMat); lChain.position.set(0, 2.28, 0);
    var lanternCoreMat = new THREE.MeshStandardMaterial({ color: 0xffd98a, emissive: 0xffa630, emissiveIntensity: 1.4, roughness: 0.2 });
    var lBody = new THREE.Mesh(new THREE.OctahedronGeometry(0.17, 0), lanternCoreMat); lBody.position.set(0, 1.92, 0);
    var lCap = new THREE.Mesh(new THREE.ConeGeometry(0.19, 0.14, 6), brassMat); lCap.position.set(0, 2.07, 0);
    lanternGroup.add(colL); lanternGroup.add(colR); lanternGroup.add(archTop); lanternGroup.add(lChain); lanternGroup.add(lBody); lanternGroup.add(lCap);
    scene.add(lanternGroup);

    var floraGroup = new THREE.Group();
    scene.add(floraGroup);
    function createPalmTree(x, z, scale) {
      var palm = new THREE.Group();
      var trunkMat = new THREE.MeshStandardMaterial({ color: 0x6b4b32, roughness: 0.92 });
      var leafMat = new THREE.MeshStandardMaterial({ color: 0x3e8856, roughness: 0.68 });
      var dateMat = new THREE.MeshStandardMaterial({ color: 0xc98b2c, roughness: 0.55 });
      for (var seg = 0; seg < 7; seg++) {
        var cyl = new THREE.Mesh(new THREE.CylinderGeometry(0.12 - seg * 0.01, 0.145 - seg * 0.01, 0.54, 10), trunkMat);
        cyl.position.set(seg * 0.045, seg * 0.46 + 0.25, 0); cyl.rotation.z = -0.055; cyl.castShadow = true;
        palm.add(cyl);
      }
      var crown = new THREE.Group(); crown.position.set(0.28, 3.38, 0);
      for (var d = 0; d < 3; d++) {
        var cl = new THREE.Mesh(new THREE.SphereGeometry(0.13, 8, 8), dateMat);
        var da = (d / 3) * Math.PI * 2;
        cl.position.set(Math.cos(da) * 0.22, -0.25, Math.sin(da) * 0.22); cl.scale.set(0.8, 1.4, 0.8);
        crown.add(cl);
      }
      for (var f = 0; f < 9; f++) {
        var fr = new THREE.Mesh(new THREE.ConeGeometry(0.25, 1.75, 5), leafMat);
        fr.scale.set(1.0, 1.0, 0.2);
        var ang = (f / 9) * Math.PI * 2;
        fr.position.set(Math.cos(ang) * 0.72, 0.15, Math.sin(ang) * 0.72);
        fr.rotation.order = 'YXZ'; fr.rotation.y = -ang + Math.PI / 2; fr.rotation.x = Math.PI * 0.36; fr.castShadow = true;
        crown.add(fr);
      }
      palm.add(crown); palm.position.set(x, 0, z); palm.scale.setScalar(scale);
      palm.userData = { crown: crown, seed: x + z };
      return palm;
    }
    function createOliveTree(x, z, scale) {
      var tree = new THREE.Group();
      var trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.18, 1.35, 10), new THREE.MeshStandardMaterial({ color: 0x5c432e, roughness: 0.9 }));
      trunk.position.y = 0.65; trunk.castShadow = true; tree.add(trunk);
      var cm = new THREE.MeshStandardMaterial({ color: 0x4b8a61, roughness: 0.75 });
      var blobs = [[0,1.72,0,0.72],[0.45,1.42,0.28,0.52],[-0.44,1.48,-0.24,0.54],[0.12,1.96,-0.32,0.45]];
      for (var b = 0; b < blobs.length; b++) {
        var m = new THREE.Mesh(new THREE.DodecahedronGeometry(blobs[b][3], 1), cm);
        m.position.set(blobs[b][0], blobs[b][1], blobs[b][2]); m.castShadow = true; tree.add(m);
      }
      tree.position.set(x, 0, z); tree.scale.setScalar(scale); return tree;
    }
    function createFlower(x, z, colorHex) {
      var fl = new THREE.Group();
      var st = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.02, 0.22, 6), new THREE.MeshStandardMaterial({ color: 0x488a55 }));
      st.position.y = 0.11;
      var pt = new THREE.Mesh(new THREE.SphereGeometry(0.065, 8, 8), new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.5 }));
      pt.position.y = 0.24; fl.add(st); fl.add(pt); fl.position.set(x, 0, z); return fl;
    }
    var palms = [createPalmTree(2.45, -1.8, 1.1), createPalmTree(4.1, -4.1, 0.92), createPalmTree(-5.2, -3.2, 1.0)];
    for (var pi = 0; pi < palms.length; pi++) floraGroup.add(palms[pi]);
    var olives = [createOliveTree(2.3, 1.5, 0.85), createOliveTree(-4.8, 1.6, 0.82)];
    for (var oi = 0; oi < olives.length; oi++) floraGroup.add(olives[oi]);
    var flowers = [createFlower(1.5,0.8,0xfbe397), createFlower(1.75,0.45,0xffffff), createFlower(-1.35,1.1,0xfbe397), createFlower(1.1,-1.35,0xffffff), createFlower(-1.5,-0.6,0xf6c5b8)];
    for (var fi = 0; fi < flowers.length; fi++) floraGroup.add(flowers[fi]);

    var rockMat = new THREE.MeshStandardMaterial({ map: stoneTex, roughness: 0.92 });
    var rCoords = [[-1.7,0.02,1.2,0.28],[-3.8,-0.02,-0.8,0.36],[3.1,0.05,0.6,0.32]];
    for (var ri = 0; ri < rCoords.length; ri++) {
      var rk = new THREE.Mesh(new THREE.DodecahedronGeometry(rCoords[ri][3], 1), rockMat);
      rk.position.set(rCoords[ri][0], rCoords[ri][1], rCoords[ri][2]); rk.scale.set(1.2, 0.72, 1.0); rk.castShadow = true; rk.receiveShadow = true;
      scene.add(rk);
    }

    var rippleRing = new THREE.Mesh(
      new THREE.RingGeometry(0.55, 0.72, 36),
      new THREE.MeshBasicMaterial({ color: 0xfbe397, side: THREE.DoubleSide, transparent: true, opacity: 0 })
    );
    rippleRing.rotation.x = -Math.PI / 2; rippleRing.position.y = 0.16;
    scene.add(rippleRing);

    var moteCount = 34;
    var moteGeo = new THREE.BufferGeometry();
    var motePos = new Float32Array(moteCount * 3);
    for (var mi = 0; mi < moteCount; mi++) {
      motePos[mi * 3] = (Math.random() - 0.5) * 4.5;
      motePos[mi * 3 + 1] = Math.random() * 3.2 + 0.25;
      motePos[mi * 3 + 2] = (Math.random() - 0.5) * 4.5;
    }
    moteGeo.setAttribute('position', new THREE.BufferAttribute(motePos, 3));
    var moteMat = new THREE.PointsMaterial({ color: 0xffe9a6, size: 0.095, transparent: true, opacity: 0.0 });
    scene.add(new THREE.Points(moteGeo, moteMat));
`;
