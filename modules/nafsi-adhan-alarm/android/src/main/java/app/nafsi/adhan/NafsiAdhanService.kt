package app.nafsi.adhan

import android.app.*
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.content.pm.ServiceInfo
import android.database.ContentObserver
import android.media.*
import android.os.*
import android.provider.Settings
import androidx.core.content.ContextCompat
import androidx.core.app.NotificationCompat

class NafsiAdhanService : Service(), AudioManager.OnAudioFocusChangeListener {
  companion object {
    private const val CH_ID = "nafsi_alarm_service_v1"
    private const val NOTIF_ID = 44091
    fun stopNow(context: Context) {
      context.stopService(Intent(context, NafsiAdhanService::class.java))
      context.sendBroadcast(Intent(NafsiAlarmStore.ACTION_CLOSE_UI).setPackage(context.packageName))
    }
  }

  private var player: MediaPlayer? = null
  private var wakeLock: PowerManager.WakeLock? = null
  private var audioManager: AudioManager? = null
  private var focusReq: AudioFocusRequest? = null
  private var volObserver: ContentObserver? = null
  private var volReceiver: BroadcastReceiver? = null
  private var fadeHandler: Handler? = null
  private var targetAudioVol = 1.0f
  private var initAlarmVol = -1
  private var initRingVol = -1
  private var initMusicVol = -1

  override fun onBind(intent: Intent?): IBinder? = null

