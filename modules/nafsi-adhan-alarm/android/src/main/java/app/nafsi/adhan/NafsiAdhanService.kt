package app.nafsi.adhan

import android.app.*
import android.content.*
import android.content.pm.ServiceInfo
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
    private const val CH_ID = "nafsi_alarm_service_v1"
    private const val NOTIF_ID = 44091
    @Volatile private var activeInstance: NafsiAdhanService? = null
    fun dismissOverlayOnly() { activeInstance?.removeOverlaySafe() }
    fun stopNow(context: Context) {
      activeInstance?.removeOverlaySafe()
      runCatching { context.stopService(Intent(context, NafsiAdhanService::class.java)) }
      runCatching { context.sendBroadcast(Intent(NafsiAlarmStore.ACTION_CLOSE_UI).setPackage(context.packageName)) }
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
  private var initAlarmVol = -1; private var initRingVol = -1; private var initMusicVol = -1

  override fun onBind(intent: Intent?): IBinder? = null

  override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
    activeInstance = this
    startedAtMs = System.currentTimeMillis()
    val title = intent?.getStringExtra("title") ?: "حان وقت الصلاة"
    val body = intent?.getStringExtra("body") ?: "حيّ على الصلاة — تطبيق صحبة القرآن"
    val soundName = intent?.getStringExtra("soundName") ?: "adhan_makkah_haram"
    targetAudioVol = (intent?.getFloatExtra("volume", NafsiAlarmStore.getDefaultVolume(this)) ?: 1.0f).coerceIn(0.05f, 1.0f)

    if (!postForegroundAndAlert(title, body, soundName)) {
      stopSelf()
      return START_NOT_STICKY
    }
    runCatching { startAlarmAudio(soundName, targetAudioVol) }
    runCatching { registerVolumeWatcher() }
    return START_NOT_STICKY
  }

  private fun postForegroundAndAlert(title: String, body: String, soundName: String): Boolean {
    val nm = getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
    if (Build.VERSION.SDK_INT >= 26) {
      val ch = NotificationChannel(CH_ID, "منبه الأذان المباشر", NotificationManager.IMPORTANCE_HIGH).apply {
        setSound(null, null); lockscreenVisibility = Notification.VISIBILITY_PUBLIC; enableVibration(true)
      }
      nm.createNotificationChannel(ch)
    }
    val stopPi = PendingIntent.getBroadcast(this, 701, Intent(this, NafsiAlarmReceiver::class.java).setAction(NafsiAlarmStore.ACTION_STOP), PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
    val uiIntent = Intent(this, NafsiAdhanAlertActivity::class.java).apply {
      putExtra("title", title); putExtra("body", body)
      addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP or Intent.FLAG_ACTIVITY_SINGLE_TOP)
    }
    val piBundle = if (Build.VERSION.SDK_INT >= 34) {
      runCatching {
        ActivityOptions.makeBasic().apply {
          setPendingIntentBackgroundActivityStartMode(ActivityOptions.MODE_BACKGROUND_ACTIVITY_START_ALLOWED)
        }.toBundle()
      }.getOrNull()
    } else null
    val uiPi = PendingIntent.getActivity(this, 702, uiIntent, PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE, piBundle)
    val nb = NotificationCompat.Builder(this, CH_ID)
      .setSmallIcon(applicationInfo.icon).setContentTitle(title).setContentText(body)
      .setCategory(NotificationCompat.CATEGORY_ALARM).setPriority(NotificationCompat.PRIORITY_MAX)
      .setVisibility(NotificationCompat.VISIBILITY_PUBLIC).setOngoing(false).setAutoCancel(true)
      .setDeleteIntent(stopPi).setContentIntent(uiPi)
      .addAction(android.R.drawable.ic_media_pause, "إيقاف الأذان", stopPi)
    if (Build.VERSION.SDK_INT < 34 || runCatching { nm.canUseFullScreenIntent() }.getOrDefault(false)) {
      nb.setFullScreenIntent(uiPi, true)
    }
    val notif = nb.build()
    val fgStarted = runCatching {
      if (Build.VERSION.SDK_INT >= 29) startForeground(NOTIF_ID, notif, ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PLAYBACK)
      else startForeground(NOTIF_ID, notif)
      true
    }.getOrDefault(false)

    if (!fgStarted) {
      postSoundFallbackNotification(nm, title, body, soundName, uiPi)
      return false
    }

    if (Build.VERSION.SDK_INT < 23 || runCatching { Settings.canDrawOverlays(this) }.getOrDefault(false)) {
      runCatching { uiPi.send() }.onFailure { runCatching { startActivity(uiIntent) } }
      mainHandler.postDelayed({
        if (!NafsiAdhanAlertActivity.isActiveOnScreen && overlayView == null && activeInstance === this && (Build.VERSION.SDK_INT < 23 || runCatching { Settings.canDrawOverlays(this) }.getOrDefault(false))) {
          showOverlayFallback(title, body)
        }
      }, 360L)
    }
    return true
  }

  private fun postSoundFallbackNotification(nm: NotificationManager, title: String, body: String, soundName: String, uiPi: PendingIntent) {
    runCatching {
      val chId = "nafsi_adhan_fb_" + soundName
      if (Build.VERSION.SDK_INT >= 26) {
        val ch = NotificationChannel(chId, "تنبيه الأذان المباشر", NotificationManager.IMPORTANCE_HIGH).apply {
          lockscreenVisibility = Notification.VISIBILITY_PUBLIC
          enableVibration(true)
          val resId = resources.getIdentifier(soundName, "raw", packageName)
          if (resId != 0) {
            setSound(Uri.parse("android.resource://$packageName/raw/$soundName"), AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_ALARM).setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION).build())
          }
        }
        nm.createNotificationChannel(ch)
      }
      val nb = NotificationCompat.Builder(this, chId)
        .setSmallIcon(applicationInfo.icon).setContentTitle(title).setContentText(body)
        .setCategory(NotificationCompat.CATEGORY_ALARM).setPriority(NotificationCompat.PRIORITY_MAX)
        .setVisibility(NotificationCompat.VISIBILITY_PUBLIC).setContentIntent(uiPi).setAutoCancel(true)
      if (Build.VERSION.SDK_INT < 34 || runCatching { nm.canUseFullScreenIntent() }.getOrDefault(false)) {
        nb.setFullScreenIntent(uiPi, true)
      }
      nm.notify(44092, nb.build())
    }
  }

  private fun showOverlayFallback(title: String, body: String) {
    runCatching {
      val wm = getSystemService(Context.WINDOW_SERVICE) as? WindowManager ?: return
      val type = if (Build.VERSION.SDK_INT >= 26) WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY else @Suppress("DEPRECATION") WindowManager.LayoutParams.TYPE_PHONE
      val lp = WindowManager.LayoutParams(WindowManager.LayoutParams.MATCH_PARENT, WindowManager.LayoutParams.MATCH_PARENT, type, WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON or WindowManager.LayoutParams.FLAG_LAYOUT_IN_SCREEN, PixelFormat.TRANSLUCENT).apply { gravity = Gravity.CENTER }
      val themed = ContextThemeWrapper(this, android.R.style.Theme_Material_NoActionBar)
      val v = NafsiAdhanAlertViewBuilder.build(themed, title, body) { stopSelfAndCloseUi() }
      wm.addView(v, lp); overlayView = v
    }
  }

  private fun removeOverlaySafe() {
    mainHandler.post {
      val v = overlayView ?: return@post; overlayView = null
      runCatching { (getSystemService(Context.WINDOW_SERVICE) as? WindowManager)?.removeViewImmediate(v) }
    }
  }

  private fun startAlarmAudio(soundName: String, ceilingVol: Float) {
    releaseAudio()
    val pm = getSystemService(Context.POWER_SERVICE) as? PowerManager
    wakeLock = runCatching { pm?.newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "nafsi:AdhanWakeLock")?.apply { acquire(300_000L) } }.getOrNull()
    val am = getSystemService(Context.AUDIO_SERVICE) as? AudioManager; audioManager = am
    val useMediaFallback = (am?.getStreamVolume(AudioManager.STREAM_ALARM) ?: 1) <= 0 && (am?.getStreamVolume(AudioManager.STREAM_MUSIC) ?: 0) > 0
    val attrs = AudioAttributes.Builder().setUsage(if (useMediaFallback) AudioAttributes.USAGE_MEDIA else AudioAttributes.USAGE_ALARM).setContentType(if (useMediaFallback) AudioAttributes.CONTENT_TYPE_MUSIC else AudioAttributes.CONTENT_TYPE_SONIFICATION).build()
    if (Build.VERSION.SDK_INT >= 26 && am != null) {
      runCatching {
        val req = AudioFocusRequest.Builder(AudioManager.AUDIOFOCUS_GAIN_TRANSIENT).setAudioAttributes(attrs).setOnAudioFocusChangeListener(this).build()
        focusReq = req; am.requestAudioFocus(req)
      }
    }
    runCatching {
      val resId = resources.getIdentifier(soundName, "raw", packageName).takeIf { it != 0 } ?: resources.getIdentifier("nafsi_adhan_chime", "raw", packageName)
      val mp = MediaPlayer().apply { setAudioAttributes(attrs); isLooping = false; setOnCompletionListener { stopSelfAndCloseUi() } }
      if (resId != 0) resources.openRawResourceFd(resId).use { afd -> mp.setDataSource(afd.fileDescriptor, afd.startOffset, afd.length) }
      else mp.setDataSource(this, RingtoneManager.getDefaultUri(RingtoneManager.TYPE_ALARM) ?: RingtoneManager.getDefaultUri(RingtoneManager.TYPE_NOTIFICATION))
      val startVol = (ceilingVol * 0.55f).coerceIn(0.1f, ceilingVol); mp.setVolume(startVol, startVol); mp.prepare(); mp.start(); player = mp
      val h = Handler(Looper.getMainLooper()); fadeHandler = h
      for (step in 1..5) h.postDelayed({ val p = player ?: return@postDelayed; val v = (startVol + (ceilingVol - startVol) * (step / 5f)).coerceIn(0.05f, ceilingVol); runCatching { p.setVolume(v, v) } }, step * 450L)
    }.onFailure { stopSelfAndCloseUi() }
  }

  private fun registerVolumeWatcher() {
    val am = audioManager ?: return
    initAlarmVol = am.getStreamVolume(AudioManager.STREAM_ALARM); initRingVol = am.getStreamVolume(AudioManager.STREAM_RING); initMusicVol = am.getStreamVolume(AudioManager.STREAM_MUSIC)
    val obs = object : ContentObserver(Handler(Looper.getMainLooper())) { override fun onChange(selfChange: Boolean) { if (System.currentTimeMillis() - startedAtMs < 900L) return; val a = am.getStreamVolume(AudioManager.STREAM_ALARM); val r = am.getStreamVolume(AudioManager.STREAM_RING); val m = am.getStreamVolume(AudioManager.STREAM_MUSIC); if ((initAlarmVol > 0 && a < initAlarmVol) || (initRingVol > 0 && r < initRingVol) || (initMusicVol > 0 && m < initMusicVol)) stopSelfAndCloseUi() } }
    volObserver = obs; runCatching { contentResolver.registerContentObserver(Settings.System.CONTENT_URI, true, obs) }
    val vr = object : BroadcastReceiver() { override fun onReceive(c: Context?, i: Intent?) { if (System.currentTimeMillis() - startedAtMs < 900L) return; val st = i?.getIntExtra("android.media.EXTRA_VOLUME_STREAM_TYPE", -1) ?: -1; if (st != AudioManager.STREAM_ALARM && st != AudioManager.STREAM_MUSIC && st != AudioManager.STREAM_RING) return; val prev = i?.getIntExtra("android.media.EXTRA_PREV_VOLUME_STREAM_VALUE", -1) ?: -1; val cur = i?.getIntExtra("android.media.EXTRA_VOLUME_STREAM_VALUE", -1) ?: -1; if (prev >= 0 && cur >= 0 && cur < prev) stopSelfAndCloseUi() } }
    volReceiver = vr; runCatching { ContextCompat.registerReceiver(this, vr, IntentFilter("android.media.VOLUME_CHANGED_ACTION"), ContextCompat.RECEIVER_EXPORTED) }
  }

  private fun stopSelfAndCloseUi() { removeOverlaySafe(); runCatching { sendBroadcast(Intent(NafsiAlarmStore.ACTION_CLOSE_UI).setPackage(packageName)) }; stopSelf() }
  override fun onAudioFocusChange(focusChange: Int) { if (focusChange == AudioManager.AUDIOFOCUS_LOSS) stopSelfAndCloseUi() }
  private fun releaseAudio() {
    mainHandler.removeCallbacksAndMessages(null); removeOverlaySafe()
    fadeHandler?.removeCallbacksAndMessages(null); fadeHandler = null
    volReceiver?.let { runCatching { unregisterReceiver(it) } }; volReceiver = null
    volObserver?.let { runCatching { contentResolver.unregisterContentObserver(it) } }; volObserver = null
    runCatching { player?.stop() }; runCatching { player?.release() }; player = null
    if (Build.VERSION.SDK_INT >= 26) focusReq?.let { runCatching { audioManager?.abandonAudioFocusRequest(it) } }
    focusReq = null; runCatching { if (wakeLock?.isHeld == true) wakeLock?.release() }; wakeLock = null
  }
  override fun onDestroy() { if (activeInstance === this) activeInstance = null; releaseAudio(); super.onDestroy() }
}
