# الخارطة الكاملة وجرد مشروع «أفق التزكية» (2026-12-12T05:55:16.072Z)

## 1. ملخص الحزمة والبيئة الفعلية
- **الاسم:** أفق التزكية | **المعرف:** app.nafsi.serenity | **SDK:** ~58.1.2
- **الأذونات (Android):** ["POST_NOTIFICATIONS","WAKE_LOCK","SCHEDULE_EXACT_ALARM","VIBRATE","INTERNET","ACCESS_NETWORK_STATE","android.permission.MODIFY_AUDIO_SETTINGS","ACCESS_COARSE_LOCATION","USE_BIOMETRIC","USE_FINGERPRINT"]
- **الـ Plugins:** ["expo-router","expo-status-bar","expo-audio","expo-notifications","expo-web-browser","expo-sqlite","expo-secure-store","expo-sharing","./plugins/withNafsiAdhanSounds.js","./plugins/withNafsi16KbAndRelease.js","expo-location","expo-local-authentication","expo-apple-authentication","expo-asset","expo-splash-screen"]
- **تجاهل Git لـ Kotlin:** .gitignore:5:android/	modules/nafsi-adhan-alarm/android/src/main/java/app/nafsi/adhan/NafsiAdhanAlarmModule.kt

## 2. الاعتماديات (package.json)
- `@react-native-async-storage/async-storage`: `2.2.0`
- `@react-three/drei`: `^10.7.9`
- `@react-three/fiber`: `^9.8.2`
- `@shopify/flash-list`: `~2.3.2`
- `@shopify/react-native-skia`: `2.14.0`
- `@supabase/supabase-js`: `^2.120.0`
- `@tanstack/react-query`: `^5.108.6`
- `@types/three`: `^0.187.0`
- `adhan`: `^4.4.6`
- `expo`: `~58.1.2`
- `expo-apple-authentication`: `~58.0.3`
- `expo-asset`: `~58.0.21`
- `expo-audio`: `~58.0.12`
- `expo-constants`: `~58.0.16`
- `expo-crypto`: `~58.0.9`
- `expo-document-picker`: `~58.0.5`
- `expo-file-system`: `~58.0.17`
- `expo-haptics`: `~58.0.8`
- `expo-intent-launcher`: `~58.0.3`
- `expo-keep-awake`: `~58.0.4`
- `expo-linking`: `~58.0.17`
- `expo-local-authentication`: `~58.0.3`
- `expo-location`: `~58.0.24`
- `expo-navigation-bar`: `~58.0.4`
- `expo-notifications`: `~58.1.11`
- `expo-router`: `~58.0.35`
- `expo-secure-store`: `~58.0.4`
- `expo-sharing`: `~58.0.24`
- `expo-speech`: `~58.0.4`
- `expo-splash-screen`: `~58.0.15`
- `expo-sqlite`: `~58.0.18`
- `expo-status-bar`: `~58.0.6`
- `expo-updates`: `~58.0.23`
- `expo-web-browser`: `~58.1.0`
- `lottie-react-native`: `~7.5.0`
- `lucide-react-native`: `^1.88.0`
- `moment`: `^2.31.0`
- `moment-hijri`: `^3.0.0`
- `nativewind`: `^4.2.7`
- `react`: `19.3.0`
- `react-dom`: `19.3.0`
- `react-native`: `0.88.2`
- `react-native-gesture-handler`: `~3.3.0`
- `react-native-nitro-google-signin`: `^2.3.1`
- `react-native-nitro-modules`: `^0.37.2`
- `react-native-reanimated`: `4.7.1`
- `react-native-safe-area-context`: `~5.11.1`
- `react-native-screens`: `~4.31.0`
- `react-native-svg`: `15.16.0`
- `react-native-url-polyfill`: `^4.0.0`
- `react-native-webview`: `14.0.1`
- `react-native-worklets`: `0.13.0`
- `three`: `^0.187.0`
- `zustand`: `^5.1.0`
- `@babel/core`: `^7.24.0`
- `@types/moment-hijri`: `^2.1.4`
- `@types/react`: `~19.3.0`
- `babel-preset-expo`: `^58.0.28`
- `tailwindcss`: `^3.4.19`
- `typescript`: `~6.0.3`

## 3. الجرد التفصيلي لجميع الملفات والدوال المصدّرة

### مجلد `app/` (25 ملف)
- **`app/(tabs)/_layout.tsx`** (115 سطر | 3.3 KB) — المصدّرات: `TabsLayout`
- **`app/(tabs)/explore.tsx`** (343 سطر | 18.8 KB) — المصدّرات: `ExploreTab`
- **`app/(tabs)/index.tsx`** (197 سطر | 15.7 KB) — المصدّرات: `NafsiHomeTab`
- **`app/(tabs)/majalis.tsx`** (118 سطر | 6.9 KB) — المصدّرات: `MajalisTabScreen`
- **`app/(tabs)/profile.tsx`** (92 سطر | 7.6 KB) — المصدّرات: `ProfileTab`
- **`app/(tabs)/quran-tab.tsx`** (30 سطر | 0.9 KB) — المصدّرات: `QuranTabBridgeScreen`
- **`app/_layout.tsx`** (239 سطر | 8.5 KB) — المصدّرات: `RootLayout`
- **`app/auth-callback.tsx`** (103 سطر | 6.7 KB) — المصدّرات: `AuthCallbackScreen`
- **`app/auth.tsx`** (474 سطر | 16.4 KB) — المصدّرات: `AuthScreen`
- **`app/dreams.tsx`** (107 سطر | 5.0 KB) — المصدّرات: `DreamsAndNightmaresScreen`
- **`app/duas.tsx`** (379 سطر | 14.7 KB) — المصدّرات: `DuasEncyclopediaPortalScreen`
- **`app/fasting.tsx`** (106 سطر | 8.5 KB) — المصدّرات: `FastingPlannerScreen`
- **`app/gaze.tsx`** (317 سطر | 11.6 KB) — المصدّرات: `GazeProtectionScreen`
- **`app/licenses.tsx`** (99 سطر | 9.2 KB) — المصدّرات: `LicensesScreen`
- **`app/modesty.tsx`** (127 سطر | 4.7 KB) — المصدّرات: `HijabModestyScreen`
- **`app/privacy.tsx`** (70 سطر | 6.4 KB) — المصدّرات: `PrivacyPolicyScreen`
- **`app/prophets.tsx`** (210 سطر | 11.9 KB) — المصدّرات: `ProphetsAndHadithScreen`
- **`app/quran.tsx`** (1108 سطر | 56.6 KB) — المصدّرات: `QuranMushafScreen`
- **`app/ruqyah.tsx`** (100 سطر | 4.8 KB) — المصدّرات: `RuqyahAndSihrScreen`
- **`app/sadaqah.tsx`** (131 سطر | 8.9 KB) — المصدّرات: `SadaqahGuideScreen`
- **`app/support.tsx`** (141 سطر | 12.0 KB) — المصدّرات: `SupportTab`
- **`app/tajweed.tsx`** (176 سطر | 13.3 KB) — المصدّرات: `TajweedJourneyScreen`
- **`app/tasbih.tsx`** (293 سطر | 17.2 KB) — المصدّرات: `FingerTasbihScreen`
- **`app/verify.tsx`** (106 سطر | 8.7 KB) — المصدّرات: `VerifyScreen`
- **`app/welcome.tsx`** (118 سطر | 12.5 KB) — المصدّرات: `WelcomeScreen`

