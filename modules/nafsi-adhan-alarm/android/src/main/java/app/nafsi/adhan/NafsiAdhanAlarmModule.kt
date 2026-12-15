package app.nafsi.adhan

import android.app.*
import android.content.*
import android.media.AudioManager
import android.net.Uri
import android.os.*
import android.provider.Settings
import androidx.core.content.ContextCompat
import androidx.core.app.NotificationCompat
import androidx.core.app.NotificationManagerCompat
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import org.json.JSONObject

class NafsiAdhanAlarmModule : Module() {
  private val ctx: Context get() = requireNotNull(appContext.reactContext)

  override fun definition() = ModuleDefinition {
    Name("NafsiAdhanAlarm")

    AsyncFunction("scheduleAlarms") { itemsJson: String ->
      NafsiAlarmStore.saveAndSchedule(ctx, itemsJson)
    }

    AsyncFunction("cancelAllAlarms") {
      NafsiAlarmStore.cancelAll(ctx)
    }

    AsyncFunction("stopActiveAdhan") {
      NafsiAdhanService.stopNow(ctx)
    }

    AsyncFunction("triggerTestAlarm") { delaySec: Int, title: String, body: String, soundName: String, _: String? ->
      val safeDelay = delaySec.coerceAtLeast(2)
      val am = ctx.getSystemService(Context.ALARM_SERVICE) as? AlarmManager
      val canExact = Build.VERSION.SDK_INT < 31 || (am?.canScheduleExactAlarms() ?: false)

      val targetTimeMs = System.currentTimeMillis() + safeDelay * 1000L
      val obj = JSONObject()
        .put("triggerAtMs", targetTimeMs)
        .put("title", title)
        .put("body", body)
        .put("soundName", soundName)
        .put("volume", NafsiAlarmStore.getDefaultVolume(ctx).toDouble())

      if (canExact) {
        val scheduled = runCatching { NafsiAlarmStore.scheduleOne(ctx, 999, obj) }.getOrDefault(false)
        if (scheduled) return@AsyncFunction true
      }

      // إذا لم يتوفر إذن المنبه الدقيق أو فشلت الجدولة، نستخدم مؤقتاً آمناً مع معالجة قيود أندرويد 14/15/16
      val appCtx = ctx.applicationContext
      Handler(Looper.getMainLooper()).postDelayed({
        val svc = Intent(appCtx, NafsiAdhanService::class.java).apply {
          putExtra("title", title)
          putExtra("body", body)
          putExtra("soundName", soundName)
          putExtra("volume", NafsiAlarmStore.getDefaultVolume(appCtx))
        }

        var started = false
        // محاولة بدء خدمة الواجهة الأمامية مع حماية كاملة من استثناءات الخلفية
        try {
          ContextCompat.startForegroundService(appCtx, svc)
          started = true
        } catch (e: Throwable) {
          started = false
        }

        // في حال رفض النظام تشغيل الخدمة، يتم اللجوء للإشعار الصوتي الاحتياطي فوراً دون إغلاق التطبيق
        if (!started) {
          NafsiAdhanService.postFallbackAdhanNotification(appCtx, title, body, soundName)
        }
      }, safeDelay * 1000L)
      true
    }

    AsyncFunction("getDiagnostics") {
      val am = ctx.getSystemService(Context.AUDIO_SERVICE) as? AudioManager
      val nm = ctx.getSystemService(Context.NOTIFICATION_SERVICE) as? NotificationManager
      val pm = ctx.getSystemService(Context.POWER_SERVICE) as? PowerManager
      val alm = ctx.getSystemService(Context.ALARM_SERVICE) as? AlarmManager

      val exactGranted = runCatching {
        Build.VERSION.SDK_INT < 31 || (alm?.canScheduleExactAlarms() ?: false)
      }.getOrDefault(false)

      val fullScreenGranted = runCatching {
        Build.VERSION.SDK_INT < 34 || (nm?.canUseFullScreenIntent() ?: true)
      }.getOrDefault(true)

      val overlayGranted = runCatching {
        Build.VERSION.SDK_INT < 23 || Settings.canDrawOverlays(ctx)
      }.getOrDefault(false)

      val batteryIgnored = runCatching {
        pm?.isIgnoringBatteryOptimizations(ctx.packageName) ?: true
      }.getOrDefault(true)

      mapOf(
        "platform" to "android",
        "notificationsEnabled" to NotificationManagerCompat.from(ctx).areNotificationsEnabled(),
        "exactAlarmGranted" to exactGranted,
        "batteryOptimizationIgnored" to batteryIgnored,
        "fullScreenIntentGranted" to fullScreenGranted,
        "overlayGranted" to overlayGranted,
        "alarmVolume" to (am?.getStreamVolume(AudioManager.STREAM_ALARM) ?: 1),
        "alarmMaxVolume" to (am?.getStreamMaxVolume(AudioManager.STREAM_ALARM) ?: 1),
        "dndFilter" to (nm?.currentInterruptionFilter ?: 1)
      )
    }

    AsyncFunction("requestNativeAlarmPermissions") { true }

    AsyncFunction("openBatterySettings") {
      val i = Intent(Settings.ACTION_REQUEST_IGNORE_BATTERY_OPTIMIZATIONS, Uri.parse("package:${ctx.packageName}"))
        .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
      runCatching { ctx.startActivity(i); true }.getOrElse {
        runCatching {
          ctx.startActivity(Intent(Settings.ACTION_IGNORE_BATTERY_OPTIMIZATION_SETTINGS).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
          true
        }.getOrDefault(false)
      }
    }

    AsyncFunction("showCountdownBanner") { title: String, body: String, durationSec: Int ->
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
    }

    AsyncFunction("setDefaultAdhanVolume") { volume: Double ->
      NafsiAlarmStore.setDefaultVolume(ctx, volume.toFloat())
      true
    }

    AsyncFunction("consumeCompletedTaskIds") {
      NafsiAlarmStore.consumeCompletedTasks(ctx)
    }

    AsyncFunction("showTaskCountdownBanner") { title: String, body: String, durationSec: Int, windowId: String, dateKey: String ->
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
    }

    AsyncFunction("openOverlaySettings") {
      if (Build.VERSION.SDK_INT < 23) return@AsyncFunction true
      runCatching {
        ctx.startActivity(
          Intent(Settings.ACTION_MANAGE_OVERLAY_PERMISSION, Uri.parse("package:${ctx.packageName}"))
            .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
        )
        true
      }.getOrDefault(false)
    }

    AsyncFunction("openFullScreenSettings") {
      if (Build.VERSION.SDK_INT < 34) return@AsyncFunction true
      runCatching {
        ctx.startActivity(
          Intent(Settings.ACTION_MANAGE_APP_USE_FULL_SCREEN_INTENT, Uri.parse("package:${ctx.packageName}"))
            .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
        )
        true
      }.getOrDefault(false)
    }
  }
}