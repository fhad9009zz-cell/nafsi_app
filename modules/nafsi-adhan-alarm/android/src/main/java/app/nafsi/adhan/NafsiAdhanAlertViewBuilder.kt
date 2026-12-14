package app.nafsi.adhan

import android.content.Context
import android.graphics.Color
import android.graphics.drawable.GradientDrawable
import android.view.*
import android.widget.*
import kotlin.math.abs

object NafsiAdhanAlertViewBuilder {
  private data class QaItem(val q: String, val opts: List<String>, val ok: Int, val ref: String)
  private val bank = listOf(
    QaItem("ما السورة التي تعدل ثلث القرآن؟", listOf("سورة الإخلاص", "سورة الفلق", "سورة الكوثر"), 0, "صحيح البخاري 5013"),
    QaItem("ما مسافة السفر لقصر الصلاة؟", listOf("نحو 20 كم", "نحو 80 كم فأكثر", "10 كم"), 1, "فتاوى ابن باز 12/263"),
    QaItem("ما علامة الوقف اللازم بالمصحف؟", listOf("ج", "صلى", "مـ"), 2, "مصحف المدينة المنورة"),
    QaItem("من آيات الفطرة في الرد على الملاحدة؟", listOf("أم خلقوا من غير شيء أم هم الخالقون", "لا يوجد دليل", "المصادفة"), 0, "سورة الطور: 35"),
    QaItem("ما حكم صلاة الضحى؟", listOf("تجزئ عن صدقة 360 مفصلاً", "واجبة", "مكروهة"), 0, "صحيح مسلم 720"),
    QaItem("كم ركعة سنة الفجر القبلية؟", listOf("أربع ركعات", "ركعتان خفيفتان", "لا سنة لها"), 1, "صحيح مسلم 725"),
    QaItem("أي سورة تخلو من البسملة في أولها؟", listOf("التوبة", "الأنفال", "الكهف"), 0, "مصحف المدينة المنورة"),
    QaItem("ما أصح ما يقال لمن فزِع من منام يكرهه؟", listOf("يقصه على الناس", "ينفث يساراً 3 ويستعيذ ويتحول ولا يحدّث به", "يكتبه"), 1, "البخاري 6986 ومسلم 2261"),
    QaItem("متى تُقضى سنة الظهر القبلية إذا فاتت؟", listOf("تسقط نهائياً", "بعد الفريضة ثم البعدية", "في العصر"), 1, "فتاوى ابن باز"),
    QaItem("ما القول الحق في نزول الله تعالى ثلث الليل؟", listOf("نزول يليق بجلاله بلا تكييف ولا تمثيل", "مجاز لا حقيقة له", "تكييفه كخلقه"), 0, "عقيدة السلف وفتاوى اللجنة الدائمة")
  )

  private class AlertRootLayout(ctx: Context, private val onClose: () -> Unit) : FrameLayout(ctx) {
    var cardRef: View? = null
    private var downX = 0f; private var downY = 0f; private var swiping = false
    override fun onInterceptTouchEvent(ev: MotionEvent): Boolean {
      when (ev.actionMasked) {
        MotionEvent.ACTION_DOWN -> { downX = ev.rawX; downY = ev.rawY; swiping = false }
        MotionEvent.ACTION_MOVE -> {
          val dx = ev.rawX - downX; val dy = ev.rawY - downY
          if (!swiping && abs(dx) > 28f && abs(dx) > abs(dy) * 1.3f) { swiping = true; return true }
        }
      }
      return super.onInterceptTouchEvent(ev)
    }
    override fun onTouchEvent(ev: MotionEvent): Boolean {
      when (ev.actionMasked) {
        MotionEvent.ACTION_MOVE -> if (swiping) { val dx = ev.rawX - downX; cardRef?.translationX = dx; cardRef?.alpha = (1f - abs(dx) / 680f).coerceIn(0.25f, 1f); return true }
        MotionEvent.ACTION_UP, MotionEvent.ACTION_CANCEL -> if (swiping) {
          if (abs(ev.rawX - downX) > 130f) onClose() else cardRef?.animate()?.translationX(0f)?.alpha(1f)?.setDuration(160)?.start()
          swiping = false; return true
        }
      }
      return super.onTouchEvent(ev)
    }
    override fun dispatchKeyEvent(event: KeyEvent): Boolean {
      if (event.action == KeyEvent.ACTION_DOWN && (event.keyCode == KeyEvent.KEYCODE_VOLUME_DOWN || event.keyCode == KeyEvent.KEYCODE_VOLUME_UP || event.keyCode == KeyEvent.KEYCODE_MUTE || event.keyCode == KeyEvent.KEYCODE_BACK)) {
        onClose(); return true
      }
      return super.dispatchKeyEvent(event)
    }
  }

