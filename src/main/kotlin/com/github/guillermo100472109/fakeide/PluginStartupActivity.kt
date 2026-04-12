package com.github.guillermo100472109.fakeide

import com.intellij.execution.ExecutionManager
import com.intellij.openapi.editor.EditorFactory
import com.intellij.openapi.project.Project
import com.intellij.openapi.startup.ProjectActivity
import com.intellij.openapi.diagnostic.Logger
import java.util.*
import kotlin.concurrent.timerTask

class PluginStartupActivity : ProjectActivity {

    private val LOG = Logger.getInstance(PluginStartupActivity::class.java)

    private var idleTimer: Timer? = null
    private var lastIdleEventTime = 0L

    override suspend fun execute(project: Project) {
        LOG.warn("FakeIDE Plugin: Inicializando en el proyecto '${project.name}'...")

        val settings = FakeIDESettings.getInstance()
        
        if (!settings.captureEnabled) {
            LOG.warn("FakeIDE Plugin: Captura de eventos deshabilitada, no se registran listeners")
            return
        }

        // Registrar listener de cambios en documentos (escritura de código)
        EditorFactory.getInstance().eventMulticaster.addDocumentListener(
            CodingDocumentListener(),
            project
        )

        // Registrar listener de ejecución (run y errores)
        project.messageBus.connect().subscribe(
            ExecutionManager.EXECUTION_TOPIC,
            RunExecutionListener()
        )

        // Iniciar timer de detección de inactividad (idle)
        startIdleTimer(project)
        
        LOG.warn("FakeIDE Plugin: Detectador de eventos activado")
        LOG.warn("FakeIDE Plugin: Backend URL: ${settings.backendUrl}")
        LOG.warn("FakeIDE Plugin: Umbral de idle: ${settings.idleThresholdSeconds}s")
    }

    private fun startIdleTimer(project: Project) {
        val settings = FakeIDESettings.getInstance()
        val idleThresholdMs = settings.idleThresholdSeconds * 1000L
        
        idleTimer = Timer("StreamerIdleTimer-${project.name}", true)
        
        // Ejecutar cada 5 segundos para detectar inactividad
        idleTimer?.scheduleAtFixedRate(timerTask {
            val now = System.currentTimeMillis()
            val timeSinceLastActivity = now - EventSender.lastActivityTime
            
            // Si han pasado más del umbral configurado sin actividad
            if (timeSinceLastActivity > idleThresholdMs) {
                // Enviar evento idle solo una vez para evitar spamming
                if (now - lastIdleEventTime > idleThresholdMs) {
                    EventSender.sendEvent(
                        "idle",
                        projectName = project.name,
                        metadata = mapOf(
                            "inactivityMs" to timeSinceLastActivity,
                        ),
                    )
                    lastIdleEventTime = now
                }
            }
        }, 5000, 5000) // Revisar cada 5 segundos, comenzando después de 5 segundos
    }
}


