package app.nafsi.adhan
import android.app.Activity
import android.content.*
import android.graphics.Color
import android.graphics.drawable.GradientDrawable
import android.media.AudioManager
import android.os.*
import android.view.*
import android.widget.*
import kotlin.math.abs

class NafsiAdhanAlertActivity : Activity() {
  private val closeReceiver = object : BroadcastReceiver() { override fun onReceive(c: Context?, i: Intent?) { finish() } }
  private data class QaItem(val q: String, val opts: List<String>, val ok: Int, val ref: String)
  private val bank = listOf(
    QaItem("ما السورة التي تعدل ثلث القرآن؟", listOf("سورة الإخلاص", "سورة الفلق", "سورة الكوثر"), 0, "صحيح البخاري 5013"),
    QaItem("ما مسافة السفر لقصر الصلاة؟", listOf("نحو 20 كم", "نحو 80 كم فأكثر", "10 كم"), 1, "فتاوى ابن باز 12/263"),
    QaItem("ما علامة الوقف اللازم بالمصحف؟", listOf("ج", "صلى", "مـ"), 2, "مصحف المدينة المنورة"),
    QaItem("من آيات الفطرة في الرد على الملاحدة؟", listOf("أم خلقوا من غير شيء أم هم الخالقون", "لا يوجد دليل", "المصادفة"), 0, "سورة الطور: 35"),
    QaItem("ما الحكمة في محو (رسول الله) يوم الحديبية؟", listOf("الخوف", "تغليب المصلحة العظمى للصلح", "الشك"), 1, "صحيح البخاري 2698"),
    QaItem("ما حكم صلاة الضحى؟", listOf("تجزئ عن صدقة 360 مفصلاً", "واجبة", "مكروهة"), 0, "صحيح مسلم 720"),
    QaItem("كم ركعة سنة الفجر القبلية؟", listOf("أربع ركعات", "ركعتان خفيفتان", "لا سنة لها"), 1, "صحيح مسلم 725"),
    QaItem("أي سورة تخلو من البسملة في أولها؟", listOf("التوبة", "الأنفال", "الكهف"), 0, "مصحف المدينة المنورة"),
    QaItem("ماذا يقول من دخل السوق؟", listOf("لا إله إلا الله وحده لا شريك له...", "سبحان الله 3 فقط", "لا ذكر خاص"), 0, "الترمذي 3428"),
    QaItem("ما أصح ما يقال لمن فزِع من منام يكرهه؟", listOf("يقصه على الناس", "ينفث يساراً 3 ويستعيذ ويتحول ولا يحدّث به", "يكتبه"), 1, "البخاري 6986 ومسلم 2261"),
    QaItem("متى تُقضى سنة الظهر القبلية إذا فاتت؟", listOf("تسقط نهائياً", "بعد الفريضة ثم البعدية", "في العصر"), 1, "فتاوى ابن باز"),
    QaItem("ما القول الحق في نزول الله تعالى ثلث الليل؟", listOf("نزول يليق بجلاله بلا تكييف ولا تمثيل", "مجاز لا حقيقة له", "تكييفه كخلقه"), 0, "عقيدة السلف وفتاوى اللجنة الدائمة")
  )
  private var downX = 0f
  private var downY = 0f
  private var swiping = false
  private var cardViewRef: View? = null
  private fun stopAndClose() { NafsiAdhanService.stopNow(this); finish() }
  override fun onCreate(savedInstanceState: Bundle?) {
    super.onCreate(savedInstanceState)
    if (Build.VERSION.SDK_INT >= 27) { setShowWhenLocked(true); setTurnScreenOn(true) }
    @Suppress("DEPRECATION") window.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON or WindowManager.LayoutParams.FLAG_SHOW_WHEN_LOCKED or WindowManager.LayoutParams.FLAG_TURN_SCREEN_ON)
    volumeControlStream = AudioManager.STREAM_ALARM
    val title = intent?.getStringExtra("title") ?: "حان الآن موعد الصلاة"
    val body = intent?.getStringExtra("body") ?: "حيّ على الصلاة — ردد الأذان ثم اسأل الله الوسيلة"
    val root = LinearLayout(this).apply { orientation = LinearLayout.VERTICAL; gravity = Gravity.CENTER; setBackgroundColor(Color.parseColor("#091411")); setPadding(44, 44, 44, 44); setOnClickListener { stopAndClose() } }
    val card = LinearLayout(this).apply { orientation = LinearLayout.VERTICAL; gravity = Gravity.CENTER_HORIZONTAL; setPadding(44, 48, 44, 44); background = GradientDrawable().apply { setColor(Color.parseColor("#12231E")); cornerRadius = 48f; setStroke(3, Color.parseColor("#D4AF37")) } }
    cardViewRef = card
    card.addView(TextView(this).apply { text = "أفق التزكية — نداء الصلاة"; setTextColor(Color.parseColor("#D4AF37")); textSize = 14f; gravity = Gravity.CENTER })
    card.addView(TextView(this).apply { text = title; setTextColor(Color.WHITE); textSize = 24f; gravity = Gravity.CENTER; setPadding(0, 18, 0, 8) })
    card.addView(TextView(this).apply { text = body; setTextColor(Color.parseColor("#C7D3CE")); textSize = 14f; gravity = Gravity.CENTER; setPadding(0, 0, 0, 24) })
    val item = bank[(System.currentTimeMillis() % bank.size).toInt()]
    val qaBox = LinearLayout(this).apply { orientation = LinearLayout.VERTICAL; setPadding(28, 24, 28, 24); background = GradientDrawable().apply { setColor(Color.parseColor("#18302A")); cornerRadius = 32f } }
    qaBox.addView(TextView(this).apply { text = "سؤال عشوائي: ${item.q}"; setTextColor(Color.WHITE); textSize = 14f; gravity = Gravity.END; setPadding(0, 0, 0, 14) })
    val refTv = TextView(this).apply { text = ""; setTextColor(Color.parseColor("#7CD4B5")); textSize = 12f; gravity = Gravity.END; visibility = View.GONE; setPadding(0, 12, 0, 0) }
    val btns = mutableListOf<Button>()
    item.opts.forEachIndexed { i, opt -> val b = Button(this).apply { text = opt; textSize = 13f; setTextColor(Color.WHITE); background = GradientDrawable().apply { setColor(Color.parseColor("#22423A")); cornerRadius = 24f }; setOnClickListener { btns.forEachIndexed { j, bt -> (bt.background as? GradientDrawable)?.setColor(Color.parseColor(if (j == item.ok) "#2E6F5E" else if (j == i) "#9E473A" else "#22423A")) }; refTv.text = "المرجع: ${item.ref}"; refTv.visibility = View.VISIBLE } }; btns.add(b); qaBox.addView(b, LinearLayout.LayoutParams(LinearLayout.LayoutParams.MATCH_PARENT, LinearLayout.LayoutParams.WRAP_CONTENT).apply { bottomMargin = 12 }) }
    qaBox.addView(refTv); card.addView(qaBox, LinearLayout.LayoutParams(LinearLayout.LayoutParams.MATCH_PARENT, LinearLayout.LayoutParams.WRAP_CONTENT).apply { bottomMargin = 24 })
    card.addView(Button(this).apply { text = "إيقاف الأذان والإغلاق"; textSize = 16f; setTextColor(Color.WHITE); background = GradientDrawable().apply { setColor(Color.parseColor("#2E6F5E")); cornerRadius = 28f }; setPadding(36, 22, 36, 22); setOnClickListener { stopAndClose() } })
    card.addView(TextView(this).apply { text = "اسحب يميناً أو يساراً أو اضغط الخلفية للإغلاق السريع"; setTextColor(Color.parseColor("#8FA39B")); textSize = 12f; gravity = Gravity.CENTER; setPadding(0, 18, 0, 0) })
    root.addView(card, LinearLayout.LayoutParams(LinearLayout.LayoutParams.MATCH_PARENT, LinearLayout.LayoutParams.WRAP_CONTENT)); setContentView(root)
    if (Build.VERSION.SDK_INT >= 33) registerReceiver(closeReceiver, IntentFilter(NafsiAlarmStore.ACTION_CLOSE_UI), Context.RECEIVER_NOT_EXPORTED) else @Suppress("DEPRECATION") registerReceiver(closeReceiver, IntentFilter(NafsiAlarmStore.ACTION_CLOSE_UI))
  }
  override fun dispatchTouchEvent(ev: MotionEvent): Boolean {
    when (ev.actionMasked) {
      MotionEvent.ACTION_DOWN -> { downX = ev.rawX; downY = ev.rawY; swiping = false }
      MotionEvent.ACTION_MOVE -> {
        val dx = ev.rawX - downX; val dy = ev.rawY - downY
        if (!swiping && abs(dx) > 28f && abs(dx) > abs(dy) * 1.3f) swiping = true
        if (swiping) { cardViewRef?.translationX = dx; cardViewRef?.alpha = (1f - abs(dx) / 680f).coerceIn(0.25f, 1f); return true }
      }
      MotionEvent.ACTION_UP, MotionEvent.ACTION_CANCEL -> {
        if (swiping) {
          val dx = ev.rawX - downX
          if (abs(dx) > 130f) stopAndClose()
          else cardViewRef?.animate()?.translationX(0f)?.alpha(1f)?.setDuration(160)?.start()
          swiping = false
          return true
        }
      }
    }
    return super.dispatchTouchEvent(ev)
  }
  override fun dispatchKeyEvent(event: KeyEvent): Boolean { if (event.action == KeyEvent.ACTION_DOWN && (event.keyCode == KeyEvent.KEYCODE_VOLUME_DOWN || event.keyCode == KeyEvent.KEYCODE_VOLUME_UP || event.keyCode == KeyEvent.KEYCODE_MUTE)) { stopAndClose(); return true }; return super.dispatchKeyEvent(event) }
  override fun onDestroy() { runCatching { unregisterReceiver(closeReceiver) }; super.onDestroy() }
}
