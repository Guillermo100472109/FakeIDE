package com.github.guillermo100472109.fakeide

import com.intellij.openapi.Disposable
import com.intellij.openapi.application.ApplicationManager
import com.intellij.openapi.project.Project
import com.intellij.openapi.wm.ToolWindow
import com.intellij.openapi.wm.ToolWindowFactory
import com.intellij.ui.JBColor
import com.intellij.ui.components.JBPanel
import com.intellij.ui.content.ContentFactory
import com.intellij.util.ui.JBUI
import java.awt.*
import java.awt.event.MouseAdapter
import java.awt.event.MouseEvent
import java.awt.geom.RoundRectangle2D
import javax.swing.*

// ── Colores del tema ─────────────────────────────────────────────────────────
private val COLOR_BG         = JBColor(Color(0x0E0E10), Color(0x0E0E10))
private val COLOR_SURFACE    = JBColor(Color(0x18181B), Color(0x18181B))
private val COLOR_BORDER     = JBColor(Color(0x2A2A30), Color(0x2A2A30))
private val COLOR_TEXT        = JBColor(Color(0xEFEFF1), Color(0xEFEFF1))
private val COLOR_MUTED      = JBColor(Color(0x6B6B7A), Color(0x6B6B7A))
private val COLOR_TWITCH     = JBColor(Color(0x9147FF), Color(0x9147FF))
private val COLOR_GREEN      = JBColor(Color(0x00D4AA), Color(0x00D4AA))
private val COLOR_RED        = JBColor(Color(0xFF4444), Color(0xFF4444))
private val COLOR_OFF_BG     = JBColor(Color(0x1F1F23), Color(0x1F1F23))
private val COLOR_OFF_TEXT   = JBColor(Color(0xADADB8), Color(0xADADB8))

// ── Factory ──────────────────────────────────────────────────────────────────
class StreamerToolWindowFactory : ToolWindowFactory {
    override fun createToolWindowContent(project: Project, toolWindow: ToolWindow) {
        val panel = StreamerPanel()
        val content = ContentFactory.getInstance().createContent(panel, "", false)
        content.setDisposer(panel)
        toolWindow.contentManager.addContent(content)
    }
}

// ── Panel principal ───────────────────────────────────────────────────────────
private class StreamerPanel : JBPanel<StreamerPanel>(GridBagLayout()), Disposable {

    // Estado del stream (no del sistema backend)
    private var streaming = false

    // ── Componentes ──────────────────────────────────────────────────────────
    private val logoLabel   = buildLogoLabel()
    private val statusDot   = StatusDot()
    private val statusLabel = buildLabel("APAGADO", COLOR_MUTED, 11f, Font.BOLD)
    private val streamBtn   = StreamButton()
    private val hintLabel   = buildLabel("El stream está parado", COLOR_MUTED, 11f, Font.PLAIN)

    init {
        background = COLOR_BG
        border = JBUI.Borders.empty(24)

        val gbc = GridBagConstraints().apply {
            gridx = 0; gridy = GridBagConstraints.RELATIVE
            anchor = GridBagConstraints.CENTER
            fill   = GridBagConstraints.NONE
        }

        // Logo
        add(logoLabel, gbc.also { it.insets = JBUI.insets(0, 0, 28, 0) })

        // Dot + estado
        val statusRow = JPanel(FlowLayout(FlowLayout.CENTER, 6, 0)).apply {
            isOpaque = false
            add(statusDot)
            add(statusLabel)
        }
        add(statusRow, gbc.also { it.insets = JBUI.insets(0, 0, 20, 0) })

        // Botón
        add(streamBtn, gbc.also { it.insets = JBUI.insets(0, 0, 14, 0) })

        // Hint
        add(hintLabel, gbc.also { it.insets = JBUI.insets(0, 0, 0, 0) })

        // Acción del botón
        streamBtn.addActionListener { toggleStream() }

        // Render inicial
        applyState()
    }

    // ── Lógica toggle ────────────────────────────────────────────────────────
    private fun toggleStream() {
        streamBtn.isEnabled = false
        hintLabel.text = if (!streaming) "Arrancando..." else "Deteniendo..."

        ApplicationManager.getApplication().executeOnPooledThread {
            if (!streaming) {
                StreamManager.start {
                    SwingUtilities.invokeLater {
                        streaming = true
                        applyState()
                        streamBtn.isEnabled = true
                    }
                }
            } else {
                StreamManager.stop {
                    SwingUtilities.invokeLater {
                        streaming = false
                        applyState()
                        streamBtn.isEnabled = true
                    }
                }
            }
        }
    }

    // ── Actualiza UI según estado ─────────────────────────────────────────────
    private fun applyState() {
        if (streaming) {
            statusDot.setColor(COLOR_GREEN)
            statusDot.animating = true
            statusLabel.text       = "EN DIRECTO"
            statusLabel.foreground = COLOR_GREEN
            streamBtn.setStreaming(true)
            hintLabel.text         = "Abre el navegador para ver el stream"
        } else {
            statusDot.setColor(COLOR_MUTED)
            statusDot.animating = false
            statusLabel.text       = "APAGADO"
            statusLabel.foreground = COLOR_MUTED
            streamBtn.setStreaming(false)
            hintLabel.text         = "El stream está parado"
        }
    }

