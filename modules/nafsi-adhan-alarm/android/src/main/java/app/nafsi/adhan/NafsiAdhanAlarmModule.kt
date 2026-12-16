package app.nafsi.adhan

import android.app.*
import android.content.*
import android.media.AudioManager
import android.net.Uri
import android.os.*
import android.provider.Settings
import androidx.core.app.NotificationCompat
import androidx.core.app.NotificationManagerCompat
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import org.json.JSONObject

class NafsiAdhanAlarmModule : Module() {
  private fun safeContext(): Context? = try {
    appContext.reactContext
  } catch (_: Throwable) {
    null
  }

  override fun definition() = ModuleDefinition {
    Name("NafsiAdhanAlarm")

    AsyncFunction("scheduleAlarms") { itemsJson: String ->
      try {
        val ctx = safeContext() ?: return@AsyncFunction 0
        NafsiAlarmStore.saveAndSchedule(ctx, itemsJson)
      } catch (_: Throwable) {
        0
      }
    }

    AsyncFunction("cancelAllAlarms") {
      try {
        val ctx = safeContext() ?: return@AsyncFunction Unit
        NafsiAlarmStore.cancelAll(ctx)
      } catch (_: Throwable) {}
    }

    AsyncFunction("stopActiveAdhan") {
      try {
        val ctx = safeContext() ?: return@AsyncFunction Unit
        NafsiAdhanService.stopNow(ctx)
      } catch (_: Throwable) {}
    }

    AsyncFunction("triggerTestAlarm") { delaySec: Int, title: String, body: String, soundName: String, _: String? ->
      try {
        val ctx = safeContext() ?: return@AsyncFunction false
        val safeDelay = delaySec.coerceAtLeast(2)
        val am = ctx.getSystemService(Context.ALARM_SERVICE) as? AlarmManager
        val canExact = try {
          Build.VERSION.SDK_INT < 31 || (am?.canScheduleExactAlarms() ?: false)
        } catch (_: Throwable) { false }

        val targetTimeMs = System.currentTimeMillis() + safeDelay * 1000L
        val obj = JSONObject()
          .put("triggerAtMs", targetTimeMs)
          .put("title", title)
          .put("body", body)
          .put("soundName", soundName)
          .put("volume", NafsiAlarmStore.getDefaultVolume(ctx).toDouble())

        if (canExact) {
          val scheduled = try { NafsiAlarmStore.scheduleOne(ctx, 999, obj) } catch (_: Throwable) { false }
          if (scheduled) return@AsyncFunction true
        }

        val appCtx = ctx.applicationContext
        Handler(Looper.getMainLooper()).postDelayed({
          try {
            val svc = Intent(appCtx, NafsiAdhanService::class.java).apply {
              putExtra("title", title)
              putExtra("body", body)
              putExtra("soundName", soundName)
              putExtra("volume", NafsiAlarmStore.getDefaultVolume(appCtx))
            }

            var started = false
            try {
              appCtx.startService(svc)
              started = true
            } catch (_: Throwable) {
              started = false
            }

            if (!started) {
              NafsiAdhanService.postFallbackAdhanNotification(appCtx, title, body, soundName)
            }
          } catch (_: Throwable) {
            try {
              NafsiAdhanService.postFallbackAdhanNotification(appCtx, title, body, soundName)
            } catch (_: Throwable) {}
          }
        }, safeDelay * 1000L)
        true
      } catch (_: Throwable) {
        false
      }
    }

    AsyncFunction("getDiagnostics") {
      try {
        val ctx = safeContext() ?: return@AsyncFunction emptyMap<String, Any>()
        val am = ctx.getSystemService(Context.AUDIO_SERVICE) as? AudioManager
        val nm = ctx.getSystemService(Context.NOTIFICATION_SERVICE) as? NotificationManager
        val pm = ctx.getSystemService(Context.POWER_SERVICE) as? PowerManager
        val alm = ctx.getSystemService(Context.ALARM_SERVICE) as? AlarmManager

        val exactGranted = try {
          Build.VERSION.SDK_INT < 31 || (alm?.canScheduleExactAlarms() ?: false)
        } catch (_: Throwable) { false }

        val fullScreenGranted = try {
          Build.VERSION.SDK_INT < 34 || (nm?.canUseFullScreenIntent() ?: true)
        } catch (_: Throwable) { true }

        val overlayGranted = try {
          Build.VERSION.SDK_INT < 23 || Settings.canDrawOverlays(ctx)
        } catch (_: Throwable) { false }

        val batteryIgnored = try {
          pm?.isIgnoringBatteryOptimizations(ctx.packageName) ?: true
        } catch (_: Throwable) { true }

        val notificationsEnabled = try {
          NotificationManagerCompat.from(ctx).areNotificationsEnabled()
        } catch (_: Throwable) { false }

        mapOf(
          "platform" to "android",
          "notificationsEnabled" to notificationsEnabled,
          "exactAlarmGranted" to exactGranted,
          "batteryOptimizationIgnored" to batteryIgnored,
          "fullScreenIntentGranted" to fullScreenGranted,
          "overlayGranted" to overlayGranted,
          "alarmVolume" to (am?.getStreamVolume(AudioManager.STREAM_ALARM) ?: 1),
          "alarmMaxVolume" to (am?.getStreamMaxVolume(AudioManager.STREAM_ALARM) ?: 1),
          "dndFilter" to (nm?.currentInterruptionFilter ?: 1)
        )
      } catch (_: Throwable) {
        emptyMap<String, Any>()
      }
    }

    AsyncFunction("requestNativeAlarmPermissions") {
      try { true } catch (_: Throwable) { false }
    }

    AsyncFunction("openBatterySettings") {
      try {
        val ctx = safeContext() ?: return@AsyncFunction false
        val i = Intent(Settings.ACTION_REQUEST_IGNORE_BATTERY_OPTIMIZATIONS, Uri.parse("package:${ctx.packageName}"))
          .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
        try {
          ctx.startActivity(i)
          true
        } catch (_: Throwable) {
          try {
            ctx.startActivity(Intent(Settings.ACTION_IGNORE_BATTERY_OPTIMIZATION_SETTINGS).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
            true
          } catch (_: Throwable) {
            false
          }
        }
      } catch (_: Throwable) {
        false
      }
    }

    AsyncFunction("showCountdownBanner") { title: String, body: String, durationSec: Int ->
      try {
        val ctx = safeContext() ?: return@AsyncFunction false
        val nm = ctx.getSystemService(Context.NOTIFICATION_SERVICE) as? NotificationManager ?: return@AsyncFunction false
        val chId = "nafsi_task_chronometer_v1"
        if (Build.VERSION.SDK_INT >= 26) {
          val ch = NotificationChannel(chId, "مؤقت المهام والعبادات التفاعلي", NotificationManager.IMPORTANCE_HIGH).apply {
            lockscreenVisibility = Notification.VISIBILITY_PUBLIC
            enableVibration(true)
          }
          nm.createNotificationChannel(ch)
        }
        val safeSec = durationSec.coerceIn(5, 86400)
        val endMs = System.currentTimeMillis() + safeSec * 1000L
        val donePi = PendingIntent.getBroadcast(
          ctx, 811,
          Intent(ctx, NafsiAlarmReceiver::class.java).setAction("app.nafsi.adhan.TASK_DONE").putExtra("notifId", 44099),
          PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )
        val hidePi = PendingIntent.getBroadcast(
          ctx, 812,
          Intent(ctx, NafsiAlarmReceiver::class.java).setAction("app.nafsi.adhan.TASK_DISMISS").putExtra("notifId", 44099),
          PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )
        val nb = NotificationCompat.Builder(ctx, chId)
          .setSmallIcon(ctx.applicationInfo.icon)
          .setContentTitle(title)
          .setContentText(body)
          .setWhen(endMs)
          .setShowWhen(true)
          .setUsesChronometer(true)
          .setPriority(NotificationCompat.PRIORITY_MAX)
          .setCategory(NotificationCompat.CATEGORY_REMINDER)
          .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
          .setAutoCancel(true)
          .setTimeoutAfter(safeSec * 1000L)
          .addAction(android.R.drawable.checkbox_on_background, "أتممت المهمة ✓", donePi)
          .addAction(android.R.drawable.ic_menu_close_clear_cancel, "إخفاء", hidePi)
        if (Build.VERSION.SDK_INT >= 24) nb.setChronometerCountDown(true)
        nm.notify(44099, nb.build())
        true
      } catch (_: Throwable) {
        false
      }
    }

    AsyncFunction("setDefaultAdhanVolume") { volume: Double ->
      try {
        val ctx = safeContext() ?: return@AsyncFunction false
        NafsiAlarmStore.setDefaultVolume(ctx, volume.toFloat())
        true
      } catch (_: Throwable) {
        false
      }
    }

    AsyncFunction("consumeCompletedTaskIds") {
      try {
        val ctx = safeContext() ?: return@AsyncFunction emptyList<String>()
        NafsiAlarmStore.consumeCompletedTasks(ctx)
      } catch (_: Throwable) {
        emptyList<String>()
      }
    }

    AsyncFunction("showTaskCountdownBanner") { title: String, body: String, durationSec: Int, windowId: String, dateKey: String ->
      try {
        val ctx = safeContext() ?: return@AsyncFunction false
        val nm = ctx.getSystemService(Context.NOTIFICATION_SERVICE) as? NotificationManager ?: return@AsyncFunction false
        val chId = "nafsi_task_chronometer_v1"
        if (Build.VERSION.SDK_INT >= 26) {
          val ch = NotificationChannel(chId, "مؤقت المهام والعبادات التفاعلي", NotificationManager.IMPORTANCE_HIGH).apply {
            lockscreenVisibility = Notification.VISIBILITY_PUBLIC
            enableVibration(true)
          }
          nm.createNotificationChannel(ch)
        }
        val safeSec = durationSec.coerceIn(5, 86400)
        val endMs = System.currentTimeMillis() + safeSec * 1000L
        val donePi = PendingIntent.getBroadcast(
          ctx, 811,
          Intent(ctx, NafsiAlarmReceiver::class.java).setAction("app.nafsi.adhan.TASK_DONE")
            .putExtra("notifId", 44099).putExtra("windowId", windowId).putExtra("dateKey", dateKey),
          PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )
        val hidePi = PendingIntent.getBroadcast(
          ctx, 812,
          Intent(ctx, NafsiAlarmReceiver::class.java).setAction("app.nafsi.adhan.TASK_DISMISS").putExtra("notifId", 44099),
          PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )
        val nb = NotificationCompat.Builder(ctx, chId)
          .setSmallIcon(ctx.applicationInfo.icon)
          .setContentTitle(title)
          .setContentText(body)
          .setWhen(endMs)
          .setShowWhen(true)
          .setUsesChronometer(true)
          .setPriority(NotificationCompat.PRIORITY_MAX)
          .setCategory(NotificationCompat.CATEGORY_REMINDER)
          .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
          .setAutoCancel(true)
          .setTimeoutAfter(safeSec * 1000L)
          .addAction(android.R.drawable.checkbox_on_background, "أتممت المهمة ✓", donePi)
          .addAction(android.R.drawable.ic_menu_close_clear_cancel, "إخفاء", hidePi)
        if (Build.VERSION.SDK_INT >= 24) nb.setChronometerCountDown(true)
        nm.notify(44099, nb.build())
        true
      } catch (_: Throwable) {
        false
      }
    }

    AsyncFunction("openOverlaySettings") {
      try {
        val ctx = safeContext() ?: return@AsyncFunction false
        if (Build.VERSION.SDK_INT < 23) return@AsyncFunction true
        ctx.startActivity(
          Intent(Settings.ACTION_MANAGE_OVERLAY_PERMISSION, Uri.parse("package:${ctx.packageName}"))
            .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
        )
        true
      } catch (_: Throwable) {
        false
      }
    }

    AsyncFunction("openFullScreenSettings") {
      try {
        val ctx = safeContext() ?: return@AsyncFunction false
        if (Build.VERSION.SDK_INT < 34) return@AsyncFunction true
        ctx.startActivity(
          Intent(Settings.ACTION_MANAGE_APP_USE_FULL_SCREEN_INTENT, Uri.parse("package:${ctx.packageName}"))
            .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
        )
        true
      } catch (_: Throwable) {
        false
      }
    }
  }
}