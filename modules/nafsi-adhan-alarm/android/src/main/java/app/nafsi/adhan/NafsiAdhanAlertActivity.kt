package app.nafsi.adhan
import android.app.Activity
import android.content.*
import android.media.AudioManager
import android.os.*
import android.view.*

class NafsiAdhanAlertActivity : Activity() {
  companion object { @Volatile var isActiveOnScreen: Boolean = false }
  private val closeReceiver = object : BroadcastReceiver() { override fun onReceive(c: Context?, i: Intent?) { finish() } }
  private fun stopAndClose() { NafsiAdhanService.stopNow(this); finish() }
  override fun onCreate(savedInstanceState: Bundle?) {
    super.onCreate(savedInstanceState)
    if (Build.VERSION.SDK_INT >= 27) { setShowWhenLocked(true); setTurnScreenOn(true) }
    @Suppress("DEPRECATION") window.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON or WindowManager.LayoutParams.FLAG_SHOW_WHEN_LOCKED or WindowManager.LayoutParams.FLAG_TURN_SCREEN_ON)
    volumeControlStream = AudioManager.STREAM_ALARM
    val title = intent?.getStringExtra("title") ?: "حان الآن موعد الصلاة"
    val body = intent?.getStringExtra("body") ?: "حيّ على الصلاة — ردد الأذان ثم اسأل الله الوسيلة"
    setContentView(NafsiAdhanAlertViewBuilder.build(this, title, body) { stopAndClose() })
    if (Build.VERSION.SDK_INT >= 33) registerReceiver(closeReceiver, IntentFilter(NafsiAlarmStore.ACTION_CLOSE_UI), Context.RECEIVER_NOT_EXPORTED) else @Suppress("DEPRECATION") registerReceiver(closeReceiver, IntentFilter(NafsiAlarmStore.ACTION_CLOSE_UI))
  }
  override fun onResume() { super.onResume(); isActiveOnScreen = true; NafsiAdhanService.dismissOverlayOnly() }
  override fun onPause() { isActiveOnScreen = false; super.onPause() }
  override fun onDestroy() { isActiveOnScreen = false; runCatching { unregisterReceiver(closeReceiver) }; super.onDestroy() }
}