  fun build(ctx: Context, title: String, body: String, onClose: () -> Unit): View {
    val root = AlertRootLayout(ctx, onClose).apply { setBackgroundColor(Color.parseColor("#E6091411")) }
    val scroll = ScrollView(ctx).apply { isFillViewport = true }
    val wrap = LinearLayout(ctx).apply { orientation = LinearLayout.VERTICAL; gravity = Gravity.CENTER; setPadding(44, 64, 44, 64); setOnClickListener { onClose() } }
    val card = LinearLayout(ctx).apply { orientation = LinearLayout.VERTICAL; gravity = Gravity.CENTER_HORIZONTAL; isClickable = true; isFocusable = true; setPadding(44, 48, 44, 44); background = GradientDrawable().apply { setColor(Color.parseColor("#12231E")); cornerRadius = 48f; setStroke(3, Color.parseColor("#D4AF37")) } }
    root.cardRef = card
    card.addView(TextView(ctx).apply { text = "صحبة القرآن — نداء الصلاة"; setTextColor(Color.parseColor("#D4AF37")); textSize = 14f; gravity = Gravity.CENTER })
    card.addView(TextView(ctx).apply { text = title; setTextColor(Color.WHITE); textSize = 24f; gravity = Gravity.CENTER; setPadding(0, 18, 0, 8) })
    card.addView(TextView(ctx).apply { text = body; setTextColor(Color.parseColor("#C7D3CE")); textSize = 14f; gravity = Gravity.CENTER; setPadding(0, 0, 0, 24) })
    val item = bank[(System.currentTimeMillis() % bank.size).toInt()]
    val qaBox = LinearLayout(ctx).apply { orientation = LinearLayout.VERTICAL; setPadding(28, 24, 28, 24); background = GradientDrawable().apply { setColor(Color.parseColor("#18302A")); cornerRadius = 32f } }
    qaBox.addView(TextView(ctx).apply { text = "سؤال عشوائي: ${item.q}"; setTextColor(Color.WHITE); textSize = 14f; gravity = Gravity.END; setPadding(0, 0, 0, 14) })
    val refTv = TextView(ctx).apply { text = ""; setTextColor(Color.parseColor("#7CD4B5")); textSize = 12f; gravity = Gravity.END; visibility = View.GONE; setPadding(0, 12, 0, 0) }
    val btns = mutableListOf<Button>()
    item.opts.forEachIndexed { i, opt ->
      val b = Button(ctx).apply {
        text = opt; textSize = 13f; setTextColor(Color.WHITE); background = GradientDrawable().apply { setColor(Color.parseColor("#22423A")); cornerRadius = 24f }
        setOnClickListener { btns.forEachIndexed { j, bt -> (bt.background as? GradientDrawable)?.setColor(Color.parseColor(if (j == item.ok) "#2E6F5E" else if (j == i) "#9E473A" else "#22423A")) }; refTv.text = "المرجع: ${item.ref}"; refTv.visibility = View.VISIBLE }
      }
      btns.add(b); qaBox.addView(b, LinearLayout.LayoutParams(LinearLayout.LayoutParams.MATCH_PARENT, LinearLayout.LayoutParams.WRAP_CONTENT).apply { bottomMargin = 12 })
    }
    qaBox.addView(refTv); card.addView(qaBox, LinearLayout.LayoutParams(LinearLayout.LayoutParams.MATCH_PARENT, LinearLayout.LayoutParams.WRAP_CONTENT).apply { bottomMargin = 24 })
    card.addView(Button(ctx).apply { text = "إيقاف الأذان والإغلاق"; textSize = 16f; setTextColor(Color.WHITE); background = GradientDrawable().apply { setColor(Color.parseColor("#2E6F5E")); cornerRadius = 28f }; setPadding(36, 22, 36, 22); setOnClickListener { onClose() } })
    card.addView(TextView(ctx).apply { text = "اسحب يميناً أو يساراً أو اضغط الخلفية للإغلاق السريع"; setTextColor(Color.parseColor("#8FA39B")); textSize = 12f; gravity = Gravity.CENTER; setPadding(0, 18, 0, 0) })
    wrap.addView(card, LinearLayout.LayoutParams(LinearLayout.LayoutParams.MATCH_PARENT, LinearLayout.LayoutParams.WRAP_CONTENT))
    scroll.addView(wrap); root.addView(scroll); return root
  }
}