  override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
    val title = intent?.getStringExtra("title") ?: "حان وقت الصلاة"
    val body = intent?.getStringExtra("body") ?: "حيّ على الصلاة — تطبيق أفق التزكية"
    val soundName = intent?.getStringExtra("soundName") ?: "adhan_makkah_haram"
    targetAudioVol = (intent?.getFloatExtra("volume", NafsiAlarmStore.getDefaultVolume(this)) ?: 1.0f).coerceIn(0.05f, 1.0f)
    postForegroundAndAlert(title, body)
    startAlarmAudio(soundName, targetAudioVol)
    registerVolumeWatcher()
    return START_NOT_STICKY
  }

  private fun postForegroundAndAlert(title: String, body: String) {
    val nm = getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
    if (Build.VERSION.SDK_INT >= 26) {
      val ch = NotificationChannel(CH_ID, "منبه الأذان المباشر", NotificationManager.IMPORTANCE_HIGH).apply {
        setSound(null, null); lockscreenVisibility = Notification.VISIBILITY_PUBLIC; enableVibration(true)
      }
      nm.createNotificationChannel(ch)
    }
    val stopPi = PendingIntent.getBroadcast(this, 701, Intent(this, NafsiAlarmReceiver::class.java).setAction(NafsiAlarmStore.ACTION_STOP), PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
    val uiPi = PendingIntent.getActivity(this, 702, Intent(this, NafsiAdhanAlertActivity::class.java).apply {
      putExtra("title", title); putExtra("body", body); addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP)
    }, PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)

    val nb = NotificationCompat.Builder(this, CH_ID)
      .setSmallIcon(applicationInfo.icon).setContentTitle(title).setContentText(body)
      .setCategory(NotificationCompat.CATEGORY_ALARM).setPriority(NotificationCompat.PRIORITY_MAX)
      .setVisibility(NotificationCompat.VISIBILITY_PUBLIC).setOngoing(false).setAutoCancel(true)
      .setDeleteIntent(stopPi).setContentIntent(uiPi)
      .addAction(android.R.drawable.ic_media_pause, "إيقاف الأذان", stopPi)

    if (Build.VERSION.SDK_INT < 34 || nm.canUseFullScreenIntent()) nb.setFullScreenIntent(uiPi, true)
    val notif = nb.build()
    if (Build.VERSION.SDK_INT >= 29) startForeground(NOTIF_ID, notif, ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PLAYBACK)
    else startForeground(NOTIF_ID, notif)
  }

  private fun startAlarmAudio(soundName: String, ceilingVol: Float) {
    releaseAudio()
    val pm = getSystemService(Context.POWER_SERVICE) as? PowerManager
    wakeLock = pm?.newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "nafsi:AdhanWakeLock")?.apply { acquire(300_000L) }
    val am = getSystemService(Context.AUDIO_SERVICE) as? AudioManager; audioManager = am
    val attrs = AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_ALARM).setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION).build()
    if (Build.VERSION.SDK_INT >= 26 && am != null) {
      val req = AudioFocusRequest.Builder(AudioManager.AUDIOFOCUS_GAIN_TRANSIENT).setAudioAttributes(attrs).setOnAudioFocusChangeListener(this).build()
      focusReq = req; am.requestAudioFocus(req)
    }
    runCatching {
      val resId = resources.getIdentifier(soundName, "raw", packageName).takeIf { it != 0 }
        ?: resources.getIdentifier("nafsi_adhan_chime", "raw", packageName)
      val mp = MediaPlayer().apply { setAudioAttributes(attrs); isLooping = false; setOnCompletionListener { stopSelfAndCloseUi() } }
      if (resId != 0) resources.openRawResourceFd(resId).use { afd -> mp.setDataSource(afd.fileDescriptor, afd.startOffset, afd.length) }
      else mp.setDataSource(this, RingtoneManager.getDefaultUri(RingtoneManager.TYPE_ALARM) ?: RingtoneManager.getDefaultUri(RingtoneManager.TYPE_NOTIFICATION))
      val startVol = (ceilingVol * 0.2f).coerceIn(0.05f, ceilingVol)
      mp.setVolume(startVol, startVol)
      mp.prepare(); mp.start(); player = mp
      val h = Handler(Looper.getMainLooper()); fadeHandler = h
      for (step in 1..5) {
        h.postDelayed({
          val p = player ?: return@postDelayed
          val v = (startVol + (ceilingVol - startVol) * (step / 5f)).coerceIn(0.05f, ceilingVol)
          runCatching { p.setVolume(v, v) }
        }, step * 450L)
      }
    }.onFailure { stopSelfAndCloseUi() }
  }

  private fun registerVolumeWatcher() {
    val am = audioManager ?: return
    initAlarmVol = am.getStreamVolume(AudioManager.STREAM_ALARM)
    initRingVol = am.getStreamVolume(AudioManager.STREAM_RING)
    initMusicVol = am.getStreamVolume(AudioManager.STREAM_MUSIC)
    val obs = object : ContentObserver(Handler(Looper.getMainLooper())) {
      override fun onChange(selfChange: Boolean) {
        val a = am.getStreamVolume(AudioManager.STREAM_ALARM); val r = am.getStreamVolume(AudioManager.STREAM_RING); val m = am.getStreamVolume(AudioManager.STREAM_MUSIC)
        if ((initAlarmVol > 0 && a < initAlarmVol) || (initRingVol > 0 && r < initRingVol) || (initMusicVol > 0 && m < initMusicVol)) stopSelfAndCloseUi()
      }
    }
    volObserver = obs; contentResolver.registerContentObserver(Settings.System.CONTENT_URI, true, obs)
    val vr = object : BroadcastReceiver() {
      override fun onReceive(c: Context?, i: Intent?) {
        val prev = i?.getIntExtra("android.media.EXTRA_PREV_VOLUME_STREAM_VALUE", -1) ?: -1
        val cur = i?.getIntExtra("android.media.EXTRA_VOLUME_STREAM_VALUE", -1) ?: -1
        if (prev >= 0 && cur >= 0 && cur < prev) stopSelfAndCloseUi()
      }
    }
    volReceiver = vr
    runCatching { ContextCompat.registerReceiver(this, vr, IntentFilter("android.media.VOLUME_CHANGED_ACTION"), ContextCompat.RECEIVER_EXPORTED) }
  }

  private fun stopSelfAndCloseUi() {
    sendBroadcast(Intent(NafsiAlarmStore.ACTION_CLOSE_UI).setPackage(packageName)); stopSelf()
  }

  override fun onAudioFocusChange(focusChange: Int) {
    if (focusChange == AudioManager.AUDIOFOCUS_LOSS || focusChange == AudioManager.AUDIOFOCUS_LOSS_TRANSIENT) stopSelfAndCloseUi()
  }

  private fun releaseAudio() {
    fadeHandler?.removeCallbacksAndMessages(null); fadeHandler = null
    volReceiver?.let { runCatching { unregisterReceiver(it) } }; volReceiver = null
    volObserver?.let { runCatching { contentResolver.unregisterContentObserver(it) } }; volObserver = null
    runCatching { player?.stop() }; runCatching { player?.release() }; player = null
    if (Build.VERSION.SDK_INT >= 26) focusReq?.let { runCatching { audioManager?.abandonAudioFocusRequest(it) } }
    focusReq = null; runCatching { if (wakeLock?.isHeld == true) wakeLock?.release() }; wakeLock = null
  }

  override fun onDestroy() { releaseAudio(); super.onDestroy() }
}
