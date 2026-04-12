package com.github.guillermo100472109.fakeide

import com.intellij.openapi.Disposable
import com.intellij.openapi.application.ApplicationManager
import com.intellij.openapi.project.Project
import com.intellij.openapi.wm.ToolWindow
import com.intellij.openapi.wm.ToolWindowFactory
import com.intellij.ui.JBColor
import com.intellij.ui.components.JBPanel
import com.intellij.ui.components.JBScrollPane
import com.intellij.ui.content.ContentFactory
import com.intellij.util.ui.JBUI
import org.json.JSONArray
import org.json.JSONObject
import java.awt.*
import java.awt.event.MouseAdapter
import java.awt.event.MouseEvent
import java.awt.geom.RoundRectangle2D
import java.net.HttpURLConnection
import java.net.URL
import java.text.SimpleDateFormat
import java.util.Date
import java.util.LinkedHashSet
import java.util.Locale
import javax.swing.BorderFactory
import javax.swing.BoxLayout
import javax.swing.JButton
import javax.swing.JComponent
import javax.swing.JLabel
import javax.swing.JPanel
import javax.swing.JSeparator
import javax.swing.JTextArea
import javax.swing.ScrollPaneConstants
import javax.swing.SwingConstants
import javax.swing.SwingUtilities
import javax.swing.Timer
import javax.swing.border.EmptyBorder

// ── Paleta ───────────────────────────────────────────────────────────────────
private val C_BG      = JBColor(Color(0x0E0E10), Color(0x0E0E10))
private val C_SURFACE = JBColor(Color(0x18181B), Color(0x18181B))
private val C_BORDER  = JBColor(Color(0x2A2A30), Color(0x2A2A30))
private val C_TEXT    = JBColor(Color(0xEFEFF1), Color(0xEFEFF1))
private val C_MUTED   = JBColor(Color(0x6B6B7A), Color(0x6B6B7A))
private val C_TWITCH  = JBColor(Color(0x9147FF), Color(0x9147FF))
private val C_GREEN   = JBColor(Color(0x00D4AA), Color(0x00D4AA))

private val ROLE_COLORS = mapOf(
    "jefe"               to Color(0xF5A623),
    "madre"              to Color(0xC084FC),
    "hater"              to Color(0xFF4444),
    "listillo"           to Color(0x00BCD4),
    "detector_de_fallos" to Color(0xFF9800),
    "noob"               to Color(0x8BC34A),
    "caotico"            to Color(0xE91E63),
    "system"             to Color(0x607D8B),
)

private val EVENT_COLORS = mapOf(
    "coding" to Color(0x00D4AA),
    "run"    to Color(0xF5A623),
    "error"  to Color(0xFF4444),
    "idle"   to Color(0x9B9B9B),
)

private const val BACKEND_URL = "http://localhost:3000"
private const val POLL_MS     = 1500L

// ── Factory ───────────────────────────────────────────────────────────────────
class StreamerToolWindowFactory : ToolWindowFactory {
    override fun createToolWindowContent(project: Project, toolWindow: ToolWindow) {
        val panel   = StreamerPanel()
        val content = ContentFactory.getInstance().createContent(panel, "", false)
        content.setDisposer(panel)
        toolWindow.contentManager.addContent(content)
    }
}

// ── Panel raíz ────────────────────────────────────────────────────────────────
private class StreamerPanel : JBPanel<StreamerPanel>(BorderLayout()), Disposable {

    private var streaming     = false
    private var lastEventType: String? = null

    private val statusDot   = StatusDot()
    private val statusLabel = mkLabel("APAGADO", C_MUTED, 10f, Font.BOLD)
    private val streamBtn   = StreamButton()
    private val chatBox     = ChatBox()

    private var pollTimer: Timer? = null
    private val seenIds = LinkedHashSet<String>()

    init {
        background = C_BG
        border     = EmptyBorder(0, 0, 0, 0)
        add(buildHeader(), BorderLayout.NORTH)
        add(chatBox,       BorderLayout.CENTER)
        streamBtn.addActionListener { toggleStream() }
        applyState()
    }