### مجلد `components/` (92 ملف)
- **`components/BannedGate.tsx`** (90 سطر | 3.1 KB) — المصدّرات: `BannedGate`
- **`components/ErrorBoundary.tsx`** (83 سطر | 2.9 KB) — المصدّرات: `ErrorBoundary`
- **`components/SectionLinksStrip.tsx`** (53 سطر | 2.3 KB) — المصدّرات: `SectionCrossLink`, `SectionLinksStrip`
- **`components/auth/AuthRecoveryOtpPanel.tsx`** (111 سطر | 7.0 KB) — المصدّرات: `AuthRecoveryOtpPanel`
- **`components/discovery/ChastityFocusShieldCard.tsx`** (85 سطر | 5.0 KB) — المصدّرات: `ChastityFocusShieldCard`
- **`components/discovery/DreamProtocolSection.tsx`** (198 سطر | 10.3 KB) — المصدّرات: `DreamSectionFilter`, `DreamProtocolSection`
- **`components/discovery/ExploreEssentialCards.tsx`** (52 سطر | 3.0 KB) — المصدّرات: `ExploreEssentialCards`
- **`components/discovery/ExploreSearchResultsList.tsx`** (158 سطر | 5.6 KB) — المصدّرات: `ExploreSearchResultsList`
- **`components/discovery/ExploreShieldCards.tsx`** (196 سطر | 13.7 KB) — المصدّرات: `ExploreShieldCards`
- **`components/discovery/GazeShieldSection.tsx`** (189 سطر | 6.2 KB) — المصدّرات: `GazeShieldSection`
- **`components/discovery/HeartShieldVisual.tsx`** (45 سطر | 2.5 KB) — المصدّرات: `HeartShieldVisual`
- **`components/discovery/HijabSimulationCard.tsx`** (88 سطر | 6.3 KB) — المصدّرات: `HijabSimulationCard`
- **`components/discovery/ModestyShieldSections.tsx`** (449 سطر | 16.8 KB) — المصدّرات: `ShieldAxisSection`, `GentleDialogueSection`, `SihrFoundationsAndBidahSection`
- **`components/discovery/RuqyahModeSwitchCard.tsx`** (107 سطر | 5.8 KB) — المصدّرات: `RuqyahModeSwitchCard`
- **`components/discovery/RuqyahTrackerCard.tsx`** (297 سطر | 10.6 KB) — المصدّرات: `RuqyahTrackerCard`
- **`components/discovery/ShieldQuranCard.tsx`** (216 سطر | 6.6 KB) — المصدّرات: `ShieldQuranCard`
- **`components/duas/AdhkarCategoryGrid.tsx`** (67 سطر | 5.4 KB) — المصدّرات: `AdhkarGroupDef`, `ADHKAR_GROUPS`, `AdhkarCategoryGrid`
- **`components/duas/AdhkarSceneModal.tsx`** (83 سطر | 4.4 KB) — المصدّرات: `AdhkarSceneModal`
- **`components/duas/AsmaSectionView.tsx`** (235 سطر | 8.8 KB) — المصدّرات: `AsmaSectionView`
- **`components/duas/DuasAndAdhkarSections.tsx`** (441 سطر | 20.1 KB) — المصدّرات: `DuasEncyclopediaSection`, `partitionCompletedAdhkar`, `AdhkarDailySection`, `WarningRadarSection`
- **`components/duas/GradeAndQuranFooter.tsx`** (132 سطر | 4.6 KB) — المصدّرات: `GradeAndQuranFooter`
- **`components/duas/PropheticDuaBuilder.tsx`** (540 سطر | 24.8 KB) — المصدّرات: `PropheticDuaBuilder`
- **`components/fasting/ExcuseAndFiqhCard.tsx`** (101 سطر | 6.1 KB) — المصدّرات: `ExcuseAndFiqhCard`
- **`components/majalis/MajalisArenaView.tsx`** (181 سطر | 9.6 KB) — المصدّرات: `MajalisArenaView`
- **`components/majalis/MajalisLobbyView.tsx`** (129 سطر | 8.5 KB) — المصدّرات: `MajalisLobbyView`
- **`components/majalis/MajalisRadarView.tsx`** (106 سطر | 5.4 KB) — المصدّرات: `MajalisRadarView`
- **`components/majalis/SilentWirdRoomCard.tsx`** (100 سطر | 5.4 KB) — المصدّرات: `SilentWirdRoomCard`
- **`components/nafsi/CitySelectorModal.tsx`** (129 سطر | 4.5 KB) — المصدّرات: `CitySelectorModal`
- **`components/nafsi/EvidenceModal.tsx`** (89 سطر | 5.9 KB) — المصدّرات: `EvidencePayload`, `getGradeBadgeStyle`, `EvidenceModal`
- **`components/nafsi/NafsiBottomDock.tsx`** (129 سطر | 13.0 KB) — المصدّرات: `NafsiBottomDock`
- **`components/nafsi/NafsiWirdCard.tsx`** (66 سطر | 4.8 KB) — المصدّرات: `NafsiWirdCard`
- **`components/nafsi/PrayerStreakBadge.tsx`** (126 سطر | 5.3 KB) — المصدّرات: `PrayerStreakBadge`
- **`components/nafsi/PrayerStripCard.tsx`** (86 سطر | 2.6 KB) — المصدّرات: `PrayerStripCard`
- **`components/nafsi/QuickWirdPickerModal.tsx`** (45 سطر | 3.3 KB) — المصدّرات: `QuickWirdPickerModal`
- **`components/nafsi/TravelStatusBanner.tsx`** (50 سطر | 2.3 KB) — المصدّرات: `TravelStatusBanner`
- **`components/quran/FloatingQuranMiniPlayer.tsx`** (127 سطر | 4.2 KB) — المصدّرات: `FloatingQuranMiniPlayer`
- **`components/quran/GlobalQuranAudioHost.tsx`** (7 سطر | 0.2 KB) — المصدّرات: `GlobalQuranAudioHost`
- **`components/quran/QuranAyahMasteryBox.tsx`** (76 سطر | 3.5 KB) — المصدّرات: `QuranAyahMasteryBox`
- **`components/quran/QuranEncyclopediaLinkCard.tsx`** (126 سطر | 6.0 KB) — المصدّرات: `QuranEncyclopediaLinkCard`
- **`components/quran/QuranEntranceVeil.tsx`** (119 سطر | 3.1 KB) — المصدّرات: `QuranEntranceVeil`
- **`components/quran/QuranHifzQuizCard.tsx`** (95 سطر | 5.5 KB) — المصدّرات: `QuranHifzQuizCard`
- **`components/quran/QuranMushafCards.tsx`** (408 سطر | 13.3 KB) — المصدّرات: `PageSurahSection`, `SurahPageGroup`, `formatMadinahAyahEnd`, `VIEW_MODE_CYCLE`, `VIEW_MODE_LABELS`, `HIFZ_MASK_CYCLE`, `AyahCardItem`, `SurahMushafPageCard`
- **`components/quran/QuranMushafThemes.tsx`** (261 سطر | 7.8 KB) — المصدّرات: `MushafThemePreset`, `MUSHAF_THEMES_LIST`, `getMushafThemePreset`, `QuranThemePickerModal`
- **`components/quran/QuranNavigatorModal.tsx`** (526 سطر | 20.0 KB) — المصدّرات: `QuranNavigationTarget`, `QuranNavigatorModal`
- **`components/quran/QuranOptionsModal.tsx`** (82 سطر | 6.8 KB) — المصدّرات: `QuranOptionsModal`
- **`components/quran/QuranPagePlayerBar.tsx`** (451 سطر | 15.7 KB) — المصدّرات: `QuranPagePlayerBar`, `QURAN_RECITERS`
- **`components/quran/QuranSrsOfflineTab.tsx`** (134 سطر | 7.2 KB) — المصدّرات: `QuranSrsOfflineTab`
- **`components/quran/QuranWaqfTabContent.tsx`** (242 سطر | 7.6 KB) — المصدّرات: `QuranWaqfTabContent`
- **`components/quran/QuranWirdSrsModal.tsx`** (134 سطر | 10.7 KB) — المصدّرات: `QuranWirdSrsModal`
- **`components/quran/TafsirBottomSheet.tsx`** (399 سطر | 18.4 KB) — المصدّرات: `TafsirBottomSheet`
- **`components/quran/TajweedGuideModal.tsx`** (200 سطر | 11.5 KB) — المصدّرات: `TajweedGuideModal`
- **`components/quran/TajweedMakharijDiagram.tsx`** (108 سطر | 4.9 KB) — المصدّرات: `TajweedMakharijDiagram`
- **`components/quran/TajweedSkiaText.tsx`** (363 سطر | 12.3 KB) — المصدّرات: `SkiaAyahSegment`, `TajweedTapHit`, `useQuranSkiaFont`, `computeAutoFitMushafFontSize`, `TajweedSkiaText`
- **`components/settings/BackupAccountSheet.tsx`** (122 سطر | 8.5 KB) — المصدّرات: `BackupAccountSheet`
- **`components/settings/BiometricLockGate.tsx`** (45 سطر | 3.0 KB) — المصدّرات: `BiometricLockGate`
- **`components/settings/OemAdhanGuideModal.tsx`** (89 سطر | 7.7 KB) — المصدّرات: `OemAdhanGuideModal`
- **`components/settings/PrayerOffsetsSection.tsx`** (36 سطر | 2.3 KB) — المصدّرات: `PrayerOffsetsSection`
- **`components/settings/PrayerSettingsSheet.tsx`** (157 سطر | 12.8 KB) — المصدّرات: `PrayerSettingsSheet`
- **`components/settings/ProfileAdhanCard.tsx`** (181 سطر | 12.1 KB) — المصدّرات: `ProfileAdhanCard`
- **`components/settings/ProfileIdentityCard.tsx`** (84 سطر | 5.8 KB) — المصدّرات: `ProfileIdentityCard`
- **`components/settings/QuranSettingsSheet.tsx`** (113 سطر | 9.2 KB) — المصدّرات: `QuranSettingsSheet`
- **`components/settings/SettingsPrimitives.tsx`** (81 سطر | 4.6 KB) — المصدّرات: `SettingsHeader`, `SettingToggleRow`, `LtrTechBadge`, `SettingsGatewayCard`, `SettingsBottomSheet`
- **`components/settings/StartupPermissionsModal.tsx`** (78 سطر | 7.5 KB) — المصدّرات: `StartupPermissionsModal`
- **`components/settings/TazkiyahPrivacySheet.tsx`** (60 سطر | 4.0 KB) — المصدّرات: `TazkiyahPrivacySheet`
- **`components/settings/ThemeAppearanceSheet.tsx`** (96 سطر | 6.3 KB) — المصدّرات: `ThemeAppearanceSheet`
- **`components/stage/Hero3DBackdrop.native.tsx`** (111 سطر | 3.8 KB) — المصدّرات: `Hero3DBackdrop`
- **`components/stage/LottieSerenityScene.tsx`** (69 سطر | 2.6 KB) — المصدّرات: `LottieSerenityScene`
- **`components/stage/Nafsi3DStage.native.tsx`** (249 سطر | 7.7 KB) — المصدّرات: `Nafsi3DStage`
- **`components/stage/Nafsi3DStage.tsx`** (150 سطر | 3.9 KB) — المصدّرات: `Nafsi3DStage`
- **`components/stage/NafsiEnvironmentScene.tsx`** (820 سطر | 30.0 KB) — المصدّرات: `NafsiEnvironmentScene`
- **`components/stage/SkiaAtmosphere.native.tsx`** (28 سطر | 1.7 KB) — المصدّرات: `SkiaAtmosphere`
- **`components/stage/SkiaAtmosphere.tsx`** (80 سطر | 2.1 KB) — المصدّرات: `SkiaAtmosphere`
- **`components/stage/SkiaHeroStage.native.tsx`** (148 سطر | 12.8 KB) — المصدّرات: `SkiaHeroStageProps`, `SkiaHeroStage`
- **`components/stage/SkiaOasisDecor.native.tsx`** (52 سطر | 4.9 KB) — المصدّرات: `SkiaOasisDecor`
- **`components/stage/SkiaSafeBox.tsx`** (70 سطر | 1.7 KB) — المصدّرات: `SkiaSafeBox`
- **`components/stage/WelcomeEmblem.native.tsx`** (21 سطر | 1.1 KB) — المصدّرات: `WelcomeEmblem`
- **`components/stage/WelcomeEmblem.tsx`** (15 سطر | 0.6 KB) — المصدّرات: `WelcomeEmblem`
- **`components/stage/skiaIslamicGeometry.ts`** (39 سطر | 3.3 KB) — المصدّرات: `WELCOME_CREST_SVG`, `buildMashrabiyaLattice`, `buildArchAndLandscape`
- **`components/stage/skiaShaders.ts`** (86 سطر | 3.5 KB) — المصدّرات: `hexToRgba`, `SKY_ATMOSPHERE_EFFECT`, `GOD_RAYS_EFFECT`
- **`components/stage/skyPalette.ts`** (38 سطر | 1.2 KB) — المصدّرات: `SkiaAtmosphereProps`, `getSkyPalette`
- **`components/stage/threeEnvChunk.ts`** (370 سطر | 17.6 KB) — المصدّرات: `THREE_ENV_CHUNK_JS`
- **`components/stage/threeHeroChunk.ts`** (434 سطر | 24.4 KB) — المصدّرات: `THREE_HERO_CHUNK_JS`
- **`components/stage/threeSceneHtml.ts`** (139 سطر | 4.6 KB) — المصدّرات: `SceneInteractionTarget`, `CameraPresetMode`, `StageActionType`, `ThreeScenePropsPayload`, `Nafsi3DStageHandle`, `Nafsi3DStageProps`, `buildNafsiThreeHtml`
- **`components/support/StaffSupportPanel.tsx`** (91 سطر | 5.3 KB) — المصدّرات: `StaffTicketView`, `BannedDeviceView`, `StaffSupportPanel`
- **`components/support/SupportAndPrivacyCard.tsx`** (75 سطر | 4.7 KB) — المصدّرات: `SupportAndPrivacyCard`
- **`components/tasbih/CosmicDhikrExtraNative.tsx`** (102 سطر | 6.3 KB) — المصدّرات: `CosmicDhikrExtraNative`
- **`components/tasbih/CosmicDhikrExtraSvg.tsx`** (105 سطر | 6.3 KB) — المصدّرات: `CosmicDhikrExtraSvg`
- **`components/tasbih/CosmicDhikrScene.native.tsx`** (491 سطر | 15.6 KB) — المصدّرات: `CosmicDhikrScene`
- **`components/tasbih/CosmicDhikrScene.tsx`** (2 سطر | 0.1 KB) — المصدّرات: `CosmicDhikrScene`
- **`components/tasbih/CosmicDhikrSceneSvg.tsx`** (295 سطر | 13.0 KB) — المصدّرات: `CosmicDhikrSceneSvg`
- **`components/tasbih/FingerTasbihHand.tsx`** (61 سطر | 3.4 KB) — المصدّرات: `FingerTasbihHand`
- **`components/verify/SaudiVerifyCards.tsx`** (86 سطر | 6.1 KB) — المصدّرات: `DorarResultCard`, `SaudiKbEntryCard`, `DirectLibrarySearchList`

