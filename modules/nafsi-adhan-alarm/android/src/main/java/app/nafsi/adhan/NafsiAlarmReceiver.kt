package app.nafsi.adhan

import android.app.NotificationManager
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.app.NotificationChannel
import android.media.AudioAttributes
import android.net.Uri
import android.os.Build
import androidx.core.app.NotificationCompat
import androidx.core.content.ContextCompat

class NafsiAlarmReceiver : BroadcastReceiver() {
  override fun onReceive(context: Context, intent: Intent) {
    when (intent.action) {
      NafsiAlarmStore.ACTION_STOP -> NafsiAdhanService.stopNow(context)
      "app.nafsi.adhan.TASK_DONE" -> {
        val nm = context.getSystemService(Context.NOTIFICATION_SERVICE) as? NotificationManager
        nm?.cancel(intent.getIntExtra("notifId", 44099))
        val winId = intent.getStringExtra("windowId") ?: ""
        val dateKey = intent.getStringExtra("dateKey") ?: ""
        if (winId.isNotBlank()) NafsiAlarmStore.recordCompletedTask(context, "$dateKey|$winId")
      }
      "app.nafsi.adhan.TASK_DISMISS" -> {
        val nm = context.getSystemService(Context.NOTIFICATION_SERVICE) as? NotificationManager
        nm?.cancel(intent.getIntExtra("notifId", 44099))
      }
      NafsiAlarmStore.ACTION_TRIGGER -> {
        val svc = Intent(context, NafsiAdhanService::class.java).apply {
          putExtra("title", intent.getStringExtra("title") ?: "حان وقت الصلاة")
          putExtra("body", intent.getStringExtra("body") ?: "حيّ على الصلاة")
          putExtra("soundName", intent.getStringExtra("soundName") ?: "adhan_makkah_haram")
          putExtra("volume", intent.getFloatExtra("volume", NafsiAlarmStore.getDefaultVolume(context)))
        }
        val t = svc.getStringExtra("title") ?: "حان وقت الصلاة"
        val b = svc.getStringExtra("body") ?: "حيّ على الصلاة"
        val sn = svc.getStringExtra("soundName") ?: "adhan_makkah_haram"
        runCatching { ContextCompat.startForegroundService(context, svc) }.onFailure { postFallbackAdhanNotification(context, t, b, sn) }
      }
    }
  }
  private fun postFallbackAdhanNotification(context: Context, title: String, body: String, soundName: String) {
    val nm = context.getSystemService(Context.NOTIFICATION_SERVICE) as? NotificationManager ?: return
    val chId = "nafsi_adhan_fb_" + soundName
    if (Build.VERSION.SDK_INT >= 26) {
      val ch = NotificationChannel(chId, "تنبيه الأذان الاحتياطي", NotificationManager.IMPORTANCE_HIGH)
      val resId = context.resources.getIdentifier(soundName, "raw", context.packageName)
      if (resId != 0) ch.setSound(Uri.parse("android.resource://" + context.packageName + "/raw/" + soundName), AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_ALARM).setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION).build())
      nm.createNotificationChannel(ch)
    }
    nm.notify(44092, NotificationCompat.Builder(context, chId).setSmallIcon(context.applicationInfo.icon).setContentTitle(title).setContentText(body).setCategory(NotificationCompat.CATEGORY_ALARM).setPriority(NotificationCompat.PRIORITY_MAX).setAutoCancel(true).build())
  }
}

class NafsiBootReceiver : BroadcastReceiver() {
  override fun onReceive(context: Context, intent: Intent) {
    val act = intent.action ?: return
    if (act == Intent.ACTION_BOOT_COMPLETED || act == Intent.ACTION_LOCKED_BOOT_COMPLETED ||
      act == Intent.ACTION_MY_PACKAGE_REPLACED || act == Intent.ACTION_TIMEZONE_CHANGED || act == Intent.ACTION_TIME_CHANGED) {
      runCatching { NafsiAlarmStore.rescheduleStored(context) }
    }
  }
}
