package app.nafsi.adhan

import android.app.Activity
import android.content.*
import android.graphics.Color
import android.media.AudioManager
import android.os.*
import android.view.*
import android.widget.*

class NafsiAdhanAlertActivity : Activity() {
  private val closeReceiver = object : BroadcastReceiver() {
    override fun onReceive(context: Context?, intent: Intent?) { finish() }
  }

  override fun onCreate(savedInstanceState: Bundle?) {
    super.onCreate(savedInstanceState)
    if (Build.VERSION.SDK_INT >= 27) { setShowWhenLocked(true); setTurnScreenOn(true) }
    @Suppress("DEPRECATION")
    window.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON or WindowManager.LayoutParams.FLAG_SHOW_WHEN_LOCKED or WindowManager.LayoutParams.FLAG_TURN_SCREEN_ON)
    volumeControlStream = AudioManager.STREAM_ALARM
    val title = intent?.getStringExtra("title") ?: "حان الآن موعد الصلاة"
    val body = intent?.getStringExtra("body") ?: "حيّ على الصلاة — ردد الأذان ثم اسأل الله الوسيلة"

    val root = LinearLayout(this).apply {
      orientation = LinearLayout.VERTICAL; gravity = Gravity.CENTER; setBackgroundColor(Color.parseColor("#0B1412")); setPadding(64, 64, 64, 64)
    }
    root.addView(TextView(this).apply { text = "تطبيق أفق التزكية — الأذان"; setTextColor(Color.parseColor("#D4AF37")); textSize = 15f; gravity = Gravity.CENTER })
    root.addView(TextView(this).apply { text = title; setTextColor(Color.WHITE); textSize = 26f; gravity = Gravity.CENTER; setPadding(0, 28, 0, 16) })
    root.addView(TextView(this).apply { text = body; setTextColor(Color.parseColor("#C7D3CE")); textSize = 15f; gravity = Gravity.CENTER; setPadding(0, 0, 0, 48) })
    root.addView(Button(this).apply {
      text = "إيقاف الأذان"; textSize = 18f; setTextColor(Color.WHITE); setBackgroundColor(Color.parseColor("#2E6F5E")); setPadding(48, 32, 48, 32)
      setOnClickListener { NafsiAdhanService.stopNow(this@NafsiAdhanAlertActivity); finish() }
    })
    root.addView(TextView(this).apply { text = "يمكنك الإيقاف أيضاً بمسح الإشعار أو خفض الصوت"; setTextColor(Color.parseColor("#8FA39B")); textSize = 12f; gravity = Gravity.CENTER; setPadding(0, 28, 0, 0) })
    setContentView(root)
    if (Build.VERSION.SDK_INT >= 33) registerReceiver(closeReceiver, IntentFilter(NafsiAlarmStore.ACTION_CLOSE_UI), Context.RECEIVER_NOT_EXPORTED)
    else @Suppress("DEPRECATION") registerReceiver(closeReceiver, IntentFilter(NafsiAlarmStore.ACTION_CLOSE_UI))
  }

  override fun dispatchKeyEvent(event: KeyEvent): Boolean {
    if (event.action == KeyEvent.ACTION_DOWN && (event.keyCode == KeyEvent.KEYCODE_VOLUME_DOWN || event.keyCode == KeyEvent.KEYCODE_VOLUME_UP || event.keyCode == KeyEvent.KEYCODE_MUTE)) {
      NafsiAdhanService.stopNow(this); finish(); return true
    }
    return super.dispatchKeyEvent(event)
  }

  override fun onDestroy() { runCatching { unregisterReceiver(closeReceiver) }; super.onDestroy() }
}
