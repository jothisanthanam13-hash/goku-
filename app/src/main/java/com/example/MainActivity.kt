package com.example

import android.Manifest
import android.annotation.SuppressLint
import android.app.Activity
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.ContentValues
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.graphics.Color
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.os.Environment
import android.os.VibrationEffect
import android.os.Vibrator
import android.os.VibratorManager
import android.print.PrintAttributes
import android.print.PrintManager
import android.provider.MediaStore
import android.speech.RecognizerIntent
import android.util.Base64
import android.view.HapticFeedbackConstants
import android.webkit.JavascriptInterface
import android.webkit.ValueCallback
import android.webkit.WebChromeClient
import android.webkit.WebResourceRequest
import android.webkit.WebSettings
import android.webkit.WebView
import android.webkit.WebViewClient
import androidx.activity.ComponentActivity
import androidx.activity.compose.BackHandler
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.imePadding
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.statusBarsPadding
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.hapticfeedback.HapticFeedback
import androidx.compose.ui.hapticfeedback.HapticFeedbackType
import androidx.compose.ui.platform.LocalHapticFeedback
import androidx.compose.ui.platform.LocalView
import androidx.compose.ui.viewinterop.AndroidView
import androidx.core.app.NotificationCompat
import androidx.core.content.ContextCompat
import androidx.core.view.WindowCompat
import com.example.ui.theme.MyApplicationTheme
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext
import org.json.JSONObject
import java.io.File
import java.io.FileOutputStream
import java.util.Locale

private const val FIDDY_NOTIF_CHANNEL_ID = "fiddy_smart_reminders"

class MainActivity : ComponentActivity() {
  override fun onCreate(savedInstanceState: Bundle?) {
    super.onCreate(savedInstanceState)
    createReminderNotificationChannel()
    enableEdgeToEdge()
    setContent {
      var isDarkTheme by remember { mutableStateOf(false) }
      MyApplicationTheme(darkTheme = isDarkTheme) {
        FiddyScreen(
            isDarkTheme = isDarkTheme,
            onDarkThemeChanged = { dark -> isDarkTheme = dark }
        )
      }
    }
  }

  private fun createReminderNotificationChannel() {
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
      val channel = NotificationChannel(
          FIDDY_NOTIF_CHANNEL_ID,
          "FIDDY Smart Reminders",
          NotificationManager.IMPORTANCE_HIGH
      ).apply {
        description = "Local streak rescue, spaced repetition, and focus session nudges"
      }
      val manager = getSystemService(Context.NOTIFICATION_SERVICE) as? NotificationManager
      manager?.createNotificationChannel(channel)
    }
  }
}