    // ── Cabecera ──────────────────────────────────────────────────────────────
    private fun buildHeader(): JPanel {
        val left = JPanel(FlowLayout(FlowLayout.LEFT, 6, 0)).apply {
            isOpaque = false
            add(mkLabel("⚡", C_TWITCH, 15f, Font.BOLD))
            add(mkLabel("FakeIDE", C_TWITCH, 12f, Font.BOLD))
            add(statusDot)
            add(statusLabel)
        }
        return JPanel(BorderLayout()).apply {
            background = C_SURFACE
            border = BorderFactory.createCompoundBorder(
                BorderFactory.createMatteBorder(0, 0, 1, 0, C_BORDER),
                JBUI.Borders.empty(7, 10)
            )
            add(left,      BorderLayout.CENTER)
            add(streamBtn, BorderLayout.EAST)
        }
    }

    // ── Toggle ────────────────────────────────────────────────────────────────
    private fun toggleStream() {
        streamBtn.isEnabled = false
        statusLabel.text    = if (!streaming) "Arrancando..." else "Deteniendo..."

        ApplicationManager.getApplication().executeOnPooledThread {
            if (!streaming) {
                StreamManager.start {
                    SwingUtilities.invokeLater {
                        streaming = true
                        applyState()
                        streamBtn.isEnabled = true
                        startPolling()
                    }
                }
            } else {
                StreamManager.stop {
                    SwingUtilities.invokeLater {
                        streaming = false
                        applyState()
                        streamBtn.isEnabled = true
                        stopPolling()
                    }
                }
            }
        }
    }

    // ── Estado visual ─────────────────────────────────────────────────────────
    private fun applyState() {
        if (streaming) {
            statusDot.setColor(C_GREEN); statusDot.animating = true
            statusLabel.text       = "EN DIRECTO"
            statusLabel.foreground = C_GREEN
            streamBtn.setStreaming(true)
        } else {
            statusDot.setColor(C_MUTED); statusDot.animating = false
            statusLabel.text       = "APAGADO"
            statusLabel.foreground = C_MUTED
            streamBtn.setStreaming(false)
            chatBox.setOffline()
        }
    }

    // ── Polling ───────────────────────────────────────────────────────────────
    private fun startPolling() {
        seenIds.clear()
        ApplicationManager.getApplication().executeOnPooledThread { fetchAndRender() }
        pollTimer = Timer(POLL_MS.toInt(), null).also { t ->
            t.addActionListener {
                ApplicationManager.getApplication().executeOnPooledThread { fetchAndRender() }
            }
            t.start()
        }
    }

    private fun stopPolling() { pollTimer?.stop(); pollTimer = null }

    private fun fetchAndRender() {
        try {
            val chatJson  = httpGet("$BACKEND_URL/history/chat?limit=40")
            val stateJson = httpGet("$BACKEND_URL/state")

            val messages = JSONObject(chatJson).getJSONArray("messages")
            val state    = JSONObject(stateJson).getJSONObject("state")
            lastEventType = if (state.isNull("lastEventType")) null
            else state.getString("lastEventType")

            SwingUtilities.invokeLater { ingest(messages) }
        } catch (_: Exception) { /* backend offline, no hacer nada */ }
    }

    private fun ingest(arr: JSONArray) {
        val fresh = mutableListOf<ChatMsg>()
        for (i in 0 until arr.length()) {
            val o  = arr.getJSONObject(i)
            val id = o.optString("id", "")
            if (id.isNotEmpty() && seenIds.contains(id)) continue
            if (id.isNotEmpty()) {
                seenIds.add(id)
                if (seenIds.size > 300) seenIds.iterator().also { it.next(); it.remove() }
            }
            fresh.add(ChatMsg(
                author    = o.optString("author", "?"),
                text      = o.optString("text",   ""),
                role      = o.optString("role",   ""),
                timestamp = o.optLong("timestamp", 0L),
                eventType = lastEventType,
            ))
        }
        if (fresh.isNotEmpty()) chatBox.push(fresh.reversed())
    }

    private fun httpGet(url: String): String {
        val conn = URL(url).openConnection() as HttpURLConnection
        conn.connectTimeout = 2000; conn.readTimeout = 2000
        return conn.inputStream.bufferedReader().readText()
    }

    override fun dispose() { stopPolling(); statusDot.dispose() }
}