### مجلد `lib/` (38 ملف)
- **`lib/adhanChannelMeta.ts`** (47 سطر | 4.8 KB) — المصدّرات: `CHANNEL_GENERATION`, `PRE_REMINDER_CHANNEL_ID`, `IQAMAH_CHANNEL_ID`, `NAFILAH_CHANNEL_ID`, `MUEZZIN_CHANNEL_MAP`, `ensureAdhanPermissionsAndChannel`
- **`lib/adhanNotifications.ts`** (171 سطر | 10.2 KB) — المصدّرات: `rescheduleAdhanNotifications`, `rescheduleIfPermittedSilentAsync`, `triggerTestAdhanNotification`, `TASK_ACTION_CATEGORY_ID`, `registerTaskInteractiveCategoriesAsync`, `scheduleTaskCountdownBannerAsync`, `MUEZZIN_CHANNEL_MAP`, `ensureAdhanPermissionsAndChannel`
- **`lib/arabicNormalize.ts`** (78 سطر | 2.1 KB) — المصدّرات: `normalizeArabicForSearch`, `buildFtsPrefixQuery`, `toLegacyHadithGrade`, `getEncyclopediaGradeMeta`, `buildQuranJumpParams`
- **`lib/auth.ts`** (256 سطر | 9.4 KB) — المصدّرات: `AuthCallbackResult`, `getOAuthRedirectUri`, `completeOAuthCallbackUrl`, `startGoogleOAuthFlow`, `getRoleLabelAr`, `getExclusiveStaffMatch`, `resolveUserSecurityProfile`, `checkDeviceBanStatus`, `requestOwnAccountDeletion`, `isGoogleAuthAvailableOnDevice`, `signInWithAppleNative`, `signOutNativeProviders`
- **`lib/authHelpers.ts`** (121 سطر | 6.6 KB) — المصدّرات: `DEFAULT_BAN_INFO`, `withAuthTimeout`, `translateAuthErrorAr`, `fetchAuthSecurityBundle`, `requestPasswordResetHelper`, `updatePasswordHelper`, `resendConfirmationHelper`, `verifyEmailOtpHelper`
- **`lib/autoLocation.ts`** (99 سطر | 4.5 KB) — المصدّرات: `findNearestOfflineCity`, `detectAndApplyAutoLocationAsync`, `syncAutoLocationIfPermittedAsync`
- **`lib/cloudSync.ts`** (127 سطر | 6.5 KB) — المصدّرات: `CloudSyncResult`, `syncUserProgressWithCloudAsync`, `scheduleCloudSyncDebounced`, `flushCloudSyncIfNeededAsync`, `startCloudSyncWatchers`
- **`lib/cloudSyncMerge.ts`** (102 سطر | 10.8 KB) — المصدّرات: `CloudSyncSnapshot`, `captureLocalSyncSnapshot`, `isFreshDefaultLocal`, `mergeCloudSnapshots`, `applySnapshotToLocalStores`
- **`lib/device.ts`** (57 سطر | 1.8 KB) — المصدّرات: `getOrCreateDeviceId`
- **`lib/deviceCapability.ts`** (35 سطر | 1.4 KB) — المصدّرات: `MAX_ARABIC_FONT_SCALE`, `getDeviceManufacturerRaw`, `isBudgetOrLegacyAndroidDevice`, `shouldPreferLightSkia`, `getRecommendedDefaultGraphicsQuality`
- **`lib/discoveryQuranBridge.ts`** (154 سطر | 5.3 KB) — المصدّرات: `SalafiTafsirMeta`, `SALAFI_FIVE_TAFSIRS`, `LocalQuranPassage`, `toArabicAyahDigits`, `getLocalQuranPassage`, `fetchSalafiTafsirPassage`
- **`lib/encyclopediaDb.ts`** (648 سطر | 19.8 KB) — المصدّرات: `EncyclopediaSeedBundle`, `ensureEncyclopediaDbReady`, `seedEncyclopediaIfNeeded`, `getAllAsmaFromDb`, `getDuasFromDb`, `getAdhkarFromDb`, `getWarningsFromDb`, `getVisualScenesFromDb`, `searchEncyclopediaOffline`
- **`lib/exploreUniversalSearch.ts`** (357 سطر | 17.0 KB) — المصدّرات: `ExploreScope`, `GazeTargetTab`, `ModestyTargetTab`, `RuqyahTargetTab`, `DreamsTargetTab`, `ProphetsTargetTab`, `ExploreResultTarget`, `ExploreSearchResult`, `searchAllExploreSections`
- **`lib/externalShare.ts`** (92 سطر | 3.3 KB) — المصدّرات: `getStoreShareUrl`, `ExternalShareResult`, `shareAppReferralAsync`, `shareWirdOrStreakAsync`, `shareMajlisInviteAsync`
- **`lib/largeSecureStore.ts`** (96 سطر | 3.4 KB) — المصدّرات: `LargeSecureStore`
- **`lib/localBackup.ts`** (138 سطر | 6.0 KB) — المصدّرات: `exportEncryptedBackupAsync`, `exportLocalBackupAsync`, `importLocalBackupAsync`
- **`lib/localBackupTypes.ts`** (14 سطر | 1.0 KB) — المصدّرات: `NafsiBackupPayload`
- **`lib/majalisEngine.ts`** (115 سطر | 4.4 KB) — المصدّرات: `MajalisMemberState`, `MajalisBroadcastEvent`, `connectMajalisChannel`, `sendMajalisEvent`, `updateMajalisPresenceMember`, `disconnectMajalisChannel`, `autoStartWhenTeamReady`, `scheduleNextQuestionTick`, `computeMatchProgressBar`
- **`lib/nativeAuthProviders.ts`** (123 سطر | 4.9 KB) — المصدّرات: `NativeGoogleResult`, `tryNativeGoogleSignIn`, `signInWithAppleNative`, `signOutNativeProviders`, `isGoogleAuthAvailableOnDevice`
- **`lib/oemBatteryGuide.ts`** (104 سطر | 5.5 KB) — المصدّرات: `OemBrandFamily`, `OemBatteryGuideInfo`, `detectOemBatteryGuide`
- **`lib/propheticTimeEngine.ts`** (496 سطر | 28.0 KB) — المصدّرات: `formatTimeAr`, `formatGregorianDateKey`, `PropheticTimeOverrides`, `computePropheticDaySnapshot`
- **`lib/quranAudioCache.ts`** (119 سطر | 4.8 KB) — المصدّرات: `DAILY_OFFLINE_SURAHS`, `getCachedAyahAudioUriAsync`, `downloadSurahForOfflineAsync`, `getAudioCacheStatsAsync`, `clearOfflineAudioCacheAsync`, `prefetchAyahAudioAsync`
- **`lib/quranAudioCompletion.ts`** (130 سطر | 6.7 KB) — المصدّرات: `processAyahCompletion`
- **`lib/quranAudioDualQueue.ts`** (105 سطر | 3.6 KB) — المصدّرات: `IS_EXPO_GO`, `PreloadedAyahSlot`, `EngineRuntime`, `updateAudioLockScreen`, `clearAudioLockScreen`, `prepareStandbyAyah`
- **`lib/quranAudioTimings.ts`** (246 سطر | 7.8 KB) — المصدّرات: `AyahTimingPoint`, `SurahAudioBundle`, `ReciterCatalogItem`, `QURAN_RECITERS`, `getReciterMeta`, `getEveryAyahUrl`, `getSurahAudioBundle`
- **`lib/quranDb.ts`** (708 سطر | 24.6 KB) — المصدّرات: `QuranIntegrityReport`, `normalizeArabicSearchQuery`, `ensureQuranDatabaseReady`, `getAllSurahsMeta`, `getSurahMeta`, `getPageAyahs`, `getAyahNeighbor`, `searchQuranOffline`, `getJuzStartPages`, `getSurahAyahs`, `verifyQuranDatabaseIntegrity`, `getTafsirBySource`, `getSurahPageRange`, `getAyahPageNumber`, `getAyahRangeSync`, `getTafsirCacheStatsAsync`, `clearExtraTafsirCacheAsync`
- **`lib/quranEncyclopediaBridge.ts`** (56 سطر | 1.8 KB) — المصدّرات: `AyahEncyclopediaLinks`, `getEncyclopediaLinksForAyah`, `prepareQuranJumpAndReturn`
- **`lib/quranPlannerDb.ts`** (265 سطر | 14.7 KB) — المصدّرات: `WirdPresetId`, `WirdPlanState`, `HifzSrsCard`, `WIRD_PRESETS`, `getTodayHijriKey`, `ensurePlannerReady`, `getWirdPlanStateAsync`, `saveWirdPlanSelectionAsync`, `checkAndAutoCompleteWirdOnPageAsync`, `unlockTajweedStageAsync`, `addSrsCardAsync`, `getDueAndAllSrsCardsAsync`, `reviewSrsCardAsync`, `WirdDailySummary`, `computeWirdDailySummary`, `getWirdDailySummaryAsync`, `completeTodayWirdManuallyAsync`, `syncDailyWirdTargetPagesAsync`, `changeWirdFromHomeAsync`, `pauseWirdProgressAsync`, `getWirdProgressStatsAsync`
- **`lib/quranSmartSearch.ts`** (407 سطر | 11.5 KB) — المصدّرات: `QuranSearchCorpusItem`, `toWesternDigits`, `normalizeArabicSmart`, `collapseQuranOrthography`, `toPhoneticSkeleton`, `boundedEditDistance`, `buildCorpusItem`, `filterSurahsSmart`, `runSmartQuranSearch`
- **`lib/quranThemesDb.ts`** (138 سطر | 7.0 KB) — المصدّرات: `ThematicSchemeType`, `ThematicSchemeGuideItem`, `THEMATIC_SCHEME_GUIDE`, `QuranThemeRange`, `THEMATIC_PASTEL_SLOTS`, `ensureQuranThemesTableAsync`, `getPageThemesMapAsync`, `findThemeRangeForAyah`
- **`lib/seasonAtmosphere.ts`** (80 سطر | 3.6 KB) — المصدّرات: `NafsiSeason`, `SeasonParticleKind`, `HijriOccasionTheme`, `SeasonAtmosphereInfo`, `getHijriOccasionTheme`, `computeSeasonAtmosphere`
- **`lib/smartFuzzySearch.ts`** (85 سطر | 3.5 KB) — المصدّرات: `expandIslamicSynonyms`, `scoreArabicFuzzyMatch`, `fuzzyMatchArabicQuery`
- **`lib/supabase.ts`** (61 سطر | 2.0 KB) — المصدّرات: `supabase`
- **`lib/tajweedEngine.ts`** (351 سطر | 9.3 KB) — المصدّرات: `analyzeTajweedUthmani`
- **`lib/travelFiqh.ts`** (83 سطر | 3.2 KB) — المصدّرات: `TRAVEL_QASR_THRESHOLD_KM`, `TravelStayIntent`, `TravelEvaluation`, `calcDistanceKm`, `evaluateTravelStatus`
- **`lib/ummahPulse.ts`** (95 سطر | 2.6 KB) — المصدّرات: `UmmahPulseState`, `useUmmahPulse`
- **`lib/verifyHybridEngine.ts`** (258 سطر | 11.1 KB) — المصدّرات: `DorarHadithResult`, `DorarHybridResponse`, `ensureSaudiVerifyReady`, `searchSaudiKbOffline`, `stripHtmlTagsFromDorar`, `classifyDorarRuling`, `verifyHadithWithDorarHybrid`
- **`lib/voiceReminder.ts`** (79 سطر | 2.4 KB) — المصدّرات: `VoiceReminderOptions`, `initArabicTtsVoiceAsync`, `isArabicVoiceReady`, `stopVoiceReminderAsync`, `speakTaskReminderAsync`

