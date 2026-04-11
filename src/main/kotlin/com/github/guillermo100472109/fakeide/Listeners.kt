package com.github.guillermo100472109.fakeide


import com.intellij.execution.ExecutionListener
import com.intellij.execution.ExecutionManager
import com.intellij.execution.runners.ExecutionEnvironment
import com.intellij.openapi.editor.event.DocumentEvent
import com.intellij.openapi.editor.event.DocumentListener
import com.intellij.openapi.project.Project

// 1. Detector de Escritura (Coding)
class CodingDocumentListener : DocumentListener {
    override fun documentChanged(event: DocumentEvent) {
        // Cada vez que se modifica un documento, disparamos el evento
        EventSender.sendEvent("coding")
    }
}

// 2. Detector de Ejecución (Run / Error)
class RunExecutionListener : ExecutionListener {
    override fun processStarting(executorId: String, env: ExecutionEnvironment) {
        EventSender.sendEvent("run")
    }

    override fun processTerminated(executorId: String, env: ExecutionEnvironment, handler: com.intellij.execution.process.ProcessHandler, exitCode: Int) {
        // Si el código de salida no es 0, asumimos que hubo un error o crash
        if (exitCode != 0) {
            EventSender.sendEvent("error")
        }
    }
}