// ── Modelo ────────────────────────────────────────────────────────────────────
private data class ChatMsg(
    val author: String, val text: String, val role: String,
    val timestamp: Long, val eventType: String?,
)

// ── ChatBox ───────────────────────────────────────────────────────────────────
private class ChatBox : JPanel(BorderLayout()) {

    private val listPanel = JPanel().apply {
        layout    = BoxLayout(this, BoxLayout.Y_AXIS)
        background = C_BG
        border    = JBUI.Borders.empty(6, 8)
    }

    private val scroll = JBScrollPane(listPanel).apply {
        border            = null
        verticalScrollBar.unitIncrement = 14
        horizontalScrollBarPolicy       = ScrollPaneConstants.HORIZONTAL_SCROLLBAR_NEVER
        background        = C_BG
        viewport.background = C_BG
    }

    private val emptyLabel = mkLabel(
        "El chat aparecerá cuando el stream esté activo",
        C_MUTED, 11f, Font.PLAIN
    ).apply {
        horizontalAlignment = SwingConstants.CENTER
        border = JBUI.Borders.empty(32, 16)
    }

    init {
        background = C_BG
        add(emptyLabel, BorderLayout.CENTER)
    }

    fun setOffline() {
        removeAll(); listPanel.removeAll()
        add(emptyLabel, BorderLayout.CENTER)
        revalidate(); repaint()
    }

    fun push(msgs: List<ChatMsg>) {
        if (msgs.isEmpty()) return
        if (components.contains(emptyLabel)) { remove(emptyLabel); add(scroll, BorderLayout.CENTER) }

        msgs.forEach { listPanel.add(MsgRow(it), 0) }
        while (listPanel.componentCount > 80) listPanel.remove(listPanel.componentCount - 1)

        listPanel.revalidate(); listPanel.repaint()
        SwingUtilities.invokeLater { scroll.verticalScrollBar.value = 0 }
    }
}

// ── Fila de mensaje ───────────────────────────────────────────────────────────
private class MsgRow(msg: ChatMsg) : JPanel(BorderLayout()) {

    init {
        isOpaque     = false
        maximumSize  = Dimension(Int.MAX_VALUE, Int.MAX_VALUE)

        val roleColor  = ROLE_COLORS[msg.role]
        val eventColor = EVENT_COLORS[msg.eventType]
        val nameColor  = roleColor ?: eventColor ?: Color(0x9147FF)
        val emoji      = roleEmoji(msg.role)

        // Cabecera
        val header = JPanel(FlowLayout(FlowLayout.LEFT, 4, 0)).apply {
            isOpaque = false
            if (emoji != null) add(mkLabel(emoji, roleColor ?: C_MUTED, 10f, Font.PLAIN))
            add(mkLabel(msg.author, nameColor, 11f, Font.BOLD))
            if (msg.timestamp > 0L) {
                val ms   = if (msg.timestamp > 9_999_999_999L) msg.timestamp else msg.timestamp * 1000L
                val time = SimpleDateFormat("HH:mm", Locale.getDefault()).format(Date(ms))
                add(mkLabel(time, C_MUTED, 10f, Font.PLAIN))
            }
        }

        // Texto
        val textArea = JTextArea(msg.text).apply {
            isEditable    = false; isOpaque = false
            lineWrap      = true;  wrapStyleWord = true
            isFocusable   = false
            foreground    = C_TEXT
            font          = Font(Font.SANS_SERIF, Font.PLAIN, 12)
            border        = JBUI.Borders.emptyLeft(if (emoji != null) 14 else 0)
        }

        val body = JPanel(BorderLayout()).apply {
            isOpaque = false
            add(header,   BorderLayout.NORTH)
            add(textArea, BorderLayout.CENTER)
        }

        // Borde izquierdo de color por evento
        border = if (eventColor != null)
            BorderFactory.createCompoundBorder(
                BorderFactory.createMatteBorder(0, 3, 0, 0, eventColor),
                JBUI.Borders.empty(4, 7, 4, 4)
            )
        else JBUI.Borders.empty(4, 4)

        add(body, BorderLayout.CENTER)

        // Separador sutil
        add(JSeparator().apply {
            foreground = Color(0x2A2A30); background = C_BG
        }, BorderLayout.SOUTH)
    }

