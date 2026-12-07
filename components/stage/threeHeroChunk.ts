export const THREE_HERO_CHUNK_JS = `
    var heroRoot = new THREE.Group();
    heroRoot.position.set(0, 0.12, 0);
    scene.add(heroRoot);

    var proceduralHero = new THREE.Group();
    proceduralHero.scale.setScalar(1.22);
    heroRoot.add(proceduralHero);

    var thobeMat = new THREE.MeshStandardMaterial({ map: thobeTex, roughness: 0.78 });
    var bishtMat = new THREE.MeshStandardMaterial({ map: bishtTex, roughness: 0.66 });
    var abayaMat = new THREE.MeshStandardMaterial({ map: abayaTex, roughness: 0.68 });
    var abayaShaylaMat = new THREE.MeshStandardMaterial({ map: abayaTex, color: 0x24474e, roughness: 0.68 });
    var goldTrimMat = new THREE.MeshStandardMaterial({ map: zariTex, color: 0xe6be63, roughness: 0.28, metalness: 0.76 });
    var skinMat = new THREE.MeshStandardMaterial({ color: 0xcfa786, roughness: 0.62 });
    var ghutraMat = new THREE.MeshStandardMaterial({ map: thobeTex, color: 0xffffff, roughness: 0.68 });
    var iqalMat = new THREE.MeshStandardMaterial({ color: 0x111519, roughness: 0.45 });

    // دالة نحت رداء انسيابي متصل بدون حواف أسطوانية حادة
    function createFlowingRobeGeo(hemR, waistR, shoulderR, height) {
      var pts = [
        new THREE.Vector2(hemR, 0),
        new THREE.Vector2(hemR * 0.94, height * 0.16),
        new THREE.Vector2(waistR * 1.12, height * 0.48),
        new THREE.Vector2(waistR, height * 0.72),
        new THREE.Vector2(shoulderR, height * 0.90),
        new THREE.Vector2(shoulderR * 0.72, height * 0.97),
        new THREE.Vector2(0.105, height)
      ];
      return new THREE.LatheGeometry(pts, 28);
    }

    function createSmoothArm(isFemale) {
      var g = new THREE.Group();
      var armMat = isFemale ? abayaMat : bishtMat;
      var shSphere = new THREE.Mesh(new THREE.SphereGeometry(0.088, 14, 14), armMat);
      shSphere.castShadow = true;
      var sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.075, isFemale ? 0.118 : 0.105, 0.50, 14), armMat);
      sleeve.position.y = -0.25; sleeve.castShadow = true;
      var cuff = new THREE.Mesh(new THREE.TorusGeometry(isFemale ? 0.115 : 0.103, 0.015, 8, 18), goldTrimMat);
      cuff.rotation.x = Math.PI / 2; cuff.position.y = -0.49;
      g.add(shSphere); g.add(sleeve); g.add(cuff);
      return g;
    }

    // --- 1) شخصية الشاب (نحت انسيابي + بشت وزري + غترة وعقال + بدون ملامح) ---
    var maleGroup = new THREE.Group();
    proceduralHero.add(maleGroup);
    var malePivot = new THREE.Group();
    maleGroup.add(malePivot);

    var mRobe = new THREE.Mesh(createFlowingRobeGeo(0.37, 0.22, 0.245, 1.48), thobeMat);
    mRobe.castShadow = true; mRobe.receiveShadow = true;
    malePivot.add(mRobe);

    var mCloakGeo = new THREE.LatheGeometry([
      new THREE.Vector2(0.41, 0.02),
      new THREE.Vector2(0.36, 0.35),
      new THREE.Vector2(0.27, 0.85),
      new THREE.Vector2(0.28, 1.32),
      new THREE.Vector2(0.18, 1.45)
    ], 26, Math.PI * 0.22, Math.PI * 1.56);
    var mBisht = new THREE.Mesh(mCloakGeo, bishtMat);
    mBisht.material.side = THREE.DoubleSide; mBisht.castShadow = true;
    malePivot.add(mBisht);

    var mTrimL = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.028, 1.32, 8), goldTrimMat);
    mTrimL.position.set(-0.18, 0.74, 0.22); mTrimL.rotation.z = -0.05;
    var mTrimR = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.028, 1.32, 8), goldTrimMat);
    mTrimR.position.set(0.18, 0.74, 0.22); mTrimR.rotation.z = 0.05;
    malePivot.add(mTrimL); malePivot.add(mTrimR);

    var mLeftArm = createSmoothArm(false); mLeftArm.position.set(-0.27, 1.35, 0);
    var mRightArm = createSmoothArm(false); mRightArm.position.set(0.27, 1.35, 0);
    malePivot.add(mLeftArm); malePivot.add(mRightArm);

    var mHead = new THREE.Group(); mHead.position.set(0, 1.65, 0);
    var mNeck = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.082, 0.14, 14), skinMat); mNeck.position.y = -0.14;
    var mHeadBall = new THREE.Mesh(new THREE.SphereGeometry(0.172, 26, 22), skinMat); mHeadBall.castShadow = true;
    var mCap = new THREE.Mesh(new THREE.SphereGeometry(0.186, 24, 18, 0, Math.PI * 2, 0, Math.PI * 0.58), ghutraMat);
    mCap.position.y = 0.015; mCap.castShadow = true;
    var mDrape = new THREE.Mesh(
      new THREE.LatheGeometry([new THREE.Vector2(0.29, -0.38), new THREE.Vector2(0.23, -0.15), new THREE.Vector2(0.185, 0.02)], 22, Math.PI * 0.30, Math.PI * 1.40),
      ghutraMat
    );
    mDrape.material.side = THREE.DoubleSide; mDrape.castShadow = true;
    var mIqal1 = new THREE.Mesh(new THREE.TorusGeometry(0.172, 0.018, 10, 26), iqalMat);
    mIqal1.rotation.x = Math.PI / 2; mIqal1.position.y = 0.092;
    var mIqal2 = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.016, 10, 26), iqalMat);
    mIqal2.rotation.x = Math.PI / 2; mIqal2.position.y = 0.122;
    mHead.add(mNeck); mHead.add(mHeadBall); mHead.add(mCap); mHead.add(mDrape); mHead.add(mIqal1); mHead.add(mIqal2);
    malePivot.add(mHead);

    // --- 2) شخصية الفتاة (عباءة انسيابية محتشمة + طرحة ناعمة + تطريز ذهبي + بدون ملامح) ---
    var femaleGroup = new THREE.Group();
    femaleGroup.visible = false;
    proceduralHero.add(femaleGroup);
    var femalePivot = new THREE.Group();
    femaleGroup.add(femalePivot);

    var fRobe = new THREE.Mesh(createFlowingRobeGeo(0.44, 0.21, 0.225, 1.48), abayaMat);
    fRobe.castShadow = true; fRobe.receiveShadow = true;
    femalePivot.add(fRobe);

    var fHemGold = new THREE.Mesh(new THREE.TorusGeometry(0.435, 0.016, 8, 32), goldTrimMat);
    fHemGold.rotation.x = Math.PI / 2; fHemGold.position.y = 0.025;
    femalePivot.add(fHemGold);

    var fTrimFront = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.024, 1.25, 8), goldTrimMat);
    fTrimFront.position.set(0, 0.72, 0.24);
    femalePivot.add(fTrimFront);

    var fLeftArm = createSmoothArm(true); fLeftArm.position.set(-0.24, 1.35, 0);
    var fRightArm = createSmoothArm(true); fRightArm.position.set(0.24, 1.35, 0);
    femalePivot.add(fLeftArm); femalePivot.add(fRightArm);

    var fHead = new THREE.Group(); fHead.position.set(0, 1.63, 0);
    var fHeadBall = new THREE.Mesh(new THREE.SphereGeometry(0.168, 26, 22), skinMat); fHeadBall.castShadow = true;
    var fHijabCap = new THREE.Mesh(new THREE.SphereGeometry(0.184, 24, 18, 0, Math.PI * 2, 0, Math.PI * 0.68), abayaShaylaMat);
    fHijabCap.position.y = 0.01; fHijabCap.rotation.x = -0.18; fHijabCap.castShadow = true;
    var fShaylaDrape = new THREE.Mesh(
      new THREE.LatheGeometry([new THREE.Vector2(0.32, -0.44), new THREE.Vector2(0.24, -0.20), new THREE.Vector2(0.184, 0.02)], 24, Math.PI * 0.22, Math.PI * 1.56),
      abayaShaylaMat
    );
    fShaylaDrape.material.side = THREE.DoubleSide; fShaylaDrape.castShadow = true;
    var fNeckWrap = new THREE.Mesh(new THREE.TorusGeometry(0.145, 0.036, 10, 24), abayaShaylaMat);
    fNeckWrap.rotation.x = Math.PI / 2; fNeckWrap.position.y = -0.13;
    fHead.add(fHeadBall); fHead.add(fHijabCap); fHead.add(fShaylaDrape); fHead.add(fNeckWrap);
    femalePivot.add(fHead);

    var maleRig = { pivot: malePivot, leftArm: mLeftArm, rightArm: mRightArm, head: mHead, robe: mRobe };
    var femaleRig = { pivot: femalePivot, leftArm: fLeftArm, rightArm: fRightArm, head: fHead, robe: fRobe };

    var matMesh = new THREE.Mesh(
      new THREE.BoxGeometry(1.65, 0.06, 0.96),
      new THREE.MeshStandardMaterial({ map: zariTex, color: 0x7c674f, roughness: 0.88 })
    );
    matMesh.position.set(0, 0.06, 0); matMesh.receiveShadow = true; matMesh.visible = false;
    scene.add(matMesh);

    function tagTarget(rootObj, targetName) {
      rootObj.traverse(function (child) { child.userData.interactTarget = targetName; });
    }
    tagTarget(heroRoot, 'hero'); tagTarget(platformGroup, 'hero');
    tagTarget(waterGroup, 'water'); tagTarget(floraGroup, 'flora');
    tagTarget(lanternGroup, 'lantern'); tagTarget(orbGroup, 'sky'); tagTarget(skyMesh, 'sky');

    var interactiveObjects = [heroRoot, platformGroup, waterGroup, floraGroup, lanternGroup, orbGroup, skyMesh];
    var raycaster = new THREE.Raycaster();
    var pointerNdc = new THREE.Vector2();
    var targetMessages = {
      hero: ['سبحان الله وبحمده', 'لا إله إلا الله وحده لا شريك له', 'أستغفر الله وأتوب إليه'],
      water: ['حُطّت خطاياه وإن كانت مثل زبد البحر', 'اللهم طهّر قلبي بالماء والثلج والبرد'],
      flora: ['غراس الجنة: سبحان الله والحمد لله ولا إله إلا الله والله أكبر', 'سبحان من أنبت الزرع وأخرج الرزق'],
      lantern: ['الله نور السماوات والأرض', 'من قرأ سورة الكهف أضاء له من النور'],
      sky: ['ربنا ما خلقت هذا باطلاً سبحانك', 'سبحان الذي يسبح الرعد والملائكة بحمده']
    };
    var tapCounter = 0;

    function handleTargetTap(targetName) {
      var list = targetMessages[targetName] || targetMessages.hero;
      var whisper = list[tapCounter % list.length];
      tapCounter++;
      if (targetName === 'water') triggerAction('WaterRipple');
      else if (targetName === 'flora') triggerAction('FloraBloom');
      else if (targetName === 'lantern') triggerAction('LanternGlow');
      else if (targetName === 'sky') triggerAction('SkyGaze');
      else triggerAction('Tasbeeh');
      postToRN({ type: 'SCENE_TAP', target: targetName, whisper: whisper });
    }

    renderer.domElement.addEventListener('pointerup', function (e) {
      pointerNdc.x = (e.clientX / window.innerWidth) * 2 - 1;
      pointerNdc.y = -(e.clientY / window.innerHeight) * 2 + 1;
      raycaster.setFromCamera(pointerNdc, camera);
      var hits = raycaster.intersectObjects(interactiveObjects, true);
      var chosenTarget = 'hero';
      for (var hi = 0; hi < hits.length; hi++) {
        var t = hits[hi].object.userData && hits[hi].object.userData.interactTarget;
        if (t && hits[hi].object.visible) { chosenTarget = t; break; }
      }
      handleTargetTap(chosenTarget);
    });

    // محرك التجول الذاتي للشخصية داخل الواحة على راحتها (بدون دوران الكاميرا)
    var roamWaypoints = [
      { x: 0.0, z: 0.0, mode: "sit", duration: 6.5 },
      { x: -0.55, z: 0.45, mode: "reflect", duration: 4.5 },
      { x: 0.58, z: -0.35, mode: "reflect", duration: 4.8 },
      { x: -0.52, z: -0.45, mode: "reflect", duration: 4.5 },
      { x: 0.42, z: 0.52, mode: "reflect", duration: 4.2 }
    ];
    var ai = {
      wpIndex: 0,
      phase: 'pause',
      timer: 3.5,
      targetX: 0,
      targetZ: 0
    };

    var mixer = null, glbActions = {}, activeGlbAction = null, glbModelRef = null, glbLoaded = false;
    function findClipAction(cands) {
      for (var c = 0; c < cands.length; c++) if (glbActions[cands[c]]) return glbActions[cands[c]];
      return null;
    }
    function playGlbClip(typeKey) {
      if (!glbLoaded || !mixer) return;
      var nextAct = findClipAction(INITIAL.clipNames[typeKey] || INITIAL.clipNames.idle) || findClipAction(INITIAL.clipNames.idle);
      if (!nextAct) return;
      if (activeGlbAction && activeGlbAction !== nextAct) activeGlbAction.fadeOut(0.35);
      nextAct.reset().fadeIn(0.35).play();
      if (typeKey !== 'idle') { nextAct.setLoop(THREE.LoopOnce, 1); nextAct.clampWhenFinished = true; }
      else { nextAct.setLoop(THREE.LoopRepeat, Infinity); }
      activeGlbAction = nextAct;
    }
    function loadGlbFromUrl(url) {
      if (glbModelRef) { heroRoot.remove(glbModelRef); glbModelRef = null; }
      mixer = null; glbActions = {}; activeGlbAction = null; glbLoaded = false;
      if (!url || url.length < 6) {
        proceduralHero.visible = true;
        postToRN({ type: 'ENGINE_READY', usingGlb: false });
        return;
      }
      new THREE.GLTFLoader().load(url, function (gltf) {
        var model = gltf.scene;
        model.traverse(function (o) { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } o.userData.interactTarget = 'hero'; });
        var box = new THREE.Box3().setFromObject(model); var size = new THREE.Vector3(); box.getSize(size);
        model.scale.setScalar(size.y > 0 ? 2.15 / size.y : 1.0);
        box.setFromObject(model); model.position.y -= box.min.y;
        proceduralHero.visible = false; glbModelRef = model; heroRoot.add(model);
        if (gltf.animations && gltf.animations.length > 0) {
          mixer = new THREE.AnimationMixer(model);
          for (var aiIdx = 0; aiIdx < gltf.animations.length; aiIdx++) glbActions[gltf.animations[aiIdx].name] = mixer.clipAction(gltf.animations[aiIdx]);
          glbLoaded = true; playGlbClip('idle');
        }
        postToRN({ type: 'ENGINE_READY', usingGlb: true });
      }, undefined, function () { proceduralHero.visible = true; postToRN({ type: 'ENGINE_READY', usingGlb: false }); });
    }
    loadGlbFromUrl(state.glbUrl);

    function applyAtmosphereAndEvolution() {
      var p = state.phase, lv = state.evolutionLevel, isNight = p === 'night' || p === 'last_third_night';
      if (isNight) {
        skyUniforms.topColor.value.setHex(0x050912); skyUniforms.bottomColor.value.setHex(lv >= 2 ? 0x152c38 : 0x121824);
        scene.fog.color.setHex(0x101c28); sunLight.color.setHex(0xa8c8e8); sunLight.intensity = 0.78 + state.auraBoost * 0.25;
        sunLight.position.set(-7, 10, 5); hemiLight.color.setHex(0x527294); hemiLight.groundColor.setHex(0x10181f); hemiLight.intensity = 0.6;
        lanternPointLight.intensity = 1.65; orbMesh.material.color.setHex(0xf7e3a6); orbHalo.material.color.setHex(0xc8a45d);
        cloudMat.color.setHex(0x3a4d63); cloudMat.opacity = 0.45;
      } else if (p === 'fajr_dawn') {
        skyUniforms.topColor.value.setHex(0x1e2c44); skyUniforms.bottomColor.value.setHex(0xe2a878);
        scene.fog.color.setHex(0xb88f79); sunLight.color.setHex(0xffcb94); sunLight.intensity = 1.3;
        sunLight.position.set(-8, 6, 4); hemiLight.color.setHex(0x889ec4); hemiLight.groundColor.setHex(0x3f4038); hemiLight.intensity = 0.78;
        lanternPointLight.intensity = 1.1; orbMesh.material.color.setHex(0xffdf9e); cloudMat.color.setHex(0xf4d2bc); cloudMat.opacity = 0.76;
      } else if (p === 'maghrib_sunset') {
        skyUniforms.topColor.value.setHex(0x2d2442); skyUniforms.bottomColor.value.setHex(0xe08d58);
        scene.fog.color.setHex(0xb37459); sunLight.color.setHex(0xffae6e); sunLight.intensity = 1.4;
        sunLight.position.set(8, 5, 5); hemiLight.color.setHex(0xc98a73); hemiLight.groundColor.setHex(0x38322c); hemiLight.intensity = 0.75;
        lanternPointLight.intensity = 1.45; orbMesh.material.color.setHex(0xffb878); cloudMat.color.setHex(0xf5bba1); cloudMat.opacity = 0.8;
      } else {
        skyUniforms.topColor.value.setHex(lv === 0 ? 0x5c6973 : 0x367290); skyUniforms.bottomColor.value.setHex(lv === 0 ? 0xcfc4b0 : 0xf6e6c4);
        scene.fog.color.setHex(lv === 0 ? 0xafa798 : 0xa2c6d1); sunLight.color.setHex(0xfff1cc); sunLight.intensity = 1.62 + state.auraBoost * 0.25;
        sunLight.position.set(7, 11, 6); hemiLight.color.setHex(0xcde8f5); hemiLight.groundColor.setHex(0x4b5c47); hemiLight.intensity = 0.88;
        lanternPointLight.intensity = 0.45; orbMesh.material.color.setHex(0xfff3be); orbHalo.material.color.setHex(0xffd77d);
        cloudMat.color.setHex(0xffffff); cloudMat.opacity = lv === 0 ? 0.45 : 0.9;
      }
      paintTerrain(lv, isNight);
      waterGroup.visible = lv >= 1;
      for (var pi = 0; pi < palms.length; pi++) palms[pi].visible = lv >= 1 && (pi === 0 || lv >= 2);
      for (var oi = 0; oi < olives.length; oi++) olives[oi].visible = lv >= 2 && (oi === 0 || lv >= 3);
      for (var fi = 0; fi < flowers.length; fi++) flowers[fi].visible = lv >= 2;
      starGeo.setDrawRange(0, Math.min(maxStars, isNight ? Math.max(20, state.transitiveStarsCount) : state.transitiveStarsCount));
      starMat.opacity = isNight ? 0.94 : Math.min(0.88, state.auraBoost + 0.18);
      moteMat.opacity = lv >= 2 || state.auraBoost > 0.1 ? Math.min(0.88, 0.28 + state.auraBoost * 0.6) : 0;

      maleGroup.visible = state.gender !== 'female';
      femaleGroup.visible = state.gender === 'female';
      matMesh.visible = state.posture === 'sleeping' || (ai.phase === 'sit');
    }

    function triggerAction(typeName) {
      if (typeName === 'WaterRipple') { state.waterPulse = 1.0; waterRippleMesh.scale.setScalar(1); waterRippleMesh.material.opacity = 0.9; return; }
      if (typeName === 'FloraBloom') { state.floraPulse = 1.0; return; }
      if (typeName === 'LanternGlow') { state.lanternPulse = 1.0; return; }
      if (typeName === 'SkyGaze') {
        targetCamPos.set(0.25, 1.85, 5.2); targetLookAt.set(0, 2.25, -3.5); state.camTransitioning = true;
        setTimeout(function () { targetCamPos.set(0.15, 2.35, 6.8); targetLookAt.set(0, 1.05, 0); state.camTransitioning = true; }, 2200);
        return;
      }
      state.actionType = typeName; state.actionTimer = 0; state.actionDuration = typeName === 'Jump' ? 1.25 : 1.5;
      rippleRing.position.set(heroRoot.position.x, 0.16, heroRoot.position.z);
      rippleRing.scale.setScalar(1); rippleRing.material.opacity = 0.9;
      if (glbLoaded) playGlbClip(typeName === 'Jump' ? 'jump' : 'tasbeeh');
    }

    window.nafsiBridge = {
      updateState: function (nextProps) {
        if (!nextProps) return;
        if (nextProps.gender) state.gender = nextProps.gender;
        state.phase = nextProps.phase || state.phase;
        state.posture = nextProps.posture || state.posture;
        if (typeof nextProps.evolutionLevel === 'number') state.evolutionLevel = nextProps.evolutionLevel;
        if (typeof nextProps.auraBoost === 'number') state.auraBoost = nextProps.auraBoost;
        if (typeof nextProps.transitiveStarsCount === 'number') state.transitiveStarsCount = nextProps.transitiveStarsCount;
        if (typeof nextProps.glbUrl === 'string' && nextProps.glbUrl !== state.glbUrl) {
          state.glbUrl = nextProps.glbUrl; loadGlbFromUrl(state.glbUrl);
        }
        applyAtmosphereAndEvolution();
      },
      playAction: function (actionName) { triggerAction(actionName); },
      setCameraPreset: function (preset) {
        if (preset === 'panorama') { targetCamPos.set(0.25, 2.95, 8.4); targetLookAt.set(-0.25, 1.05, -0.5); }
        else { targetCamPos.set(0.15, 2.35, 6.8); targetLookAt.set(0, 1.05, 0); }
        state.camTransitioning = true;
      },
      setAutoRotate: function () {},
      setPaused: function (isPaused) { state.paused = Boolean(isPaused); }
    };

    applyAtmosphereAndEvolution();
    var clock = new THREE.Clock();
    function animate() {
      requestAnimationFrame(animate);
      if (state.paused) return;
      var dt = Math.min(clock.getDelta(), 0.05); var elapsed = clock.getElapsedTime();

      if (state.camTransitioning) {
        camera.position.lerp(targetCamPos, dt * 3.8);
        camLookAt.lerp(targetLookAt, dt * 3.8);
        camera.lookAt(camLookAt);
        if (camera.position.distanceTo(targetCamPos) < 0.03) state.camTransitioning = false;
      }

      if (mixer) mixer.update(dt);
      cloudsGroup.position.x = Math.sin(elapsed * 0.14) * 2.2;
      starPoints.rotation.y = elapsed * 0.015;
      for (var bi = 0; bi < birds.length; bi++) {
        var bd = birds[bi], flap = Math.sin(elapsed * 6.5 + bd.userData.offset) * 0.45;
        bd.userData.lw.rotation.z = flap; bd.userData.rw.rotation.z = -flap;
        bd.position.x += dt * 0.55; if (bd.position.x > 14) bd.position.x = -14;
      }
      var extraSway = state.floraPulse > 0 ? Math.sin(elapsed * 14) * 0.14 * state.floraPulse : 0;
      if (state.floraPulse > 0) state.floraPulse = Math.max(0, state.floraPulse - dt * 0.8);
      for (var pi = 0; pi < palms.length; pi++) {
        var c = palms[pi].userData.crown;
        if (c) c.rotation.z = Math.sin(elapsed * 1.4 + palms[pi].userData.seed) * 0.05 + extraSway;
      }
      if (waterGroup.visible) { waterTex.offset.y -= dt * 0.25; waterMesh.position.y = -0.15 + Math.sin(elapsed * 1.8) * 0.015; }
      if (waterRippleMesh.material.opacity > 0) { waterRippleMesh.scale.addScalar(dt * 3.2); waterRippleMesh.material.opacity = Math.max(0, waterRippleMesh.material.opacity - dt * 0.7); }
      if (state.lanternPulse > 0) {
        state.lanternPulse = Math.max(0, state.lanternPulse - dt * 0.7);
        lanternCoreMat.emissiveIntensity = 1.4 + state.lanternPulse * 3.0; lanternPointLight.intensity = 1.65 + state.lanternPulse * 2.5;
      }
      if (moteMat.opacity > 0) {
        var mp = moteGeo.attributes.position;
        for (var m = 0; m < moteCount; m++) { var ny = mp.getY(m) + dt * 0.44; if (ny > 3.4) ny = 0.28; mp.setY(m, ny); }
        mp.needsUpdate = true;
      }
      if (rippleRing.material.opacity > 0) { rippleRing.scale.addScalar(dt * 2.8); rippleRing.material.opacity = Math.max(0, rippleRing.material.opacity - dt * 0.75); }

      var rig = state.gender === 'female' ? femaleRig : maleRig;
      if (!glbLoaded) {
        if (state.posture === 'sleeping') {
          heroRoot.position.x += (0 - heroRoot.position.x) * dt * 2.5;
          heroRoot.position.z += (0 - heroRoot.position.z) * dt * 2.5;
          heroRoot.rotation.y = 0;
          rig.pivot.rotation.set(0, 0, -Math.PI / 2); rig.pivot.position.set(-0.78, 0.36, 0);
          matMesh.visible = true;
        } else if (state.actionType === 'Jump') {
          state.actionTimer += dt; var pJ = Math.min(1, state.actionTimer / state.actionDuration); var arc = Math.sin(pJ * Math.PI);
          rig.pivot.rotation.set(0, 0, 0); rig.pivot.position.set(0, 0, 0);
          heroRoot.position.y = 0.12 + arc * 0.9; rig.leftArm.rotation.z = -arc * 1.1; rig.rightArm.rotation.z = arc * 1.1;
          if (pJ >= 1) { state.actionType = 'Idle'; heroRoot.position.y = 0.12; }
        } else if (state.actionType === 'Tasbeeh') {
          state.actionTimer += dt; var pT = Math.min(1, state.actionTimer / state.actionDuration); var wave = Math.sin(pT * Math.PI);
          heroRoot.rotation.y += (0 - heroRoot.rotation.y) * dt * 4.0;
          rig.rightArm.rotation.x = -wave * 0.85; rig.head.rotation.x = wave * 0.18;
          if (pT >= 1) { state.actionType = 'Idle'; rig.rightArm.rotation.x = 0; rig.head.rotation.x = 0; }
        } else {
          // التجول التلقائي الهادئ في الواحة
          ai.timer -= dt;
          if (ai.phase === 'walk') {
            var dx = ai.targetX - heroRoot.position.x;
            var dz = ai.targetZ - heroRoot.position.z;
            var dist = Math.sqrt(dx * dx + dz * dz);
            if (dist < 0.08) {
              var wp = roamWaypoints[ai.wpIndex];
              ai.phase = wp.mode === 'sit' ? 'sit' : 'pause';
              ai.timer = wp.duration;
              matMesh.visible = ai.phase === 'sit';
            } else {
              var speed = 0.55;
              heroRoot.position.x = Math.max(-0.62, Math.min(0.62, heroRoot.position.x + (dx / dist) * speed * dt));
              heroRoot.position.z += (dz / dist) * speed * dt;
              var desiredYaw = Math.atan2(dx, dz);
              var diff = Math.atan2(Math.sin(desiredYaw - heroRoot.rotation.y), Math.cos(desiredYaw - heroRoot.rotation.y));
              heroRoot.rotation.y += diff * dt * 4.5;
              rig.pivot.rotation.set(0, 0, 0);
              rig.pivot.position.y = Math.abs(Math.sin(elapsed * 4.2)) * 0.045;
              rig.leftArm.rotation.x = Math.sin(elapsed * 4.2) * 0.24;
              rig.rightArm.rotation.x = -Math.sin(elapsed * 4.2) * 0.24;
            }
          } else {
            rig.leftArm.rotation.x *= 0.9; rig.rightArm.rotation.x *= 0.9;
            if (ai.phase === 'sit') {
              heroRoot.rotation.y += (0 - heroRoot.rotation.y) * dt * 3.0;
              rig.pivot.position.y += (-0.36 - rig.pivot.position.y) * dt * 4.0;
              rig.robe.scale.set(1.16, 0.68, 1.16);
              matMesh.visible = true;
            } else {
              rig.pivot.position.y += (0 - rig.pivot.position.y) * dt * 4.0;
              rig.robe.scale.set(1, 1, 1);
              rig.head.rotation.y = Math.sin(elapsed * 0.8) * 0.16;
              matMesh.visible = false;
            }
            if (ai.timer <= 0) {
              ai.wpIndex = (ai.wpIndex + 1) % roamWaypoints.length;
              var nextWp = roamWaypoints[ai.wpIndex];
              ai.targetX = nextWp.x; ai.targetZ = nextWp.z;
              ai.phase = 'walk';
              rig.robe.scale.set(1, 1, 1);
              rig.head.rotation.y = 0;
              matMesh.visible = false;
            }
          }
        }
      } else if (state.actionType !== 'Idle') {
        state.actionTimer += dt;
        if (state.actionTimer >= state.actionDuration) { state.actionType = 'Idle'; playGlbClip('idle'); }
      }
      renderer.render(scene, camera);
    }
    animate();
`;