### مجلد `store/` (12 ملف)
- **`store/useAppPrefsStore.ts`** (76 سطر | 4.0 KB) — المصدّرات: `useAppPrefsStore`
- **`store/useAuthStore.ts`** (160 سطر | 8.8 KB) — المصدّرات: `useAuthStore`
- **`store/useDhikrStore.ts`** (54 سطر | 1.7 KB) — المصدّرات: `useDhikrStore`
- **`store/useEncyclopediaStore.ts`** (270 سطر | 9.4 KB) — المصدّرات: `DuaBuilderStep`, `DuaBuilderDraft`, `QuranReturnContext`, `EncyclopediaStoreState`, `validateAfterPrayerCounts`, `useEncyclopediaStore`
- **`store/useFastingStore.ts`** (62 سطر | 2.1 KB) — المصدّرات: `useFastingStore`
- **`store/useMajalisStatsStore.ts`** (28 سطر | 0.8 KB) — المصدّرات: `useMajalisStatsStore`
- **`store/useNafsiStore.ts`** (174 سطر | 5.6 KB) — المصدّرات: `useNafsiStore`, `computeEnvironmentEvolution`, `getWindowCompletionCount`
- **`store/usePrayerStreakStore.ts`** (124 سطر | 5.4 KB) — المصدّرات: `DailyPrayerKey`, `FIVE_PRAYER_KEYS`, `PRAYER_LABELS_AR`, `DailyPrayerLogRecord`, `PrayerStreakSummary`, `PrayerStreakState`, `isPrayerDayComplete`, `countCompletedPrayersInDay`, `usePrayerStreakStore`
- **`store/usePresenceStore.ts`** (355 سطر | 9.4 KB) — المصدّرات: `usePresenceStore`
- **`store/useQuranAudioStore.ts`** (243 سطر | 5.8 KB) — المصدّرات: `PlaybackMode`, `GapStyle`, `HifzMaskMode`, `QuranAudioCommand`, `registerExternalAudioStopper`, `stopExternalAudioPreview`, `useQuranAudioStore`
- **`store/useQuranStore.ts`** (121 سطر | 3.2 KB) — المصدّرات: `useQuranStore`
- **`store/useTravelStore.ts`** (44 سطر | 1.6 KB) — المصدّرات: `useTravelStore`

