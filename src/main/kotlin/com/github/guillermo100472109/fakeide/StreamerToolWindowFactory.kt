package com.github.guillermo100472109.fakeide

import com.intellij.openapi.project.Project
import com.intellij.openapi.wm.ToolWindow
import com.intellij.openapi.wm.ToolWindowFactory
import com.intellij.ui.content.ContentFactory
import java.awt.BorderLayout
import java.awt.Font
import javax.swing.JButton
import javax.swing.JLabel
import javax.swing.JPanel
import javax.swing.SwingConstants

class StreamerToolWindowFactory : ToolWindowFactory {

    override fun createToolWindowContent(project: Project, toolWindow: ToolWindow) {
        // Creamos un panel principal
        val panel = JPanel(BorderLayout())

        // Creamos un texto grande y centrado para mostrar el estado
        val statusLabel = JLabel("Estado: ${EventSender.currentState}", SwingConstants.CENTER)
        statusLabel.font = Font("Arial", Font.BOLD, 16)

        // Creamos un botón para actualizar manualmente lo que vemos
        val refreshButton = JButton("Actualizar Estado")

        // ¿Qué pasa al hacer clic en el botón? Actualiza el texto con el estado real
        refreshButton.addActionListener {
            val estadoTraducido = when (EventSender.currentState) {
                "coding" -> "Programando 💻"
                "idle" -> "Ausente ☕"
                "run" -> "Ejecutando/Compilando 🚀"
                else -> EventSender.currentState
            }
            statusLabel.text = "Estado: $estadoTraducido"
        }

        // Añadimos los elementos al panel
        panel.add(statusLabel, BorderLayout.CENTER)
        panel.add(refreshButton, BorderLayout.SOUTH)

        // Le decimos a IntelliJ que inyecte este panel en la Tool Window
        val contentFactory = ContentFactory.getInstance()
        val content = contentFactory.createContent(panel, "", false)
        toolWindow.contentManager.addContent(content)
    }
}