package com.github.guillermo100472109.fakeide

import com.intellij.openapi.diagnostic.Logger
import java.awt.Desktop
import java.io.File
import java.net.URI

/**
 * Gestiona el ciclo de vida de los procesos externos de FakeIDE:
 *   - Backend  : npm run dev  (Node.js, puerto 3000)
 *   - Frontend : npm run dev  (Vite,    puerto 5173)
 *
 * CONFIGURA ESTAS DOS RUTAS antes de usar el plugin:
 */
object StreamManager {

    // ── Rutas hardcoded ──────────────────────────────────────────────────────
    private const val BACKEND_DIR  = "/home/guillermo/IdeaProjects/FakeIDE/backend"
    private const val FRONTEND_DIR = "/home/guillermo/IdeaProjects/FakeIDE/frontend"
    private const val FRONTEND_URL = "http://localhost:5173"
    // ────────────────────────────────────────────────────────────────────────

    private val LOG = Logger.getInstance(StreamManager::class.java)

    private var backendProcess:  Process? = null
    private var frontendProcess: Process? = null

    /** true si ambos procesos están corriendo */
    val isRunning: Boolean
        get() = backendProcess?.isAlive == true && frontendProcess?.isAlive == true

    private fun killPort(port: Int) {
        try {
            ProcessBuilder("bash", "-c", "kill -9 \$(lsof -ti :$port) 2>/dev/null || true")
                .start()
                .waitFor()
        } catch (_: Exception) {}
    }
    /**
     * Arranca backend + frontend y abre el navegador.
     * Llama al callback [onStateChange] cuando el estado cambia.
     */
    fun start(onStateChange: () -> Unit) {
        if (isRunning) return
        killPort(3000)
        killPort(5173)

        LOG.info("FakeIDE: arrancando backend...")
        backendProcess = launchNpm(BACKEND_DIR, "Backend")

        LOG.info("FakeIDE: arrancando frontend...")
        frontendProcess = launchNpm(FRONTEND_DIR, "Frontend")

        // Abre el navegador después de un pequeño delay para que Vite arranque
        Thread {
            Thread.sleep(3500)
            openBrowser()
            onStateChange()
        }.also { it.isDaemon = true }.start()

        onStateChange()
    }

    /** Para ambos procesos limpiamente. */
    fun stop(onStateChange: () -> Unit) {
        backendProcess?.destroyForcibly()
        frontendProcess?.destroyForcibly()
        backendProcess  = null
        frontendProcess = null
        LOG.info("FakeIDE: procesos detenidos.")
        onStateChange()
    }

    // ── Privado ──────────────────────────────────────────────────────────────

    private fun launchNpm(dir: String, label: String): Process? {
        val workDir = File(dir)
        if (!workDir.exists()) {
            LOG.warn("FakeIDE [$label]: directorio no encontrado -> $dir")
            return null
        }

        return try {
            ProcessBuilder("npm", "run", "dev")
                .directory(workDir)
                .redirectErrorStream(true)
                // Redirige la salida a /dev/null para no bloquear el buffer
                .redirectOutput(ProcessBuilder.Redirect.DISCARD)
                .start()
                .also { LOG.info("FakeIDE [$label]: proceso iniciado (pid ${it.pid()})") }
        } catch (e: Exception) {
            LOG.error("FakeIDE [$label]: no se pudo lanzar -> ${e.message}")
            null
        }
    }

    private fun openBrowser() {
        try {
            if (Desktop.isDesktopSupported() && Desktop.getDesktop().isSupported(Desktop.Action.BROWSE)) {
                Desktop.getDesktop().browse(URI(FRONTEND_URL))
            } else {
                // Fallback para entornos sin Desktop (Linux headless)
                Runtime.getRuntime().exec(arrayOf("xdg-open", FRONTEND_URL))
            }
            LOG.info("FakeIDE: navegador abierto en $FRONTEND_URL")
        } catch (e: Exception) {
            LOG.warn("FakeIDE: no se pudo abrir el navegador -> ${e.message}")
        }
    }
}