### مجلد `hooks/` (4 ملف)
- **`hooks/useAndroidAlarmReadiness.ts`** (92 سطر | 4.3 KB) — المصدّرات: `useAndroidAlarmReadiness`
- **`hooks/useDualQuranAudioEngine.ts`** (170 سطر | 12.1 KB) — المصدّرات: `useDualQuranAudioEngine`
- **`hooks/useQuranKeepAwake.ts`** (17 سطر | 0.5 KB) — المصدّرات: `useQuranKeepAwake`
- **`hooks/useStopPreviewOnBackground.ts`** (10 سطر | 0.3 KB) — المصدّرات: `useStopPreviewOnBackground`

### مجلد `data/` (20 ملف)
- **`data/adhkarDaily.ts`** (173 سطر | 74.0 KB) — المصدّرات: `ADHKAR_DAILY_ENTRIES`, `ENCYCLOPEDIA_SEED_VERSION`, `buildEncyclopediaSeedBundle`
- **`data/adhkarEvidenceMap.ts`** (118 سطر | 35.2 KB) — المصدّرات: `DhikrEvidenceEntry`, `getDhikrEvidenceMeta`
- **`data/asmaAllah.ts`** (252 سطر | 62.3 KB) — المصدّرات: `TawqifiRuleComparison`, `TAWQIFI_VERIFICATION_RULES`, `ASMA_LIFE_NEED_LABELS`, `ASMA_ALLAH_99`, `getAsmaById`, `getRecommendedAsmaForNeed`
- **`data/cities.ts`** (139 سطر | 3.7 KB) — المصدّرات: `OFFLINE_CITIES`, `getCityPresetById`
- **`data/discoveryShieldData.ts`** (601 سطر | 38.6 KB) — المصدّرات: `DISCOVERY_SOURCE_MATRIX`, `DISCOVERY_MODESTY_QURAN_ANCHORS`, `DISCOVERY_MODESTY_SUNNAH`, `DISCOVERY_MODESTY_FIQH_RULES`, `DISCOVERY_GENTLE_PATHS`, `DISCOVERY_SIHR_FOUNDATIONS`, `DISCOVERY_SIHR_PROTOCOL`, `DISCOVERY_RUQYAH_PRESCRIPTION`, `DISCOVERY_MEDICAL_NOTICE_AR`, `DISCOVERY_BIDAH_WARNINGS`
- **`data/dreamEtiquetteData.ts`** (98 سطر | 6.6 KB) — المصدّرات: `DreamCategoryCard`, `NightmareStepItem`, `DreamModelItem`, `DREAM_THREE_TYPES`, `NIGHTMARE_SIX_STEPS`, `DREAM_SCHOLAR_GUIDANCE`, `DREAM_QURAN_MODELS`
- **`data/duasAndAdhkarData.ts`** (413 سطر | 26.1 KB) — المصدّرات: `DUA_NEED_CATEGORIES`, `PROPHETIC_DUA_OPENING_GUIDE`, `ASMA_AL_HUSNA_GUIDE`, `TWELVE_PROPHETS_DUAS`, `VERIFIED_ADHKAR_AND_COMPANIONS`, `HADITH_WARNING_RADAR`, `MODESTY_LEFT_FOR_ALLAH_BANK`
- **`data/duasEncyclopedia.ts`** (191 سطر | 71.5 KB) — المصدّرات: `PROPHETIC_THANA_FORMULAS`, `SALAWAT_IBRAHIMIYYA`, `QURANIC_DUAS`, `PROPHETS_16_DUAS`, `PROPHETIC_JAWAMI_DUAS`, `SAHABA_DUAS`, `ALL_DUAS_ENCYCLOPEDIA`, `getDuasByAsmaId`, `getDuasForNeedKey`
- **`data/fiqhTravelAndItikaf.ts`** (77 سطر | 6.2 KB) — المصدّرات: `FiqhGuideEntry`, `FIQH_GUIDES_BANK`
- **`data/majalisQuestionBank.ts`** (55 سطر | 11.3 KB) — المصدّرات: `MajalisGameMode`, `MajalisTier`, `VisualRiddlePayload`, `MajalisQuestionItem`, `MAJALIS_SAFE_PHRASES`, `WIRD_NUDGE_PHRASES`, `MAJALIS_QUESTIONS_BANK`
- **`data/propheticSunan.ts`** (167 سطر | 16.3 KB) — المصدّرات: `PROPHETIC_SUNAN_BANK`, `NAFS_THREE_STATES_META`, `getSunnahForToday`
- **`data/prophetsEncyclopediaData.ts`** (178 سطر | 12.7 KB) — المصدّرات: `ProphetTimelineEntry`, `ProphetPurificationEntry`, `HadithBookGuideItem`, `ULUL_AZM_SUMMARY_AR`, `ISRAILIYYAT_THREE_RULES`, `PROPHETS_PURIFICATION_TABLE`, `PROPHETS_QURAN_TIMELINE`, `MUHAMMAD_PROPHETIC_PRIVILEGES`, `DEPICTION_BAN_RULINGS`, `OFFLINE_HADITH_BOOKS_MAP`
- **`data/quranMasteryBank.ts`** (76 سطر | 6.1 KB) — المصدّرات: `GharibWordEntry`, `MutashabihEntry`, `GHARIB_QURAN_BANK`, `MUTASHABIHAT_BANK`, `extractGharibForAyah`, `findMutashabihForAyah`
- **`data/sadaqahData.ts`** (113 سطر | 9.3 KB) — المصدّرات: `SadaqahCategoryId`, `SadaqahCategoryMeta`, `SadaqahEntry`, `SADAQAH_TYPES_BANK`, `SADAQAH_ENTRIES`, `DAILY_NON_FINANCIAL_SADAQAH`, `SADAQAH_JARIYAH_GUIDE`, `getSadaqahByCategory`
- **`data/saudiVerifyKb.ts`** (161 سطر | 16.0 KB) — المصدّرات: `VerifyCategory`, `SaudiOfficialPortal`, `SaudiVerifyEntry`, `SAUDI_OFFICIAL_PORTALS`, `SAUDI_VERIFY_KB_ITEMS`, `SAUDI_VERIFY_KB_VERSION`, `buildLibrarySearchUrl`
- **`data/tajweedGlossary.ts`** (312 سطر | 10.5 KB) — المصدّرات: `TAJWEED_RULES_META`, `TajweedPaletteMeta`, `TAJWEED_PALETTES_INFO`, `getTajweedRuleColor`, `getTajweedRuleMeta`
- **`data/tajweedJourneyData.ts`** (122 سطر | 8.7 KB) — المصدّرات: `MakhrajFocusId`, `TajweedStageExample`, `TajweedStageDef`, `TAJWEED_JOURNEY_STAGES`
- **`data/tasbihScenesData.ts`** (340 سطر | 20.9 KB) — المصدّرات: `AFTER_PRAYER_ROTATION_FORMULAS`, `TASBIH_VISUAL_SCENES`, `ENCYCLOPEDIA_VISUAL_SCENES_12`, `resolveCosmicSceneId`, `getEncyclopediaSceneMeta`
- **`data/waqfGlossary.ts`** (359 سطر | 17.2 KB) — المصدّرات: `WAQF_GLOSSARY`, `SPECIAL_MARKS_GLOSSARY`, `SAKT_POSITIONS_HAFS`, `OPTIONAL_WAQF_TYPES`, `LAA_OMISSION_EXPLANATION`, `detectWaqfMarksInText`, `SIX_THEMATIC_AXES`, `classifyQuranTheme`, `getQuranThemeMeta`
- **`data/warningObserver.ts`** (432 سطر | 35.0 KB) — المصدّرات: `WARNING_OBSERVER_ITEMS`, `DuaEtiquetteBlock`, `DUA_ETIQUETTE_GUIDE`, `ANSWER_TIMES_12`

