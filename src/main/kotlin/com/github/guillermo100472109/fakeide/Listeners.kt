package com.github.guillermo100472109.fakeide

import com.intellij.execution.ExecutionListener
import com.intellij.execution.configurations.RunConfiguration
import com.intellij.execution.process.ProcessHandler
import com.intellij.execution.runners.ExecutionEnvironment
import com.intellij.openapi.fileEditor.FileDocumentManager
import com.intellij.openapi.editor.event.DocumentEvent
import com.intellij.openapi.editor.event.DocumentListener

class CodingDocumentListener : DocumentListener {
    override fun documentChanged(event: DocumentEvent) {
        val virtualFile = FileDocumentManager.getInstance().getFile(event.document)
        EventSender.sendEvent(
            "coding",
            metadata = mapOf(
                "fileName" to virtualFile?.name,
                "filePath" to virtualFile?.path,
            ),
        )
    }
}

class RunExecutionListener : ExecutionListener {
    override fun processStarting(executorId: String, env: ExecutionEnvironment) {
        EventSender.sendEvent(
            "run",
            projectName = env.project.name,
            metadata = mapOf(
                "executorId" to executorId,
                "configuration" to (env.runProfile as? RunConfiguration)?.name,
            ),
        )
    }

    override fun processTerminated(executorId: String, env: ExecutionEnvironment, handler: ProcessHandler, exitCode: Int) {
        if (exitCode != 0) {
            EventSender.sendEvent(
                "error",
                projectName = env.project.name,
                metadata = mapOf(
                    "executorId" to executorId,
                    "configuration" to (env.runProfile as? RunConfiguration)?.name,
                    "exitCode" to exitCode,
                ),
            )
        }
    }
}
