package app.nafsi.adhan

import android.app.*
import android.content.*
import android.database.ContentObserver
import android.graphics.PixelFormat
import android.media.*
import android.net.Uri
import android.os.*
import android.provider.Settings
import android.view.*
import androidx.core.app.NotificationCompat
import androidx.core.content.ContextCompat

class NafsiAdhanService : Service(), AudioManager.OnAudioFocusChangeListener {
  companion object {
    private const val CH_ID = "nafsi_alarm_service_v2"
    private const val NOTIF_ID = 44091
    private const val FALLBACK_NOTIF_ID = 44092
    @Volatile private var activeInstance: NafsiAdhanService? = null

    fun dismissOverlayOnly() {
      try {
        activeInstance?.removeOverlaySafe()
      } catch (_: Throwable) {}
    }

    fun stopNow(context: Context) {
      try {
        activeInstance?.removeOverlaySafe()
      } catch (_: Throwable) {}
      try {
        val nm = context.getSystemService(Context.NOTIFICATION_SERVICE) as? NotificationManager
        nm?.cancel(NOTIF_ID)
        nm?.cancel(FALLBACK_NOTIF_ID)
      } catch (_: Throwable) {}
      try {
        context.stopService(Intent(context, NafsiAdhanService::class.java))
      } catch (_: Throwable) {}
      try {
        context.sendBroadcast(Intent(NafsiAlarmStore.ACTION_CLOSE_UI).setPackage(context.packageName))
      } catch (_: Throwable) {}
    }

    fun postFallbackAdhanNotification(context: Context, title: String, body: String, soundName: String) {
      try {
        val nm = context.getSystemService(Context.NOTIFICATION_SERVICE) as? NotificationManager ?: return
        val requestedSound = soundName.ifBlank { "adhan_makkah_haram" }
        val requestedResId = try {
          context.resources.getIdentifier(requestedSound, "raw", context.packageName)
        } catch (_: Throwable) { 0 }
        val chimeResId = try {
          context.resources.getIdentifier("nafsi_adhan_chime", "raw", context.packageName)
        } catch (_: Throwable) { 0 }

        val resolvedSound = when {
          requestedResId != 0 -> requestedSound
          chimeResId != 0 -> "nafsi_adhan_chime"
          else -> ""
        }
        val resId = if (requestedResId != 0) requestedResId else chimeResId
        val chId = if (resolvedSound.isNotBlank()) "nafsi_adhan_alarm_v2_$resolvedSound" else "nafsi_adhan_alarm_v2_default"

        if (Build.VERSION.SDK_INT >= 26) {
          val ch = NotificationChannel(chId, "تنبيه الأذان والصلوات", NotificationManager.IMPORTANCE_HIGH).apply {
            lockscreenVisibility = Notification.VISIBILITY_PUBLIC
            enableVibration(true)
            try { setBypassDnd(true) } catch (_: Throwable) {}
          }
          if (resId != 0) {
            val soundUri = Uri.parse("android.resource://${context.packageName}/$resId")
            val audioAttrs = AudioAttributes.Builder()
              .setUsage(AudioAttributes.USAGE_ALARM)
              .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
              .build()
            ch.setSound(soundUri, audioAttrs)
          }
          nm.createNotificationChannel(ch)
        }

        val stopPi = PendingIntent.getBroadcast(
          context,
          705,
          Intent(context, NafsiAlarmReceiver::class.java).setAction(NafsiAlarmStore.ACTION_STOP),
          PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )

        val uiIntent = Intent(context, NafsiAdhanAlertActivity::class.java).apply {
          putExtra("title", title)
          putExtra("body", body)
          addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP or Intent.FLAG_ACTIVITY_SINGLE_TOP)
        }

        val piBundle = if (Build.VERSION.SDK_INT >= 34) {
          try {
            ActivityOptions.makeBasic().apply {
              setPendingIntentBackgroundActivityStartMode(ActivityOptions.MODE_BACKGROUND_ACTIVITY_START_ALLOWED)
            }.toBundle()
          } catch (_: Throwable) { null }
        } else null

        val uiPi = PendingIntent.getActivity(
          context,
          706,
          uiIntent,
          PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE,
          piBundle
        )

        val nb = NotificationCompat.Builder(context, chId)
          .setSmallIcon(context.applicationInfo.icon)
          .setContentTitle(title)
          .setContentText(body)
          .setCategory(NotificationCompat.CATEGORY_ALARM)
          .setPriority(NotificationCompat.PRIORITY_MAX)
          .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
          .setAutoCancel(true)
          .setDeleteIntent(stopPi)
          .setContentIntent(uiPi)
          .addAction(android.R.drawable.ic_media_pause, "إيقاف الأذان", stopPi)

        val canUseFullScreen = try {
          Build.VERSION.SDK_INT < 34 || nm.canUseFullScreenIntent()
        } catch (_: Throwable) { false }

        if (canUseFullScreen) {
          nb.setFullScreenIntent(uiPi, true)
        }

        nm.notify(FALLBACK_NOTIF_ID, nb.build())

        if (Build.VERSION.SDK_INT < 23 || Settings.canDrawOverlays(context)) {
          try {
            uiPi.send()
          } catch (_: Throwable) {
            try { context.startActivity(uiIntent) } catch (_: Throwable) {}
          }
        }
      } catch (_: Throwable) {}
    }
  }

  private var player: MediaPlayer? = null
  private var wakeLock: PowerManager.WakeLock? = null
  private var audioManager: AudioManager? = null
  private var focusReq: AudioFocusRequest? = null
  private var volObserver: ContentObserver? = null
  private var volReceiver: BroadcastReceiver? = null
  private var fadeHandler: Handler? = null
  private var overlayView: View? = null
  private val mainHandler = Handler(Looper.getMainLooper())
  private var targetAudioVol = 1.0f
  private var startedAtMs: Long = 0L
  private var initAlarmVol = -1
  private var initRingVol = -1
  private var initMusicVol = -1

  override fun onBind(intent: Intent?): IBinder? = null

  override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
    try {
      activeInstance = this
      startedAtMs = System.currentTimeMillis()
      val title = intent?.getStringExtra("title") ?: "حان وقت الصلاة"
      val body = intent?.getStringExtra("body") ?: "حيّ على الصلاة — تطبيق صحبة القرآن"
      val soundName = intent?.getStringExtra("soundName") ?: "adhan_makkah_haram"
      targetAudioVol = (intent?.getFloatExtra("volume", NafsiAlarmStore.getDefaultVolume(this)) ?: 1.0f).coerceIn(0.05f, 1.0f)

      val audioOk = startAlarmAudio(soundName, targetAudioVol)
      if (audioOk) {
        postSilentNotificationAndOpenAlert(title, body)
        registerVolumeWatcher()
      } else {
        postFallbackAdhanNotification(applicationContext, title, body, soundName)
        stopSelf()
      }
    } catch (_: Throwable) {
      try {
        val title = intent?.getStringExtra("title") ?: "حان وقت الصلاة"
        val body = intent?.getStringExtra("body") ?: "حيّ على الصلاة — تطبيق صحبة القرآن"
        val soundName = intent?.getStringExtra("soundName") ?: "adhan_makkah_haram"
        postFallbackAdhanNotification(applicationContext, title, body, soundName)
      } catch (_: Throwable) {}
      try { stopSelf() } catch (_: Throwable) {}
    }
    return START_NOT_STICKY
  }

  private fun postSilentNotificationAndOpenAlert(title: String, body: String) {
    try {
      val nm = getSystemService(Context.NOTIFICATION_SERVICE) as? NotificationManager ?: return
      if (Build.VERSION.SDK_INT >= 26) {
        val ch = NotificationChannel(CH_ID, "منبه الأذان المباشر", NotificationManager.IMPORTANCE_HIGH).apply {
          setSound(null, null)
          lockscreenVisibility = Notification.VISIBILITY_PUBLIC
          enableVibration(true)
        }
        nm.createNotificationChannel(ch)
      }

      val stopPi = PendingIntent.getBroadcast(
        this, 701,
        Intent(this, NafsiAlarmReceiver::class.java).setAction(NafsiAlarmStore.ACTION_STOP),
        PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
      )

      val uiIntent = Intent(this, NafsiAdhanAlertActivity::class.java).apply {
        putExtra("title", title)
        putExtra("body", body)
        addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP or Intent.FLAG_ACTIVITY_SINGLE_TOP)
      }

      val piBundle = if (Build.VERSION.SDK_INT >= 34) {
        try {
          ActivityOptions.makeBasic().apply {
            setPendingIntentBackgroundActivityStartMode(ActivityOptions.MODE_BACKGROUND_ACTIVITY_START_ALLOWED)
          }.toBundle()
        } catch (_: Throwable) { null }
      } else null

      val uiPi = PendingIntent.getActivity(
        this,
        702,
        uiIntent,
        PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE,
        piBundle
      )

      val nb = NotificationCompat.Builder(this, CH_ID)
        .setSmallIcon(applicationInfo.icon)
        .setContentTitle(title)
        .setContentText(body)
        .setCategory(NotificationCompat.CATEGORY_ALARM)
        .setPriority(NotificationCompat.PRIORITY_MAX)
        .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
        .setOngoing(false)
        .setAutoCancel(true)
        .setDeleteIntent(stopPi)
        .setContentIntent(uiPi)
        .addAction(android.R.drawable.ic_media_pause, "إيقاف الأذان", stopPi)

      val canUseFullScreen = try {
        Build.VERSION.SDK_INT < 34 || nm.canUseFullScreenIntent()
      } catch (_: Throwable) { false }

      if (canUseFullScreen) {
        nb.setFullScreenIntent(uiPi, true)
      }

      nm.notify(NOTIF_ID, nb.build())

      try {
        uiPi.send()
      } catch (_: Throwable) {
        try { startActivity(uiIntent) } catch (_: Throwable) {}
      }

      mainHandler.postDelayed({
        try {
          if (!NafsiAdhanAlertActivity.isActiveOnScreen && overlayView == null && activeInstance === this &&
            (Build.VERSION.SDK_INT < 23 || Settings.canDrawOverlays(this))) {
            showOverlayFallback(title, body)
          }
        } catch (_: Throwable) {}
      }, 360L)
    } catch (_: Throwable) {}
  }

  private fun showOverlayFallback(title: String, body: String) {
    try {
      if (Build.VERSION.SDK_INT >= 23 && !Settings.canDrawOverlays(this)) return
      val wm = getSystemService(Context.WINDOW_SERVICE) as? WindowManager ?: return
      val type = if (Build.VERSION.SDK_INT >= 26) WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY else @Suppress("DEPRECATION") WindowManager.LayoutParams.TYPE_PHONE
      val lp = WindowManager.LayoutParams(
        WindowManager.LayoutParams.MATCH_PARENT,
        WindowManager.LayoutParams.MATCH_PARENT,
        type,
        WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON or WindowManager.LayoutParams.FLAG_LAYOUT_IN_SCREEN,
        PixelFormat.TRANSLUCENT
      ).apply { gravity = Gravity.CENTER }
      val themed = ContextThemeWrapper(this, android.R.style.Theme_Material_NoActionBar)
      val v = NafsiAdhanAlertViewBuilder.build(themed, title, body) { stopSelfAndCloseUi() }
      wm.addView(v, lp)
      overlayView = v
    } catch (_: Throwable) {}
  }

  fun removeOverlaySafe() {
    try {
      mainHandler.post {
        val v = overlayView ?: return@post
        overlayView = null
        try {
          (getSystemService(Context.WINDOW_SERVICE) as? WindowManager)?.removeViewImmediate(v)
        } catch (_: Throwable) {}
      }
    } catch (_: Throwable) {}
  }

  private fun startAlarmAudio(soundName: String, ceilingVol: Float): Boolean {
    releaseAudio()
    try {
      val pm = getSystemService(Context.POWER_SERVICE) as? PowerManager
      wakeLock = pm?.newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "nafsi:AdhanWakeLock")?.apply {
        setReferenceCounted(false)
        acquire(300_000L)
      }
    } catch (_: Throwable) {}

    val am = try { getSystemService(Context.AUDIO_SERVICE) as? AudioManager } catch (_: Throwable) { null }
    audioManager = am
    val useMediaFallback = try {
      (am?.getStreamVolume(AudioManager.STREAM_ALARM) ?: 1) <= 0 && (am?.getStreamVolume(AudioManager.STREAM_MUSIC) ?: 0) > 0
    } catch (_: Throwable) { false }

    val attrs = AudioAttributes.Builder()
      .setUsage(if (useMediaFallback) AudioAttributes.USAGE_MEDIA else AudioAttributes.USAGE_ALARM)
      .setContentType(if (useMediaFallback) AudioAttributes.CONTENT_TYPE_MUSIC else AudioAttributes.CONTENT_TYPE_SONIFICATION)
      .build()

    if (Build.VERSION.SDK_INT >= 26 && am != null) {
      try {
        val req = AudioFocusRequest.Builder(AudioManager.AUDIOFOCUS_GAIN_TRANSIENT)
          .setAudioAttributes(attrs)
          .setOnAudioFocusChangeListener(this)
          .build()
        focusReq = req
        am.requestAudioFocus(req)
      } catch (_: Throwable) {}
    }

    return try {
      val resId = resources.getIdentifier(soundName, "raw", packageName).takeIf { it != 0 }
        ?: resources.getIdentifier("nafsi_adhan_chime", "raw", packageName)
      val mp = MediaPlayer().apply {
        setAudioAttributes(attrs)
        isLooping = false
        setOnCompletionListener { stopSelfAndCloseUi() }
        setOnErrorListener { _, _, _ ->
          stopSelfAndCloseUi()
          true
        }
      }

      if (resId != 0) {
        resources.openRawResourceFd(resId).use { afd ->
          mp.setDataSource(afd.fileDescriptor, afd.startOffset, afd.length)
        }
      } else {
        val fallbackUri = RingtoneManager.getDefaultUri(RingtoneManager.TYPE_ALARM)
          ?: RingtoneManager.getDefaultUri(RingtoneManager.TYPE_NOTIFICATION)
        if (fallbackUri != null) {
          mp.setDataSource(this, fallbackUri)
        }
      }

      val startVol = (ceilingVol * 0.55f).coerceIn(0.1f, ceilingVol)
      mp.setVolume(startVol, startVol)
      mp.prepare()
      mp.start()
      player = mp

      val h = Handler(Looper.getMainLooper())
      fadeHandler = h
      for (step in 1..5) {
        h.postDelayed({
          try {
            val p = player ?: return@postDelayed
            val v = (startVol + (ceilingVol - startVol) * (step / 5f)).coerceIn(0.05f, ceilingVol)
            p.setVolume(v, v)
          } catch (_: Throwable) {}
        }, step * 450L)
      }
      true
    } catch (_: Throwable) {
      releaseAudio()
      false
    }
  }

  private fun registerVolumeWatcher() {
    val am = audioManager ?: return
    try {
      initAlarmVol = am.getStreamVolume(AudioManager.STREAM_ALARM)
      initRingVol = am.getStreamVolume(AudioManager.STREAM_RING)
      initMusicVol = am.getStreamVolume(AudioManager.STREAM_MUSIC)
    } catch (_: Throwable) {}

    try {
      val obs = object : ContentObserver(Handler(Looper.getMainLooper())) {
        override fun onChange(selfChange: Boolean) {
          if (System.currentTimeMillis() - startedAtMs < 900L) return
          try {
            val a = am.getStreamVolume(AudioManager.STREAM_ALARM)
            val r = am.getStreamVolume(AudioManager.STREAM_RING)
            val m = am.getStreamVolume(AudioManager.STREAM_MUSIC)
            if ((initAlarmVol > 0 && a < initAlarmVol) || (initRingVol > 0 && r < initRingVol) || (initMusicVol > 0 && m < initMusicVol)) {
              stopSelfAndCloseUi()
            }
          } catch (_: Throwable) {}
        }
      }
      volObserver = obs
      contentResolver.registerContentObserver(Settings.System.CONTENT_URI, true, obs)
    } catch (_: Throwable) {}

    try {
      val vr = object : BroadcastReceiver() {
        override fun onReceive(c: Context?, i: Intent?) {
          try {
            if (System.currentTimeMillis() - startedAtMs < 900L) return
            val st = i?.getIntExtra("android.media.EXTRA_VOLUME_STREAM_TYPE", -1) ?: -1
            if (st != AudioManager.STREAM_ALARM && st != AudioManager.STREAM_MUSIC && st != AudioManager.STREAM_RING) return
            val prev = i?.getIntExtra("android.media.EXTRA_PREV_VOLUME_STREAM_VALUE", -1) ?: -1
            val cur = i?.getIntExtra("android.media.EXTRA_VOLUME_STREAM_VALUE", -1) ?: -1
            if (prev >= 0 && cur >= 0 && cur < prev) stopSelfAndCloseUi()
          } catch (_: Throwable) {}
        }
      }
      volReceiver = vr
      if (Build.VERSION.SDK_INT >= 33) {
        ContextCompat.registerReceiver(this, vr, IntentFilter("android.media.VOLUME_CHANGED_ACTION"), ContextCompat.RECEIVER_EXPORTED)
      } else {
        @Suppress("DEPRECATION")
        registerReceiver(vr, IntentFilter("android.media.VOLUME_CHANGED_ACTION"))
      }
    } catch (_: Throwable) {}
  }

  private fun stopSelfAndCloseUi() {
    try {
      removeOverlaySafe()
      try {
        val nm = getSystemService(Context.NOTIFICATION_SERVICE) as? NotificationManager
        nm?.cancel(NOTIF_ID)
        nm?.cancel(FALLBACK_NOTIF_ID)
      } catch (_: Throwable) {}
      try { sendBroadcast(Intent(NafsiAlarmStore.ACTION_CLOSE_UI).setPackage(packageName)) } catch (_: Throwable) {}
      stopSelf()
    } catch (_: Throwable) {}
  }

  override fun onAudioFocusChange(focusChange: Int) {
    try {
      if (focusChange == AudioManager.AUDIOFOCUS_LOSS) stopSelfAndCloseUi()
    } catch (_: Throwable) {}
  }

  private fun releaseAudio() {
    try { mainHandler.removeCallbacksAndMessages(null) } catch (_: Throwable) {}
    removeOverlaySafe()
    try { fadeHandler?.removeCallbacksAndMessages(null) } catch (_: Throwable) {}
    fadeHandler = null
    volReceiver?.let { try { unregisterReceiver(it) } catch (_: Throwable) {} }
    volReceiver = null
    volObserver?.let { try { contentResolver.unregisterContentObserver(it) } catch (_: Throwable) {} }
    volObserver = null
    try {
      player?.stop()
      player?.reset()
      player?.release()
    } catch (_: Throwable) {}
    player = null
    if (Build.VERSION.SDK_INT >= 26) {
      focusReq?.let { try { audioManager?.abandonAudioFocusRequest(it) } catch (_: Throwable) {} }
    }
    focusReq = null
    try {
      if (wakeLock?.isHeld == true) wakeLock?.release()
    } catch (_: Throwable) {}
    wakeLock = null
  }

  override fun onDestroy() {
    try {
      if (activeInstance === this) activeInstance = null
      releaseAudio()
    } catch (_: Throwable) {}
    super.onDestroy()
  }
}