### مجلد `types/` (8 ملف)
- **`types/adhkar.ts`** (168 سطر | 3.5 KB) — المصدّرات: `HadithGrade`, `LegacyHadithGrade`, `QuranVerseRef`, `DualNamePairing`, `AsmaLifeNeedKey`, `AsmaAllahEntry`, `DuaCategory`, `DuaEntry`, `DhikrPeriod`, `PostPrayerVariant`, `DhikrEntry`, `VisualSceneAnimationMode`, `VisualSceneAsset`, `WarningItem`, `AnswerTimeEntry`, `EncyclopediaSearchHit`
- **`types/discovery.ts`** (102 سطر | 1.9 KB) — المصدّرات: `SalafiTafsirFive`, `DiscoverySourceTier`, `DiscoverySourceMatrixItem`, `DiscoveryQuranAnchor`, `DiscoverySunnahEvidence`, `DiscoveryFiqhRule`, `DiscoveryGentlePath`, `DiscoverySihrFoundation`, `DiscoveryProtocolStep`, `DiscoveryRuqyahItem`, `DiscoveryBidahWarning`
- **`types/expo-types.d.ts`** (2 سطر | 0.0 KB)
- **`types/nafsi.ts`** (98 سطر | 2.9 KB) — المصدّرات: `StaffRole`, `HadithGrade`, `NafsState`, `StaffAccountDefinition`, `BannedDeviceInfo`, `UserSecurityProfile`, `RoomParticipantPresence`, `PresenceConnectionStatus`, `AuthStoreState`, `PresenceStoreState`
- **`types/phase2.ts`** (139 سطر | 4.0 KB) — المصدّرات: `CharacterGender`, `CalculationPresetKey`, `HighLatitudeRulePreset`, `CityPreset`, `DayAtmospherePhase`, `CharacterPosture`, `PropheticWindowId`, `SmartActionWindow`, `ProhibitedPrayerWindowInfo`, `AnswerWindowInfo`, `PropheticSunnahItem`, `PrayerScheduleTimes`, `PropheticDaySnapshot`, `NafsiStoreState`, `NafsStateMeta`
- **`types/phase4.ts`** (111 سطر | 2.7 KB) — المصدّرات: `TasbihVisualSceneId`, `TasbihPhraseStep`, `TasbihScenePreset`, `AfterPrayerFormula`, `DuaNeedCategory`, `AsmaAlHusnaEntry`, `ProphetDuaEntry`, `CompanionOrAdhkarEntry`, `HadithAlertEntry`, `ModestyCovenantEntry`, `DhikrStoreState`
- **`types/quran.ts`** (200 سطر | 4.6 KB) — المصدّرات: `QuranThemeCategory`, `MushafViewMode`, `MushafThemeMode`, `TajweedPaletteId`, `ThematicColorScheme`, `SelectedTafsirSource`, `QuranReciterId`, `TajweedRuleKey`, `TajweedSpan`, `TajweedRuleMeta`, `AyahBookmark`, `QuranSurahMeta`, `QuranAyahRecord`, `WaqfMarkInfo`, `SaktPositionInfo`, `WaqfCategoryInfo`, `QuranSearchHit`, `QuranStoreState`
- **`types/settings.ts`** (40 سطر | 2.7 KB) — المصدّرات: `MuezzinChoice`, `LocationMode`, `AsrJuristicMode`, `GraphicsQuality`, `StartupScreen`, `CardShapePreset`, `PreReminderMinutes`, `IqamahReminderMinutes`, `CustomCoordinates`, `ManualPrayerOffsets`, `NafilahRemindersMap`, `AppPrefsState`

