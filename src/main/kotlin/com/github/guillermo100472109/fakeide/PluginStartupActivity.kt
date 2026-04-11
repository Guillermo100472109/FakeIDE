package com.github.guillermo100472109.fakeide

import com.intellij.execution.ExecutionManager
import com.intellij.openapi.editor.EditorFactory
import com.intellij.openapi.project.Project
import com.intellij.openapi.startup.ProjectActivity
import com.intellij.openapi.diagnostic.Logger // <-- Importar el Logger
import java.util.*
import kotlin.concurrent.timerTask

class PluginStartupActivity : ProjectActivity {

    // Inicializar el Logger oficial
    private val LOG = Logger.getInstance(PluginStartupActivity::class.java)

    private var idleTimer: Timer? = null
    private val IDLE_THRESHOLD_MS = 60000L

    override suspend fun execute(project: Project) {
        LOG.warn("Streamer Plugin: Inicializando en el proyecto '${project.name}'...")

        if (!isCaptureEnabled()) {
            LOG.warn("Streamer Plugin: Modo visor activo, no se registran listeners locales")
            return
        }

        EditorFactory.getInstance().eventMulticaster.addDocumentListener(
            CodingDocumentListener(),
            project
        )

        project.messageBus.connect().subscribe(
            ExecutionManager.EXECUTION_TOPIC,
            RunExecutionListener()
        )

        startIdleTimer()
    }

    private fun isCaptureEnabled(): Boolean {
        return System.getProperty("fakeide.capture.enabled", "true").toBoolean()
    }

    private fun startIdleTimer() {
        idleTimer = Timer("StreamerIdleTimer", true)
        idleTimer?.scheduleAtFixedRate(timerTask {
            val now = System.currentTimeMillis()
            if (now - EventSender.lastActivityTime > IDLE_THRESHOLD_MS) {
                EventSender.sendEvent("idle")
                EventSender.lastActivityTime = now
            }
        }, 10000, 10000)
    }
}
