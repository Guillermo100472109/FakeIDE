package com.github.guillermo100472109.fakeide

import com.intellij.openapi.Disposable
import com.intellij.openapi.application.ApplicationManager
import com.intellij.openapi.diagnostic.thisLogger
import com.intellij.openapi.project.Project
import com.intellij.openapi.wm.ToolWindow
import com.intellij.openapi.wm.ToolWindowFactory
import com.intellij.ui.JBColor
import com.intellij.ui.components.JBLabel
import com.intellij.ui.components.JBPanel
import com.intellij.util.ui.JBFont
import com.intellij.util.ui.JBUI
import com.intellij.ui.content.ContentFactory
import java.awt.BorderLayout
import java.awt.GridLayout
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale
import java.util.TimeZone
import javax.swing.BorderFactory
import javax.swing.JLabel
import javax.swing.JPanel
import javax.swing.JScrollPane
import javax.swing.JTextArea
import javax.swing.SwingUtilities
import javax.swing.Timer

class StreamerToolWindowFactory : ToolWindowFactory {

    override fun createToolWindowContent(project: Project, toolWindow: ToolWindow) {
        val panel = StreamerDashboardPanel()
        val contentFactory = ContentFactory.getInstance()
        val content = contentFactory.createContent(panel, "", false)
        content.setDisposer(panel)
        toolWindow.contentManager.addContent(content)
    }
}

private class StreamerDashboardPanel : JBPanel<StreamerDashboardPanel>(BorderLayout()), Disposable {
    private val log = thisLogger()
    private val titleLabel = JBLabel("FakeIDE Stream Monitor")
    private val modeLabel = JBLabel(buildModeText())
    private val statusValue = metricValue("Conectando...")
    private val scoreValue = metricValue("--")
    private val viewersValue = metricValue("--")
    private val streakValue = metricValue("--")
    private val totalEventsValue = metricValue("--")
    private val backendValue = metricValue("http://localhost:3000")
    private val lastUpdateValue = JBLabel("Sin datos")
    private val recentEventsArea = JTextArea("Esperando estado del backend...")
    private val refreshTimer = Timer(1500) { refreshState() }

    init {
        border = JBUI.Borders.empty(16)

        titleLabel.font = JBFont.h1().asBold()
        modeLabel.foreground = JBColor.GRAY
        lastUpdateValue.foreground = JBColor.GRAY

        recentEventsArea.isEditable = false
        recentEventsArea.lineWrap = true
        recentEventsArea.wrapStyleWord = true
        recentEventsArea.background = background
        recentEventsArea.border = BorderFactory.createCompoundBorder(
            BorderFactory.createLineBorder(JBColor.border(), 1),
            JBUI.Borders.empty(10),
        )

        val header = JPanel(BorderLayout()).apply {
            isOpaque = false
            add(titleLabel, BorderLayout.NORTH)
            add(modeLabel, BorderLayout.SOUTH)
        }

        val metrics = JPanel(GridLayout(0, 2, 12, 12)).apply {
            isOpaque = false
            add(metricCard("Estado", statusValue))
            add(metricCard("Backend", backendValue))
            add(metricCard("Score", scoreValue))
            add(metricCard("Viewers", viewersValue))
            add(metricCard("Streak", streakValue))
            add(metricCard("Eventos", totalEventsValue))
        }

        val center = JPanel(BorderLayout(0, 12)).apply {
            isOpaque = false
            add(metrics, BorderLayout.NORTH)
            add(JScrollPane(recentEventsArea), BorderLayout.CENTER)
        }

        val footer = JPanel(BorderLayout()).apply {
            isOpaque = false
            add(JBLabel("Ultima sincronizacion"), BorderLayout.WEST)
            add(lastUpdateValue, BorderLayout.EAST)
        }

        add(header, BorderLayout.NORTH)
        add(center, BorderLayout.CENTER)
        add(footer, BorderLayout.SOUTH)

        refreshState()
        refreshTimer.initialDelay = 0
        refreshTimer.start()
    }

    override fun dispose() {
        refreshTimer.stop()
    }

    private fun refreshState() {
        ApplicationManager.getApplication().executeOnPooledThread {
            try {
                val state = BackendStateClient.fetchState()
                SwingUtilities.invokeLater {
                    applyState(state)
                }
            } catch (error: Exception) {
                log.warn("Streamer Plugin: No se pudo leer /state -> ${error.message}")
                SwingUtilities.invokeLater {
                    statusValue.text = "Backend offline"
                    lastUpdateValue.text = "Error de conexion"
                    recentEventsArea.text = "No hay conexion con http://localhost:3000/state"
                }
            }
        }
    }

    private fun applyState(state: StreamState) {
        statusValue.text = readableEvent(state.lastEventType, state.enabled)
        scoreValue.text = state.score.toString()
        viewersValue.text = state.viewers.toString()
        streakValue.text = state.streak.toString()
        totalEventsValue.text = state.totalEvents.toString()
        lastUpdateValue.text = timestampText(System.currentTimeMillis())
        recentEventsArea.text = renderEvents(state)
    }

    private fun renderEvents(state: StreamState): String {
        if (state.eventHistory.isEmpty()) {
            return "Sin eventos todavia."
        }

        return state.eventHistory.takeLast(6).reversed().joinToString("\n") { event ->
            val projectTag = event.project?.let { " · $it" } ?: ""
            "${timestampText(event.timestamp)} · ${readableEvent(event.type, true)} · delta ${event.delta}$projectTag"
        }
    }

    private fun readableEvent(eventType: String?, enabled: Boolean): String {
        if (!enabled) {
            return "Sistema apagado"
        }

        return when (eventType) {
            "coding" -> "Programando"
            "idle" -> "Inactivo"
            "run" -> "Ejecutando"
            "error" -> "Error detectado"
            "commit" -> "Commit"
            "focus_gain" -> "Con foco"
            "focus_lost" -> "Sin foco"
            "function_complete" -> "Funcion completada"
            "docs_active" -> "Leyendo docs"
            null -> "Esperando eventos"
            else -> eventType
        }
    }

    private fun timestampText(timestamp: Long): String {
        val normalized = if (timestamp > 9_999_999_999L) timestamp else timestamp * 1000
        val formatter = SimpleDateFormat("HH:mm:ss", Locale.getDefault()).apply {
            timeZone = TimeZone.getDefault()
        }
        return formatter.format(Date(normalized))
    }

    private fun metricCard(title: String, value: JLabel): JPanel {
        return JPanel(BorderLayout(0, 6)).apply {
            isOpaque = false
            border = BorderFactory.createCompoundBorder(
                BorderFactory.createLineBorder(JBColor.border(), 1),
                JBUI.Borders.empty(10),
            )
            add(JBLabel(title), BorderLayout.NORTH)
            add(value, BorderLayout.CENTER)
        }
    }

    private fun metricValue(text: String): JLabel {
        return JLabel(text).apply {
            font = JBFont.h2().asBold()
        }
    }

    private fun buildModeText(): String {
        val captureEnabled = System.getProperty("fakeide.capture.enabled", "true").toBoolean()
        return if (captureEnabled) {
            "Modo completo: envia y monitoriza eventos"
        } else {
            "Modo visor: solo refleja lo que llegue al backend"
        }
    }
}
