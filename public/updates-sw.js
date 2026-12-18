self.addEventListener("push", (event) => {
  event.waitUntil(
    self.registration.showNotification("Abiliti360", {
      body: "Check your updates · अपनी सूचनाएँ देखें",
      tag: "abiliti360-updates",
      icon: "/favicon.ico",
    }),
  );
});
self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  event.waitUntil(self.clients.openWindow("/notifications"));
});
