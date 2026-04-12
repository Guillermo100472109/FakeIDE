package com.github.guillermo100472109.fakeide

import com.intellij.execution.ExecutionListener
import com.intellij.execution.configurations.RunConfiguration
import com.intellij.execution.process.ProcessHandler
import com.intellij.execution.runners.ExecutionEnvironment
import com.intellij.openapi.fileEditor.FileDocumentManager
import com.intellij.openapi.editor.event.DocumentEvent
import com.intellij.openapi.editor.event.DocumentListener
import com.intellij.openapi.diagnostic.Logger

class CodingDocumentListener : DocumentListener {
    private val LOG = Logger.getInstance(CodingDocumentListener::class.java)
    
    override fun documentChanged(event: DocumentEvent) {
        val document = event.document
        val virtualFile = FileDocumentManager.getInstance().getFile(document)
        
        // Solo registrar cambios en archivos de código (no compilados)
        val fileName = virtualFile?.name ?: "unknown"
        val isCodeFile = isSupportedCodeFile(fileName)
        
        if (isCodeFile) {
            EventSender.sendEvent(
                "coding",
                metadata = mapOf(
                    "fileName" to fileName,
                    "fileExtension" to virtualFile?.extension,
                    "charCount" to event.document.textLength,
                    "changeLength" to (event.newFragment.length + event.oldFragment.length),
                ),
            )
            LOG.debug("Streamer Plugin: Evento de escritura detectado en $fileName")
        }
    }

    private fun isSupportedCodeFile(fileName: String): Boolean {
        val codeExtensions = setOf(
            "kt", "java", "scala", "groovy", // JVM languages
            "js", "ts", "tsx", "jsx", // JavaScript/TypeScript
            "py", "rb", "go", "rs", "c", "cpp", "cs", // Other languages
            "xml", "json", "yaml", "html", "css", "sql" // Config/markup
        )
        
        val extension = fileName.substringAfterLast('.', "").lowercase()
        return extension in codeExtensions
    }
}

class RunExecutionListener : ExecutionListener {
    private val LOG = Logger.getInstance(RunExecutionListener::class.java)
    
    private val activeProcesses = mutableSetOf<ProcessHandler>()

    override fun processStarting(executorId: String, env: ExecutionEnvironment) {
        EventSender.sendEvent(
            "run",
            projectName = env.project.name,
            metadata = mapOf(
                "executorId" to executorId,
                "configurationName" to (env.runProfile as? RunConfiguration)?.name,
                "configurationType" to (env.runProfile as? RunConfiguration)?.type?.displayName,
            ),
        )
        LOG.info("Streamer Plugin: Ejecución iniciada con executorId=$executorId")
    }

    override fun processNotStarted(executorId: String, env: ExecutionEnvironment) {
        LOG.warn("Streamer Plugin: Ejecución no iniciada")
    }

    override fun processTerminated(
        executorId: String,
        env: ExecutionEnvironment,
        handler: ProcessHandler,
        exitCode: Int
    ) {
        activeProcesses.remove(handler)
        
        // Solo enviar error si el código de salida es diferente de 0
        if (exitCode != 0) {
            EventSender.sendEvent(
                "error",
                projectName = env.project.name,
                metadata = mapOf(
                    "source" to "process_exit",
                    "exitCode" to exitCode,
                    "executorId" to executorId,
                    "configurationName" to (env.runProfile as? RunConfiguration)?.name,
                ),
            )
            LOG.warn("Streamer Plugin: Proceso terminado con código de error: $exitCode")
        }
    }

    override fun processStarted(
        executorId: String,
        env: ExecutionEnvironment,
        handler: ProcessHandler
    ) {
        activeProcesses.add(handler)
        
        // Agregar listener al output de la terminal
        handler.addProcessListener(TerminalOutputListener(env.project.name))
        LOG.debug("Streamer Plugin: TerminalOutputListener agregado al proceso")
    }
}

