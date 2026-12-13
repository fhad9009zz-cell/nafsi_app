package app.nafsi.adhan

import android.app.NotificationManager
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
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
        ContextCompat.startForegroundService(context, svc)
      }
    }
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
