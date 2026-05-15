/* eslint-disable no-undef */
importScripts("https://www.gstatic.com/firebasejs/11.10.0/firebase-app-compat.js")
importScripts("https://www.gstatic.com/firebasejs/11.10.0/firebase-messaging-compat.js")

firebase.initializeApp({
  apiKey: "AIzaSyD5emLnWMG_JjGYp_NrQ9kJuJ4tFt2QJfM",
  authDomain: "kitchenbinder.firebaseapp.com",
  projectId: "kitchenbinder",
  storageBucket: "kitchenbinder.firebasestorage.app",
  messagingSenderId: "937495957159",
  appId: "1:937495957159:web:8a91c738b078b2e446d582",
})

const messaging = firebase.messaging()

messaging.onBackgroundMessage((payload) => {
  const title = payload.notification?.title || "KitchenBinder"
  const options = {
    body: payload.notification?.body || "",
    icon: "/icon-192.png",
    badge: "/icon-192.png",
    data: payload.data,
  }
  self.registration.showNotification(title, options)
})

self.addEventListener("notificationclick", (event) => {
  event.notification.close()
  event.waitUntil(clients.openWindow("/shift"))
})