### مجلد `constants/` (5 ملف)
- **`constants/config.ts`** (34 سطر | 1.0 KB) — المصدّرات: `SUPABASE_CONFIG`, `GOOGLE_OAUTH_CONFIG`, `EXCLUSIVE_STAFF_ACCOUNTS`, `PRESENCE_ENGINE_CONFIG`
- **`constants/model3d.ts`** (8 سطر | 0.3 KB) — المصدّرات: `CUSTOM_CHARACTER_GLB_URL`, `GLB_ANIMATION_CLIPS`
- **`constants/sceneAssets.ts`** (33 سطر | 0.6 KB) — المصدّرات: `SceneAssetKey`, `SCENE_ASSETS`
- **`constants/theme.ts`** (30 سطر | 1.4 KB) — المصدّرات: `resolveNafsiPalette`, `useNafsiCardShapeClass`, `useNafsiTheme`, `APP_THEME_LIST`, `NAFSI_AMOLED_GOLD_PALETTE`, `NAFSI_DARK_PALETTE`, `NAFSI_EMERALD_DAY_PALETTE`, `NAFSI_EMERALD_NIGHT_PALETTE`, `NAFSI_LIGHT_PALETTE`, `NAFSI_SKY_SERENE_PALETTE`, `NAFSI_THEME_PRESETS`, `type AppThemeId`, `type AppThemePresetId`, `type NafsiThemePalette`
- **`constants/themePalettes.ts`** (139 سطر | 9.1 KB) — المصدّرات: `AppThemePresetId`, `AppThemeId`, `NafsiThemePalette`, `NAFSI_LIGHT_PALETTE`, `NAFSI_EMERALD_DAY_PALETTE`, `NAFSI_SKY_SERENE_PALETTE`, `NAFSI_DARK_PALETTE`, `NAFSI_EMERALD_NIGHT_PALETTE`, `NAFSI_AMOLED_GOLD_PALETTE`, `NAFSI_HARAM_MARBLE_PALETTE`, `NAFSI_MADINAH_PALMS_PALETTE`, `NAFSI_FAJR_CHARM_PALETTE`, `NAFSI_SAKINAH_NIGHTS_PALETTE`, `NAFSI_THEME_PRESETS`, `APP_THEME_LIST`

### مجلد `modules/` (11 ملف)
- **`modules/nafsi-adhan-alarm/android/build.gradle`** (13 سطر | 0.4 KB)
- **`modules/nafsi-adhan-alarm/android/src/main/AndroidManifest.xml`** (22 سطر | 1.5 KB)
- **`modules/nafsi-adhan-alarm/android/src/main/java/app/nafsi/adhan/NafsiAdhanAlarmModule.kt`** (97 سطر | 5.0 KB)
- **`modules/nafsi-adhan-alarm/android/src/main/java/app/nafsi/adhan/NafsiAdhanAlertActivity.kt`** (50 سطر | 3.0 KB)
- **`modules/nafsi-adhan-alarm/android/src/main/java/app/nafsi/adhan/NafsiAdhanService.kt`** (121 سطر | 6.4 KB)
- **`modules/nafsi-adhan-alarm/android/src/main/java/app/nafsi/adhan/NafsiAlarmReceiver.kt`** (38 سطر | 1.5 KB)
- **`modules/nafsi-adhan-alarm/android/src/main/java/app/nafsi/adhan/NafsiAlarmStore.kt`** (72 سطر | 3.2 KB)
- **`modules/nafsi-adhan-alarm/expo-module.config.json`** (6 سطر | 0.2 KB)
- **`modules/nafsi-adhan-alarm/index.ts`** (84 سطر | 3.7 KB) — المصدّرات: `NativeAdhanAlarmItem`, `NativeAdhanDiagnostics`, `isNativeAdhanModuleAvailable`, `scheduleNativeAdhanAlarmsAsync`, `cancelAllNativeAdhanAlarmsAsync`, `stopActiveNativeAdhanAsync`, `triggerNativeTestAdhanAsync`, `requestNativeAdhanPermissionsAsync`, `openNativeBatterySettingsAsync`, `openNativeFullScreenSettingsAsync`, `getNativeAdhanDiagnosticsAsync`, `showNativeCountdownBannerAsync`
- **`modules/nafsi-adhan-alarm/ios/NafsiAdhanAlarm.podspec`** (15 سطر | 0.4 KB)
- **`modules/nafsi-adhan-alarm/ios/NafsiAdhanAlarmModule.swift`** (98 سطر | 4.7 KB)

### مجلد `plugins/` (2 ملف)
- **`plugins/withNafsi16KbAndRelease.js`** (42 سطر | 2.1 KB)
- **`plugins/withNafsiAdhanSounds.js`** (10 سطر | 1.9 KB)

### مجلد `scripts/` (8 ملف)
- **`scripts/audit-app.mjs`** (49 سطر | 2.1 KB)
- **`scripts/backup-and-check.sh`** (10 سطر | 0.3 KB)
- **`scripts/diagnose-surah2.mjs`** (43 سطر | 1.8 KB)
- **`scripts/fetch_quran_data.mjs`** (179 سطر | 5.6 KB)
- **`scripts/sync-rules.mjs`** (20 سطر | 0.9 KB)
- **`scripts/sync_scene_assets.mjs`** (54 سطر | 1.2 KB) — المصدّرات: `SceneAssetKey`, `SCENE_ASSETS`
- **`scripts/test-reciters.mjs`** (54 سطر | 2.0 KB) — المصدّرات: `QURAN_RECITERS`
- **`scripts/verify-handoff.mjs`** (86 سطر | 3.4 KB)

