package com.github.guillermo100472109.fakeide

import com.intellij.openapi.options.Configurable
import com.intellij.ui.components.JBCheckBox
import com.intellij.ui.components.JBLabel
import com.intellij.ui.components.JBTextField
import com.intellij.util.ui.FormBuilder
import com.intellij.util.ui.JBUI
import javax.swing.JComponent
import javax.swing.JPanel

class FakeIDESettingsConfigurable : Configurable {

    private var panel: JPanel? = null
    private var backendUrlField: JBTextField? = null
    private var captureEnabledCheck: JBCheckBox? = null
    private var codingThrottleMsField: JBTextField? = null
    private var idleThresholdSecondsField: JBTextField? = null

    override fun getDisplayName(): String = "FakeIDE"

    override fun createComponent(): JComponent {
        val settings = FakeIDESettings.getInstance()
        val s = settings.getRawState()

        backendUrlField = JBTextField(settings.backendUrl)
        captureEnabledCheck = JBCheckBox("Habilitar captura de eventos", s.captureEnabled)
        codingThrottleMsField = JBTextField(settings.codingThrottleMs.toString())
        idleThresholdSecondsField = JBTextField(settings.idleThresholdSeconds.toString())

        panel = FormBuilder.createFormBuilder()
            .addLabeledComponent(JBLabel("Backend URL"), backendUrlField!!)
            .addComponentToRightColumn(JBLabel("Ejemplo: http://localhost:3000").apply { border = JBUI.Borders.emptyTop(2) })
            .addComponent(captureEnabledCheck!!)
            .addLabeledComponent(JBLabel("Throttle coding (ms)"), codingThrottleMsField!!)
            .addLabeledComponent(JBLabel("Idle threshold (s)"), idleThresholdSecondsField!!)
            .panel

        return panel!!
    }

    override fun isModified(): Boolean {
        val settings = FakeIDESettings.getInstance()
        val s = settings.getRawState()

        return backendUrlField?.text?.trim()?.trimEnd('/') != settings.backendUrl ||
            captureEnabledCheck?.isSelected != s.captureEnabled ||
            codingThrottleMsField?.text?.trim() != settings.codingThrottleMs.toString() ||
            idleThresholdSecondsField?.text?.trim() != settings.idleThresholdSeconds.toString()
    }

    override fun apply() {
        val settings = FakeIDESettings.getInstance()
        val s = settings.getRawState()

        s.backendUrl = backendUrlField?.text?.trim().orEmpty().trimEnd('/').ifBlank { "http://localhost:3000" }
        s.captureEnabled = captureEnabledCheck?.isSelected ?: true

        s.codingThrottleMs = codingThrottleMsField?.text?.trim()?.toLongOrNull()?.coerceAtLeast(0L) ?: s.codingThrottleMs
        s.idleThresholdSeconds = idleThresholdSecondsField?.text?.trim()?.toIntOrNull()?.coerceAtLeast(1) ?: s.idleThresholdSeconds

        settings.loadState(s)
    }

    override fun reset() {
        val settings = FakeIDESettings.getInstance()
        val s = settings.getRawState()

        backendUrlField?.text = settings.backendUrl
        captureEnabledCheck?.isSelected = s.captureEnabled
        codingThrottleMsField?.text = settings.codingThrottleMs.toString()
        idleThresholdSecondsField?.text = settings.idleThresholdSeconds.toString()
    }

    override fun disposeUIResources() {
        panel = null
        backendUrlField = null
        captureEnabledCheck = null
        codingThrottleMsField = null
        idleThresholdSecondsField = null
    }
}
