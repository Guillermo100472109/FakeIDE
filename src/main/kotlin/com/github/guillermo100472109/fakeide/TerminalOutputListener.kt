package com.github.guillermo100472109.fakeide

import com.intellij.execution.process.ProcessAdapter
import com.intellij.execution.process.ProcessEvent
import com.intellij.execution.process.ProcessOutputTypes
import com.intellij.openapi.diagnostic.Logger

class TerminalOutputListener(
    private val projectName: String?,
) : ProcessAdapter() {

    private val log = Logger.getInstance(TerminalOutputListener::class.java)

    override fun onTextAvailable(event: ProcessEvent, outputType: com.intellij.openapi.util.Key<*>) {
        // Heuristica simple: errores en stderr o mensajes que parecen stacktrace.
        val text = event.text ?: return
        val trimmed = text.trim()
        if (trimmed.isEmpty()) return

        val isStderr = outputType == ProcessOutputTypes.STDERR
        val looksLikeError = trimmed.contains("Exception", ignoreCase = true) ||
            trimmed.contains("ERROR", ignoreCase = true) ||
            trimmed.contains("FAILURE", ignoreCase = true)

        if (isStderr || looksLikeError) {
            EventSender.sendEvent(
                "error",
                projectName = projectName,
                metadata = mapOf(
                    "source" to "process_output",
                    "snippet" to trimmed.take(500),
                ),
            )
            log.debug("FakeIDE Plugin: error detectado en output de proceso")
        }
    }
}