    override fun dispose() {
        statusDot.dispose()
    }
}

// ── Botón principal ───────────────────────────────────────────────────────────
private class StreamButton : JButton() {

    private var streamingState = false
    private var hovered = false

    init {
        preferredSize = Dimension(200, 52)
        isFocusPainted = false
        isBorderPainted = false
        isContentAreaFilled = false
        cursor = Cursor.getPredefinedCursor(Cursor.HAND_CURSOR)
        font = Font("JetBrains Mono", Font.BOLD, 14).let {
            // Fallback si JetBrains Mono no está disponible
            if (it.family == "JetBrains Mono") it
            else Font(Font.MONOSPACED, Font.BOLD, 14)
        }

        addMouseListener(object : MouseAdapter() {
            override fun mouseEntered(e: MouseEvent) { hovered = true;  repaint() }
            override fun mouseExited(e: MouseEvent)  { hovered = false; repaint() }
        })

        setStreaming(false)
    }

    fun setStreaming(on: Boolean) {
        streamingState = on
        text = if (on) "⏹  PARAR STREAM" else "▶  INICIAR STREAM"
        repaint()
    }

    override fun paintComponent(g: Graphics) {
        val g2 = g.create() as Graphics2D
        g2.setRenderingHint(RenderingHints.KEY_ANTIALIASING, RenderingHints.VALUE_ANTIALIAS_ON)

        val w = width.toFloat()
        val h = height.toFloat()
        val arc = 10f

        val bgColor = when {
            !isEnabled     -> Color(0x1F1F23)
            streamingState -> if (hovered) Color(0xCC3333) else Color(0xFF4444)
            else           -> if (hovered) Color(0x7B2FE0) else Color(0x9147FF)
        }

        // Fondo
        g2.color = bgColor
        g2.fill(RoundRectangle2D.Float(0f, 0f, w, h, arc, arc))

        // Borde sutil
        g2.color = Color(255, 255, 255, 18)
        g2.draw(RoundRectangle2D.Float(0.5f, 0.5f, w - 1f, h - 1f, arc, arc))

        // Texto
        g2.color = if (isEnabled) Color(0xEFEFF1) else Color(0x6B6B7A)
        g2.font = font
        val fm = g2.fontMetrics
        val tx = ((w - fm.stringWidth(text)) / 2).toInt()
        val ty = ((h - fm.height) / 2 + fm.ascent).toInt()
        g2.drawString(text, tx, ty)

        g2.dispose()
    }
}

// ── Dot animado ───────────────────────────────────────────────────────────────
private class StatusDot : JComponent(), Disposable {

    private var dotColor: Color = Color(0x6B6B7A)
    var animating = false
        set(value) { field = value; if (value) startPulse() else stopPulse() }

    private var alpha = 1f
    private var timer: Timer? = null

    init {
        preferredSize = Dimension(10, 10)
        isOpaque = false
    }

    fun setColor(c: Color) { dotColor = c; repaint() }

    private fun startPulse() {
        timer?.stop()
        var tick = 0
        timer = Timer(40) {
            tick++
            // Seno suave entre 0.35 y 1.0
            alpha = (0.35f + 0.65f * ((Math.sin(tick * 0.08) + 1) / 2)).toFloat()
            repaint()
        }.also { it.start() }
    }

    private fun stopPulse() {
        timer?.stop()
        timer = null
        alpha = 1f
        repaint()
    }

    override fun paintComponent(g: Graphics) {
        val g2 = g.create() as Graphics2D
        g2.setRenderingHint(RenderingHints.KEY_ANTIALIASING, RenderingHints.VALUE_ANTIALIAS_ON)
        g2.composite = AlphaComposite.getInstance(AlphaComposite.SRC_OVER, alpha)

        // Halo exterior cuando está activo
        if (animating) {
            g2.color = Color(dotColor.red, dotColor.green, dotColor.blue, 50)
            g2.fillOval(-3, -3, 16, 16)
        }

        g2.color = dotColor
        g2.fillOval(0, 0, 10, 10)
        g2.dispose()
    }

    override fun dispose() = stopPulse()
}

// ── Logo ──────────────────────────────────────────────────────────────────────
private fun buildLogoLabel(): JLabel {
    return JLabel("⚡ FakeIDE").apply {
        foreground = COLOR_TWITCH
        font = Font(Font.MONOSPACED, Font.BOLD, 22)
    }
}

// ── Helper: label genérico ────────────────────────────────────────────────────
private fun buildLabel(text: String, color: Color, size: Float, style: Int): JLabel {
    return JLabel(text).apply {
        foreground = color
        font = font.deriveFont(style, size)
    }
}