### مجلد `supabase/` (4 ملف)
- **`supabase/functions/delete-own-account/index.ts`** (45 سطر | 1.8 KB)
- **`supabase/phase1_foundation.sql`** (99 سطر | 3.1 KB)
- **`supabase/phase5_6_community_support.sql`** (83 سطر | 2.3 KB)
- **`supabase/phase7_cloud_sync.sql`** (18 سطر | 0.6 KB)

### مجلد `docs/` (6 ملف)
- **`docs/STORE_LISTING_AR_EN.md`** (33 سطر | 3.8 KB)
- **`docs/UPLOAD_KEYSTORE_PLAN.md`** (31 سطر | 2.5 KB)
- **`docs/web-legal/delete-account.html`** (46 سطر | 3.9 KB)
- **`docs/web-legal/index.html`** (20 سطر | 1.2 KB)
- **`docs/web-legal/privacy.html`** (28 سطر | 3.8 KB)
- **`docs/web-legal/support.html`** (24 سطر | 1.6 KB)

### مجلد `.ai/` (2 ملف)
- **`.ai/decisions.md`** (19 سطر | 4.4 KB)
- **`.ai/state.json`** (90 سطر | 6.6 KB)

## 4. الأصول (`assets/` — 26 ملف)
- `assets/adaptive-icon.png` (121.7 KB)
- `assets/data/quran_bundle.json` (4630.8 KB)
- `assets/favicon.png` (5.1 KB)
- `assets/fonts/UthmanicHafs.ttf` (290.7 KB)
- `assets/icon.png` (138.6 KB)
- `assets/lottie/serenity_halo.json` (2.4 KB)
- `assets/sounds/adhan_alafasy.mp3` (1885.8 KB)
- `assets/sounds/adhan_alafasy_ios.caf` (315.0 KB)
- `assets/sounds/adhan_madinah_fajr.mp3` (548.6 KB)
- `assets/sounds/adhan_madinah_fajr_ios.caf` (315.2 KB)
- `assets/sounds/adhan_madinah_haram.mp3` (464.4 KB)
- `assets/sounds/adhan_madinah_haram_ios.caf` (315.1 KB)
- `assets/sounds/adhan_makkah_fajr.mp3` (439.5 KB)
- `assets/sounds/adhan_makkah_fajr_ios.caf` (315.2 KB)
- `assets/sounds/adhan_makkah_haram.mp3` (3096.7 KB)
- `assets/sounds/adhan_makkah_haram_ios.caf` (314.8 KB)
- `assets/sounds/adhan_mansour_zahrani.mp3` (3279.9 KB)
- `assets/sounds/adhan_mansour_zahrani_ios.caf` (314.8 KB)
- `assets/sounds/adhan_muhammad_marwan.mp3` (3541.2 KB)
- `assets/sounds/adhan_muhammad_marwan_ios.caf` (314.8 KB)
- `assets/sounds/adhan_raad_kurdi.mp3` (3592.2 KB)
- `assets/sounds/adhan_raad_kurdi_ios.caf` (314.8 KB)
- `assets/sounds/adhan_yasser_dosari.mp3` (1428.6 KB)
- `assets/sounds/adhan_yasser_dosari_ios.caf` (315.0 KB)
- `assets/sounds/nafsi_adhan_chime.wav` (140.0 KB)
- `assets/splash-icon.png` (133.7 KB)
- **الحجم الإجمالي لـ `assets/`:** 25.95 MB

## 5. آخر الكوميتات وحالة Git ونتائج التدقيق
```text
e9260dc6 ci: sequential low-RAM arm64-v8a build
7fd3ebd9 ci: arm64-v8a preview apk with 2 workers
4d212ca4 fix(ts): include expo types for CI typecheck
55f105d7 ci: use preinstalled Android SDK
460aa99d feat: fix adhan sounds plugin and add preview APK build
d26db607 feat(audio,ux): dual-player gapless recitation, 17 clean reciters, ramadan in explore, animated welcome
---
M .ai/decisions.md
 M .ai/state.json
 M .cursor/rules/nafsi.mdc
 M .cursorrules
 M .github/copilot-instructions.md
 M AGENTS.md
 M CLAUDE.md
 M GEMINI.md
 M HANDOFF.md
 M TASKS.md
 M app/(tabs)/explore.tsx
 M app/(tabs)/index.tsx
 M app/(tabs)/majalis.tsx
 M app/_layout.tsx
 M app/auth.tsx
 M app/quran.tsx
 M app/tajweed.tsx
 M app/welcome.tsx
 M components/duas/DuasAndAdhkarSections.tsx
 M components/majalis/MajalisArenaView.tsx
 M components/majalis/MajalisRadarView.tsx
 M components/nafsi/NafsiBottomDock.tsx
 M components/nafsi/NafsiWirdCard.tsx
 M components/quran/QuranOptionsModal.tsx
 M components/settings/ProfileAdhanCard.tsx
 M components/settings/ProfileIdentityCard.tsx
 M components/stage/Nafsi3DStage.native.tsx
 M components/stage/SkiaHeroStage.native.tsx
 D components/stage/SkiaStickman.native.tsx
 M components/stage/skyPalette.ts
 M data/majalisQuestionBank.ts
 M hooks/useDualQuranAudioEngine.ts
 M lib/adhanNotifications.ts
 M lib/cloudSync.ts
 M lib/cloudSyncMerge.ts
 M lib/exploreUniversalSearch.ts
 M lib/majalisEngine.ts
 M lib/nativeAuthProviders.ts
 M lib/quranAudioCache.ts
 M lib/quranAudioCompletion.ts
 M lib/quranPlannerDb.ts
 M lib/quranThemesDb.ts
 M lib/seasonAtmosphere.ts
 M lib/verifyHybridEngine.ts
 M modules/nafsi-adhan-alarm/index.ts
 M package-lock.json
 M package.json
 M store/useAppPrefsStore.ts
 M types/settings.ts
?? app/sadaqah.tsx
?? assets/lottie/
?? components/nafsi/PrayerStreakBadge.tsx
?? components/stage/LottieSerenityScene.tsx
?? data/sadaqahData.ts
?? lib/externalShare.ts
?? lib/smartFuzzySearch.ts
?? lib/voiceReminder.ts
?? store/usePrayerStreakStore.ts
```

### نتائج الفحوص الآلية الآن
```text
✅ ملفات الوصية والتسليم والمزامنة موجودة ومتطابقة
✅ صلاحية RECORD_AUDIO محظورة بوضوح
📦 حجم assets/: 25.95 MB
✅ نجح فحص TypeScript
🚀 بوابة التحقق سليمة 100%.
---
=== VALID ROUTES === /, /(tabs), /(tabs)/explore, /(tabs)/index, /(tabs)/majalis, /(tabs)/profile, /(tabs)/quran-tab, /auth, /auth-callback, /dreams, /duas, /explore, /fasting, /gaze, /index, /licenses, /majalis, /modesty, /privacy, /profile, /prophets, /quran, /quran-tab, /ruqyah, /sadaqah, /support, /tajweed, /tasbih, /verify, /welcome
=== BROKEN ROUTES === NONE ✅
=== EMPTY HANDLERS === NONE ✅
=== THREE.JS IMPORTS === NONE
```
