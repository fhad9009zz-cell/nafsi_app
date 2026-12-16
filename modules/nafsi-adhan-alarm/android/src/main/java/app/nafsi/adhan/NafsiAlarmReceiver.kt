package app.nafsi.adhan

import android.app.NotificationManager
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent

class NafsiAlarmReceiver : BroadcastReceiver() {
  override fun onReceive(context: Context, intent: Intent) {
    try {
      when (intent.action) {
        NafsiAlarmStore.ACTION_STOP -> {
          try { NafsiAdhanService.stopNow(context) } catch (_: Throwable) {}
        }
        "app.nafsi.adhan.TASK_DONE" -> {
          try {
            val nm = context.getSystemService(Context.NOTIFICATION_SERVICE) as? NotificationManager
            nm?.cancel(intent.getIntExtra("notifId", 44099))
            val winId = intent.getStringExtra("windowId") ?: ""
            val dateKey = intent.getStringExtra("dateKey") ?: ""
            if (winId.isNotBlank()) NafsiAlarmStore.recordCompletedTask(context, "$dateKey|$winId")
          } catch (_: Throwable) {}
        }
        "app.nafsi.adhan.TASK_DISMISS" -> {
          try {
            val nm = context.getSystemService(Context.NOTIFICATION_SERVICE) as? NotificationManager
            nm?.cancel(intent.getIntExtra("notifId", 44099))
          } catch (_: Throwable) {}
        }
        NafsiAlarmStore.ACTION_TRIGGER -> {
          val title = intent.getStringExtra("title") ?: "حان وقت الصلاة"
          val body = intent.getStringExtra("body") ?: "حيّ على الصلاة"
          val soundName = intent.getStringExtra("soundName") ?: "adhan_makkah_haram"
          val volume = intent.getFloatExtra("volume", NafsiAlarmStore.getDefaultVolume(context))

          val svc = Intent(context, NafsiAdhanService::class.java).apply {
            putExtra("title", title)
            putExtra("body", body)
            putExtra("soundName", soundName)
            putExtra("volume", volume)
          }

          var started = false
          try {
            context.startService(svc)
            started = true
          } catch (_: Throwable) {
            started = false
          }

          if (!started) {
            NafsiAdhanService.postFallbackAdhanNotification(context, title, body, soundName)
          }
        }
      }
    } catch (_: Throwable) {}
  }
}

class NafsiBootReceiver : BroadcastReceiver() {
  override fun onReceive(context: Context, intent: Intent) {
    try {
      val act = intent.action ?: return
      if (act == Intent.ACTION_BOOT_COMPLETED ||
        act == Intent.ACTION_LOCKED_BOOT_COMPLETED ||
        act == Intent.ACTION_MY_PACKAGE_REPLACED ||
        act == Intent.ACTION_TIMEZONE_CHANGED ||
        act == Intent.ACTION_TIME_CHANGED) {
        NafsiAlarmStore.rescheduleStored(context)
      }
    } catch (_: Throwable) {}
  }
}