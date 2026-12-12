package app.nafsi.adhan

import android.app.AlarmManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.os.Build
import org.json.JSONArray
import org.json.JSONObject

object NafsiAlarmStore {
  private const val PREFS = "nafsi_adhan_alarms_v1"
  private const val KEY_ITEMS = "items_json"
  private const val KEY_DEFAULT_VOL = "default_adhan_vol"
  private const val KEY_DONE_TASKS = "done_task_entries"
  const val ACTION_TRIGGER = "app.nafsi.adhan.ACTION_TRIGGER_ADHAN"
  const val ACTION_STOP = "app.nafsi.adhan.ACTION_STOP_ADHAN"
  const val ACTION_CLOSE_UI = "app.nafsi.adhan.ACTION_CLOSE_UI"

  fun saveAndSchedule(context: Context, itemsJson: String): Int {
    cancelAll(context)
    val arr = JSONArray(itemsJson)
    val kept = JSONArray()
    val now = System.currentTimeMillis()
    var count = 0
    for (i in 0 until arr.length()) {
      val obj = arr.optJSONObject(i) ?: continue
      val triggerAt = obj.optLong("triggerAtMs", 0L)
      if (triggerAt <= now + 2000L) continue
      kept.put(obj)
      if (scheduleOne(context, i + 100, obj)) count++
    }
    context.getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit().putString(KEY_ITEMS, kept.toString()).apply()
    return count
  }

  fun rescheduleStored(context: Context): Int {
    val raw = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE).getString(KEY_ITEMS, "[]") ?: "[]"
    return saveAndSchedule(context, raw)
  }

  fun cancelAll(context: Context) {
    val am = context.getSystemService(Context.ALARM_SERVICE) as? AlarmManager
    val raw = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE).getString(KEY_ITEMS, "[]") ?: "[]"
    val arr = runCatching { JSONArray(raw) }.getOrNull() ?: JSONArray()
    for (i in 0 until arr.length() + 40) {
      val pi = PendingIntent.getBroadcast(
        context, i + 100, Intent(context, NafsiAlarmReceiver::class.java).setAction(ACTION_TRIGGER),
        PendingIntent.FLAG_NO_CREATE or PendingIntent.FLAG_IMMUTABLE
      )
      if (pi != null) { am?.cancel(pi); pi.cancel() }
    }
    context.getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit().remove(KEY_ITEMS).apply()
  }

  fun scheduleOne(context: Context, reqCode: Int, obj: JSONObject): Boolean {
    val am = context.getSystemService(Context.ALARM_SERVICE) as? AlarmManager ?: return false
    val triggerAt = obj.optLong("triggerAtMs", 0L)
    if (triggerAt <= System.currentTimeMillis()) return false
    val intent = Intent(context, NafsiAlarmReceiver::class.java).apply {
      action = ACTION_TRIGGER
      putExtra("title", obj.optString("title", "حان وقت الصلاة"))
      putExtra("body", obj.optString("body", "حيّ على الصلاة — تطبيق أفق التزكية"))
      putExtra("soundName", obj.optString("soundName", "adhan_makkah_haram"))
      putExtra("volume", obj.optDouble("volume", getDefaultVolume(context).toDouble()).toFloat().coerceIn(0.05f, 1.0f))
    }
    val pi = PendingIntent.getBroadcast(context, reqCode, intent, PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
    val showPi = PendingIntent.getActivity(context, reqCode + 9000, Intent(context, NafsiAdhanAlertActivity::class.java), PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
    val canExact = Build.VERSION.SDK_INT < 31 || am.canScheduleExactAlarms()
    if (canExact) am.setAlarmClock(AlarmManager.AlarmClockInfo(triggerAt, showPi), pi)
    else am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, triggerAt, pi)
    return true
  }

  fun setDefaultVolume(context: Context, vol: Float) {
    context.getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit()
      .putFloat(KEY_DEFAULT_VOL, vol.coerceIn(0.05f, 1.0f)).apply()
  }

  fun getDefaultVolume(context: Context): Float {
    return context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
      .getFloat(KEY_DEFAULT_VOL, 1.0f).coerceIn(0.05f, 1.0f)
  }

  fun recordCompletedTask(context: Context, entry: String) {
    if (entry.isBlank()) return
    val sp = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
    val cur = runCatching { JSONArray(sp.getString(KEY_DONE_TASKS, "[]") ?: "[]") }.getOrElse { JSONArray() }
    cur.put(entry)
    sp.edit().putString(KEY_DONE_TASKS, cur.toString()).apply()
  }

  fun consumeCompletedTasks(context: Context): List<String> {
    val sp = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
    val arr = runCatching { JSONArray(sp.getString(KEY_DONE_TASKS, "[]") ?: "[]") }.getOrElse { JSONArray() }
    val list = mutableListOf<String>()
    for (i in 0 until arr.length()) {
      val item = arr.optString(i, "")
      if (item.isNotBlank()) list.add(item)
    }
    sp.edit().remove(KEY_DONE_TASKS).apply()
    return list
  }
}