class WebAppInterface(
    private val context: Context,
    private val webViewProvider: () -> WebView?,
    private val hapticFeedback: HapticFeedback,
    private val onDarkThemeChanged: (Boolean) -> Unit,
    private val onRequestVoiceInput: (String) -> Unit,
    private val onRequestNotificationPermission: (String) -> Unit
) {
  private val ioScope = CoroutineScope(SupervisorJob() + Dispatchers.IO)

  private fun pulseVibrator(milliseconds: Long, amplitude: Int) {
    try {
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
        val vibratorManager =
            context.getSystemService(Context.VIBRATOR_MANAGER_SERVICE) as? VibratorManager
        vibratorManager?.defaultVibrator?.vibrate(
            VibrationEffect.createOneShot(milliseconds, amplitude)
        )
      } else {
        @Suppress("DEPRECATION")
        val vibrator = context.getSystemService(Context.VIBRATOR_SERVICE) as? Vibrator
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
          vibrator?.vibrate(VibrationEffect.createOneShot(milliseconds, amplitude))
        } else {
          @Suppress("DEPRECATION")
          vibrator?.vibrate(milliseconds)
        }
      }
    } catch (_: Exception) {
      // Optional on devices without vibrator hardware
    }
  }

  /**
   * Native Android HapticFeedback bridge for tactile primary buttons, Add Meal actions, and timers.
   * Modes: "tap" | "primary" | "confirm" | "meal" | "heavy" | "tick"
   */
  @JavascriptInterface
  fun triggerHaptic(mode: String?) {
    ioScope.launch(Dispatchers.Main) {
      val webView = webViewProvider()
      when (mode?.lowercase(Locale.US)) {
        "confirm", "meal", "success" -> {
          hapticFeedback.performHapticFeedback(HapticFeedbackType.LongPress)
          if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
            webView?.performHapticFeedback(HapticFeedbackConstants.CONFIRM)
          } else {
            webView?.performHapticFeedback(HapticFeedbackConstants.VIRTUAL_KEY)
          }
          pulseVibrator(16L, VibrationEffect.DEFAULT_AMPLITUDE)
        }
        "heavy", "pr", "timer" -> {
          hapticFeedback.performHapticFeedback(HapticFeedbackType.LongPress)
          webView?.performHapticFeedback(HapticFeedbackConstants.LONG_PRESS)
          pulseVibrator(28L, VibrationEffect.DEFAULT_AMPLITUDE)
        }
        "tick" -> {
          hapticFeedback.performHapticFeedback(HapticFeedbackType.TextHandleMove)
          webView?.performHapticFeedback(HapticFeedbackConstants.CLOCK_TICK)
          pulseVibrator(8L, VibrationEffect.DEFAULT_AMPLITUDE)
        }
        else -> {
          hapticFeedback.performHapticFeedback(HapticFeedbackType.TextHandleMove)
          if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
            webView?.performHapticFeedback(HapticFeedbackConstants.CONTEXT_CLICK)
          } else {
            webView?.performHapticFeedback(HapticFeedbackConstants.KEYBOARD_TAP)
          }
          pulseVibrator(10L, VibrationEffect.DEFAULT_AMPLITUDE)
        }
      }
    }
  }

  @JavascriptInterface
  fun vibrate(milliseconds: Long) {
    ioScope.launch(Dispatchers.Main) {
      val ms = milliseconds.coerceIn(5L, 80L)
      if (ms >= 18L) {
        hapticFeedback.performHapticFeedback(HapticFeedbackType.LongPress)
      } else {
        hapticFeedback.performHapticFeedback(HapticFeedbackType.TextHandleMove)
      }
      pulseVibrator(ms, VibrationEffect.DEFAULT_AMPLITUDE)
    }
  }

  @JavascriptInterface
  fun setDarkTheme(isDark: Boolean) {
    ioScope.launch(Dispatchers.Main) {
      onDarkThemeChanged(isDark)
      webViewProvider()?.setBackgroundColor(
          Color.parseColor(if (isDark) "#000000" else "#FFFFFF")
      )
    }
  }

  @JavascriptInterface
  fun startVoiceInput(callbackName: String) {
    ioScope.launch(Dispatchers.Main) {
      onRequestVoiceInput(callbackName)
    }
  }

  @JavascriptInterface
  fun requestNotificationPermission(callbackName: String?) {
    ioScope.launch(Dispatchers.Main) {
      onRequestNotificationPermission(callbackName.orEmpty())
    }
  }

  @JavascriptInterface
  fun sendLocalNotification(title: String?, body: String?, tag: String?) {
    ioScope.launch(Dispatchers.Main) {
      try {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
          val granted = ContextCompat.checkSelfPermission(
              context,
              Manifest.permission.POST_NOTIFICATIONS
          ) == PackageManager.PERMISSION_GRANTED
          if (!granted) return@launch
        }
        val launchIntent = Intent(context, MainActivity::class.java).apply {
          flags = Intent.FLAG_ACTIVITY_SINGLE_TOP or Intent.FLAG_ACTIVITY_CLEAR_TOP
        }
        val pendingFlags = PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        val pendingIntent = PendingIntent.getActivity(context, 0, launchIntent, pendingFlags)

        val notification = NotificationCompat.Builder(context, FIDDY_NOTIF_CHANNEL_ID)
            .setSmallIcon(R.mipmap.ic_launcher)
            .setContentTitle(title?.takeIf { it.isNotBlank() } ?: "FIDDY Reminder")
            .setContentText(body?.takeIf { it.isNotBlank() } ?: "Stay on track with today's targets.")
            .setStyle(NotificationCompat.BigTextStyle().bigText(body.orEmpty()))
            .setPriority(NotificationCompat.PRIORITY_HIGH)
            .setAutoCancel(true)
            .setContentIntent(pendingIntent)
            .build()

        val manager = context.getSystemService(Context.NOTIFICATION_SERVICE) as? NotificationManager
        val notifId = (tag?.hashCode() ?: System.currentTimeMillis().toInt()) and 0x7FFFFFFF
        manager?.notify(notifId, notification)
      } catch (_: Exception) {
        // Fallback handled in WebView UI banner
      }
    }
  }

  @JavascriptInterface
  fun printReport(jobTitle: String?) {
    ioScope.launch(Dispatchers.Main) {
      val webView = webViewProvider() ?: return@launch
      try {
        val printManager = context.getSystemService(Context.PRINT_SERVICE) as? PrintManager
        val title = jobTitle?.takeIf { it.isNotBlank() } ?: "FIDDY_Executive_Report"
        val adapter = webView.createPrintDocumentAdapter(title)
        printManager?.print(title, adapter, PrintAttributes.Builder().build())
      } catch (_: Exception) {
        // Fallback handled silently
      }
    }
  }

  @JavascriptInterface
  fun savePngCard(dataUrl: String, filename: String?, callbackName: String?) {
    ioScope.launch {
      var savedOk = false
      try {
        val base64Part = dataUrl.substringAfter("base64,", dataUrl)
        val bytes = Base64.decode(base64Part, Base64.DEFAULT)
        val safeName = (filename?.takeIf { it.isNotBlank() } ?: "fiddy-summary.png")
            .replace(Regex("[^a-zA-Z0-9._-]"), "_")

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
          val values = ContentValues().apply {
            put(MediaStore.Images.Media.DISPLAY_NAME, safeName)
            put(MediaStore.Images.Media.MIME_TYPE, "image/png")
            put(MediaStore.Images.Media.RELATIVE_PATH, Environment.DIRECTORY_PICTURES + "/FIDDY")
            put(MediaStore.Images.Media.IS_PENDING, 1)
          }
          val resolver = context.contentResolver
          val uri = resolver.insert(MediaStore.Images.Media.EXTERNAL_CONTENT_URI, values)
          if (uri != null) {
            resolver.openOutputStream(uri)?.use { it.write(bytes) }
            values.clear()
            values.put(MediaStore.Images.Media.IS_PENDING, 0)
            resolver.update(uri, values, null, null)
            savedOk = true
          }
        } else {
          val outFile = File(context.getExternalFilesDir(Environment.DIRECTORY_PICTURES), safeName)
          FileOutputStream(outFile).use { it.write(bytes) }
          savedOk = true
        }
      } catch (_: Exception) {
        savedOk = false
      }

      if (!callbackName.isNullOrBlank()) {
        withContext(Dispatchers.Main) {
          webViewProvider()?.evaluateJavascript("$callbackName($savedOk)", null)
        }
      }
    }
  }
}