    private fun roleEmoji(role: String?) = when (role) {
        "jefe" -> "👔"; "madre" -> "💜"; "hater" -> "💀"
        "listillo" -> "🤓"; "detector_de_fallos" -> "🐛"
        "noob" -> "🐣"; "caotico" -> "🌀"; "system" -> "⚙"
        else -> null
    }
}

// ── Botón compacto ────────────────────────────────────────────────────────────
private class StreamButton : JButton() {

    private var on = false; private var hovered = false

    init {
        preferredSize       = Dimension(140, 28)
        isFocusPainted      = false; isBorderPainted = false; isContentAreaFilled = false
        cursor = Cursor.getPredefinedCursor(Cursor.HAND_CURSOR)
        font   = Font(Font.MONOSPACED, Font.BOLD, 11)
        addMouseListener(object : MouseAdapter() {
            override fun mouseEntered(e: MouseEvent) { hovered = true;  repaint() }
            override fun mouseExited(e: MouseEvent)  { hovered = false; repaint() }
        })
        setStreaming(false)
    }

    fun setStreaming(v: Boolean) { on = v; text = if (v) "⏹  PARAR" else "▶  INICIAR"; repaint() }

    override fun paintComponent(g: Graphics) {
        val g2 = g.create() as Graphics2D
        g2.setRenderingHint(RenderingHints.KEY_ANTIALIASING, RenderingHints.VALUE_ANTIALIAS_ON)
        val w = width.toFloat(); val h = height.toFloat(); val arc = 7f
        g2.color = when {
            !isEnabled -> Color(0x1F1F23)
            on         -> if (hovered) Color(0xCC3333) else Color(0xFF4444)
            else       -> if (hovered) Color(0x7B2FE0) else Color(0x9147FF)
        }
        g2.fill(RoundRectangle2D.Float(0f, 0f, w, h, arc, arc))
        g2.color = Color(255, 255, 255, 15)
        g2.draw(RoundRectangle2D.Float(0.5f, 0.5f, w - 1f, h - 1f, arc, arc))
        g2.color = if (isEnabled) Color(0xEFEFF1) else Color(0x6B6B7A)
        g2.font  = font
        val fm = g2.fontMetrics
        g2.drawString(text, ((w - fm.stringWidth(text)) / 2).toInt(),
            ((h - fm.height) / 2 + fm.ascent).toInt())
        g2.dispose()
    }
}

// ── Dot animado ───────────────────────────────────────────────────────────────
private class StatusDot : JComponent(), Disposable {

    private var dotColor: Color = Color(0x6B6B7A)
    var animating = false
        set(value) { field = value; if (value) startPulse() else stopPulse() }

    private var alpha = 1f; private var timer: Timer? = null

    init { preferredSize = Dimension(10, 10); isOpaque = false }

    fun setColor(c: Color) { dotColor = c; repaint() }

    private fun startPulse() {
        timer?.stop(); var tick = 0
        timer = Timer(40) {
            tick++; alpha = (0.35f + 0.65f * ((Math.sin(tick * 0.08) + 1) / 2)).toFloat(); repaint()
        }.also { it.start() }
    }

    private fun stopPulse() { timer?.stop(); timer = null; alpha = 1f; repaint() }

    override fun paintComponent(g: Graphics) {
        val g2 = g.create() as Graphics2D
        g2.setRenderingHint(RenderingHints.KEY_ANTIALIASING, RenderingHints.VALUE_ANTIALIAS_ON)
        g2.composite = AlphaComposite.getInstance(AlphaComposite.SRC_OVER, alpha)
        if (animating) { g2.color = Color(dotColor.red, dotColor.green, dotColor.blue, 50); g2.fillOval(-3, -3, 16, 16) }
        g2.color = dotColor; g2.fillOval(0, 0, 10, 10); g2.dispose()
    }

    override fun dispose() = stopPulse()
}

// ── Helper ────────────────────────────────────────────────────────────────────
private fun mkLabel(text: String, color: Color, size: Float, style: Int) =
    JLabel(text).apply { foreground = color; font = font.deriveFont(style, size) }