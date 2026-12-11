// firebase/notificationService.js — v2 (@capacitor/push-notifications + Tauri local notifications)

import { PushNotifications } from '@capacitor/push-notifications'
import { Capacitor } from '@capacitor/core'
import {
  collection,
  doc,
  onSnapshot,
  query,
  Timestamp,
  updateDoc,
  where,
} from 'firebase/firestore'
import { db } from './firebaseInit'
import { isTauri } from '../platform'

let desktopUnsubscribe = null

async function guardarToken(uid, token) {
  try {
    await updateDoc(doc(db, 'users', uid), {
      fcmToken:  token,
      updatedAt: Timestamp.now(),
    })
    console.log('[FCM] Token guardado:', token)
  } catch (err) {
    console.warn('[FCM] Error guardando token:', err)
  }
}

const notificationService = {

  async inicializar(uid) {
    if (isTauri()) {
      return this._inicializarDesktop(uid)
    }

    if (!Capacitor.isNativePlatform()) return null

    try {
      const permStatus = await PushNotifications.requestPermissions()
      if (permStatus.receive !== 'granted') {
        console.warn('[FCM] Permiso denegado')
        return null
      }

      await PushNotifications.register()

      PushNotifications.addListener('registration', async (token) => {
        console.log('[FCM] Token recibido:', token.value)
        await guardarToken(uid, token.value)
      })

      PushNotifications.addListener('registrationError', (err) => {
        console.error('[FCM] Error de registro:', err)
      })

      PushNotifications.addListener('pushNotificationReceived', (notification) => {
        console.log('[FCM] Notificación recibida:', notification)
        notificationService._onForegroundMessage?.(notification)
      })

      PushNotifications.addListener('pushNotificationActionPerformed', (action) => {
        console.log('[FCM] Notificación tocada:', action.notification)
        notificationService._onNotificationTap?.(action.notification)
      })

    } catch (err) {
      console.error('[FCM] Error al inicializar:', err)
      return null
    }
  },

  async _inicializarDesktop(uid) {
    this.detenerDesktop()
    if (!uid) return null

    try {
      const {
        isPermissionGranted,
        requestPermission,
        sendNotification,
      } = await import('@tauri-apps/plugin-notification')

      let granted = await isPermissionGranted()
      if (!granted) {
        const permission = await requestPermission()
        granted = permission === 'granted'
      }
      if (!granted) return null

      let initialized = false
      const prevState = new Map()
      const reportsQuery = query(
        collection(db, 'reports'),
        where('userId', '==', uid)
      )

      desktopUnsubscribe = onSnapshot(
        reportsQuery,
        (snapshot) => {
          if (!initialized) {
            snapshot.docs.forEach((d) => {
              const data = d.data()
              prevState.set(d.id, {
                confirmationCount: data.confirmationCount ?? 0,
                status: data.status ?? 'active',
              })
            })
            initialized = true
            return
          }

          snapshot.docChanges().forEach((change) => {
            if (change.type !== 'modified') return
            const data = change.doc.data()
            const prev = prevState.get(change.doc.id)
            const nextCount = data.confirmationCount ?? 0
            const nextStatus = data.status ?? 'active'

            if (prev) {
              if (nextCount > prev.confirmationCount) {
                sendNotification({
                  title: 'Nueva confirmación en tu reporte',
                  body: `${data.category ?? 'Reporte'}: ahora tiene ${nextCount} confirmaciones.`,
                })
              } else if (
                nextStatus !== prev.status &&
                (nextStatus === 'confirmed' || nextStatus === 'resolved')
              ) {
                const label = nextStatus === 'resolved' ? 'resuelto' : 'confirmado'
                sendNotification({
                  title: 'Actualización de tu reporte',
                  body: `Tu reporte de ${data.category ?? 'incidencia'} fue marcado como ${label}.`,
                })
              }
            }

            prevState.set(change.doc.id, {
              confirmationCount: nextCount,
              status: nextStatus,
            })
          })
        },
        (err) => {
          console.warn('[Desktop Notif] Error en suscripción:', err)
        }
      )

      return desktopUnsubscribe
    } catch (err) {
      console.warn('[Desktop Notif] Error al inicializar:', err)
      return null
    }
  },

  detenerDesktop() {
    if (desktopUnsubscribe) {
      desktopUnsubscribe()
      desktopUnsubscribe = null
    }
  },

  async limpiarAlLogout(uid) {
    if (isTauri()) {
      this.detenerDesktop()
      return
    }
    if (!Capacitor.isNativePlatform()) return
    try {
      await PushNotifications.removeAllListeners()
      await updateDoc(doc(db, 'users', uid), {
        fcmToken:  null,
        updatedAt: Timestamp.now(),
      })
    } catch (err) {
      console.warn('[FCM] Error limpiando token:', err)
    }
  },

  _onForegroundMessage: null,
  _onNotificationTap:   null,

  onForegroundMessage(fn) { this._onForegroundMessage = fn },
  onNotificationTap(fn)   { this._onNotificationTap   = fn },
}

export default notificationService