@SuppressLint("SetJavaScriptEnabled")
@Composable
fun FiddyScreen(
    isDarkTheme: Boolean,
    onDarkThemeChanged: (Boolean) -> Unit
) {
  var webViewInstance by remember { mutableStateOf<WebView?>(null) }
  var pendingFileCallback by remember { mutableStateOf<ValueCallback<Array<Uri>>?>(null) }
  var pendingVoiceCallback by remember { mutableStateOf<String?>(null) }
  var pendingNotifCallback by remember { mutableStateOf<String?>(null) }
  val view = LocalView.current
  val hapticFeedback = LocalHapticFeedback.current

  LaunchedEffect(isDarkTheme) {
    val window = (view.context as? Activity)?.window ?: return@LaunchedEffect
    val insetsController = WindowCompat.getInsetsController(window, view)
    insetsController.isAppearanceLightStatusBars = !isDarkTheme
    insetsController.isAppearanceLightNavigationBars = !isDarkTheme
  }

  // Document picker for JSON backup import
  val filePickerLauncher = rememberLauncherForActivityResult(
      contract = ActivityResultContracts.GetContent()
  ) { uri ->
    val cb = pendingFileCallback
    pendingFileCallback = null
    cb?.onReceiveValue(if (uri != null) arrayOf(uri) else null)
  }

  // Native Android Speech Recognizer (zero runtime permission required)
  val voiceLauncher = rememberLauncherForActivityResult(
      contract = ActivityResultContracts.StartActivityForResult()
  ) { result ->
    val cb = pendingVoiceCallback
    pendingVoiceCallback = null
    if (cb.isNullOrBlank()) return@rememberLauncherForActivityResult
    val matches = result.data?.getStringArrayListExtra(RecognizerIntent.EXTRA_RESULTS)
    val spoken = matches?.firstOrNull().orEmpty()
    val escaped = JSONObject.quote(spoken)
    webViewInstance?.evaluateJavascript("$cb($escaped)", null)
  }

  // Runtime POST_NOTIFICATIONS launcher for Android 13+ Smart Reminders
  val notifPermissionLauncher = rememberLauncherForActivityResult(
      contract = ActivityResultContracts.RequestPermission()
  ) { granted ->
    val cb = pendingNotifCallback
    pendingNotifCallback = null
    if (!cb.isNullOrBlank()) {
      webViewInstance?.evaluateJavascript("$cb($granted)", null)
    }
  }

  BackHandler(enabled = true) {
    if (webViewInstance?.canGoBack() == true) {
      webViewInstance?.goBack()
    } else {
      webViewInstance?.evaluateJavascript(
          "if (window.FiddyApp && typeof window.FiddyApp.handleHardwareBack === 'function') { " +
              "  window.FiddyApp.handleHardwareBack(); " +
              "}",
          null
      )
    }
  }

  Box(
      modifier = Modifier
          .fillMaxSize()
          .background(
              androidx.compose.ui.graphics.Color(if (isDarkTheme) 0xFF000000 else 0xFFFFFFFF)
          )
          .statusBarsPadding()
          .navigationBarsPadding()
          .imePadding()
  ) {
    AndroidView(
        modifier = Modifier.fillMaxSize(),
        factory = { ctx ->
          WebView(ctx).apply {
            webViewInstance = this
            isHapticFeedbackEnabled = true
            setBackgroundColor(Color.parseColor(if (isDarkTheme) "#000000" else "#FFFFFF"))
            settings.apply {
              javaScriptEnabled = true
              domStorageEnabled = true
              databaseEnabled = true
              allowFileAccess = true
              allowContentAccess = true
              loadWithOverviewMode = true
              useWideViewPort = true
              builtInZoomControls = false
              displayZoomControls = false
              cacheMode = WebSettings.LOAD_DEFAULT
            }
            webChromeClient = object : WebChromeClient() {
              override fun onShowFileChooser(
                  webView: WebView?,
                  filePathCallback: ValueCallback<Array<Uri>>?,
                  fileChooserParams: FileChooserParams?
              ): Boolean {
                pendingFileCallback?.onReceiveValue(null)
                pendingFileCallback = filePathCallback
                filePickerLauncher.launch("*/*")
                return true
              }
            }
            webViewClient = object : WebViewClient() {
              override fun shouldOverrideUrlLoading(
                  view: WebView?,
                  request: WebResourceRequest?
              ): Boolean {
                return false
              }
            }
            addJavascriptInterface(
                WebAppInterface(
                    context = ctx,
                    webViewProvider = { webViewInstance },
                    hapticFeedback = hapticFeedback,
                    onDarkThemeChanged = onDarkThemeChanged,
                    onRequestVoiceInput = { callbackName ->
                      pendingVoiceCallback = callbackName
                      try {
                        val intent = Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH).apply {
                          putExtra(
                              RecognizerIntent.EXTRA_LANGUAGE_MODEL,
                              RecognizerIntent.LANGUAGE_MODEL_FREE_FORM
                          )
                          putExtra(RecognizerIntent.EXTRA_LANGUAGE, Locale.getDefault())
                          putExtra(
                              RecognizerIntent.EXTRA_PROMPT,
                              "Speak a meal, study subject, run, or weight..."
                          )
                        }
                        voiceLauncher.launch(intent)
                      } catch (_: Exception) {
                        pendingVoiceCallback = null
                        webViewInstance?.evaluateJavascript("$callbackName('')", null)
                      }
                    },
                    onRequestNotificationPermission = { callbackName ->
                      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
                        val granted = ContextCompat.checkSelfPermission(
                            ctx,
                            Manifest.permission.POST_NOTIFICATIONS
                        ) == PackageManager.PERMISSION_GRANTED
                        if (granted) {
                          if (callbackName.isNotBlank()) {
                            webViewInstance?.evaluateJavascript("$callbackName(true)", null)
                          }
                        } else {
                          pendingNotifCallback = callbackName
                          notifPermissionLauncher.launch(Manifest.permission.POST_NOTIFICATIONS)
                        }
                      } else if (callbackName.isNotBlank()) {
                        webViewInstance?.evaluateJavascript("$callbackName(true)", null)
                      }
                    }
                ),
                "Android"
            )
            loadUrl("file:///android_asset/index.html")
          }
        }
    )
  }
}
