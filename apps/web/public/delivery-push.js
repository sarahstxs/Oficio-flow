self.addEventListener('push', (event) => {
  event.waitUntil(self.registration.showNotification('Ofício · Lembrete de entrega', {
    body: 'Confira seus pedidos agendados na agenda do Ofício.',
    icon: '/pwa-192.svg',
    tag: 'oficio-delivery-reminder',
  }))
})

self.addEventListener('notificationclick', (event) => {
  event.notification.close()
  const agenda = new URL('/calendar', self.location.origin).href
  event.waitUntil((async () => {
    const windows = await self.clients.matchAll({ type: 'window', includeUncontrolled: true })
    const existing = windows.find((client) => client.url === agenda)
    if (existing) await existing.focus()
    else await self.clients.openWindow(agenda)
  })())
})
