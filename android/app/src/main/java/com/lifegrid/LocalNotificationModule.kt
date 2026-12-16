package com.lifegrid

import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.graphics.BitmapFactory
import android.os.Build
import androidx.core.app.NotificationCompat
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod

class LocalNotificationModule(
  private val reactContext: ReactApplicationContext,
) : ReactContextBaseJavaModule(reactContext) {

  override fun getName(): String = "LocalNotificationModule"

  @ReactMethod
  fun showNotification(title: String, body: String, promise: Promise) {
    try {
      val manager =
        reactContext.getSystemService(Context.NOTIFICATION_SERVICE)
          as NotificationManager

      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
        val channel =
          NotificationChannel(
            CHANNEL_ID,
            "Life Grid Reminders",
            NotificationManager.IMPORTANCE_HIGH,
          ).apply {
            description = "Daily, weekly, monthly, and yearly reflection reminders"
          }
        manager.createNotificationChannel(channel)
      }

      val launchIntent =
        Intent(reactContext, MainActivity::class.java).apply {
          action = Intent.ACTION_MAIN
          addCategory(Intent.CATEGORY_LAUNCHER)
          flags =
            Intent.FLAG_ACTIVITY_NEW_TASK or
              Intent.FLAG_ACTIVITY_CLEAR_TOP or
              Intent.FLAG_ACTIVITY_SINGLE_TOP
        }

      val pendingFlags =
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
          PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        } else {
          PendingIntent.FLAG_UPDATE_CURRENT
        }

      val contentIntent =
        PendingIntent.getActivity(reactContext, 1001, launchIntent, pendingFlags)

      val largeIcon =
        BitmapFactory.decodeResource(reactContext.resources, R.mipmap.ic_launcher)

      val notification =
        NotificationCompat.Builder(reactContext, CHANNEL_ID)
          .setSmallIcon(R.mipmap.ic_launcher)
          .setLargeIcon(largeIcon)
          .setContentTitle(title)
          .setContentText(body)
          .setStyle(NotificationCompat.BigTextStyle().bigText(body))
          .setPriority(NotificationCompat.PRIORITY_HIGH)
          .setAutoCancel(true)
          .setContentIntent(contentIntent)
          .build()

      manager.notify(TEST_NOTIFICATION_ID, notification)
      promise.resolve(true)
    } catch (e: Exception) {
      promise.reject("NOTIFICATION_ERROR", e.message, e)
    }
  }

  companion object {
    private const val CHANNEL_ID = "lifegrid_reminders"
    private const val TEST_NOTIFICATION_ID = 2026
  }
}
