const CACHE_NAME = 'rt-armadio-v4';
const APP_SHELL = [
  './',
  './index.html',
  './manifest.json',
  './icon-192.png',
  './icon-512.png',
  './apple-touch-icon.png'
];

// Active SW-side reminder timers (work while app is minimized / SW alive)
const scheduledTimers = new Map();

self.addEventListener('install', (event) => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(APP_SHELL)).catch(() => {})
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req)
        .then((res) => {
          const copy = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put('./index.html', copy));
          return res;
        })
        .catch(() => caches.match('./index.html'))
    );
    return;
  }

  event.respondWith(
    caches.match(req).then((cached) => {
      const networkFetch = fetch(req)
        .then((res) => {
          if (res && res.status === 200 && res.type === 'basic') {
            const copy = res.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(req, copy));
          }
          return res;
        })
        .catch(() => cached);
      return cached || networkFetch;
    })
  );
});

// Receive reminder schedules & immediate show requests from the app
self.addEventListener('message', (event) => {
  const data = event.data;
  if (!data || typeof data !== 'object') return;

  if (data.type === 'SHOW_NOTIFICATION') {
    event.waitUntil(
      self.registration.showNotification(data.title || 'R🤍T · Promemoria', {
        body: data.body || '',
        icon: './icon-192.png',
        badge: './icon-192.png',
        vibrate: [200, 100, 200],
        tag: data.tag || 'rt-reminder',
        renotify: true,
        requireInteraction: true,
        data: { url: './' },
      })
    );
    return;
  }

  if (data.type === 'SYNC_REMINDERS' && Array.isArray(data.reminders)) {
    // Clear previous timers
    for (const timerId of scheduledTimers.values()) {
      clearTimeout(timerId);
    }
    scheduledTimers.clear();

    const now = Date.now();
    for (const r of data.reminders) {
      const delay = r.triggerAt - now;
      // Schedule timers up to 12 hours ahead while SW is running
      if (delay > 0 && delay <= 12 * 60 * 60 * 1000) {
        const tid = setTimeout(() => {
          scheduledTimers.delete(r.id);
          self.registration.showNotification('R🤍T · Promemoria', {
            body: r.body,
            icon: './icon-192.png',
            badge: './icon-192.png',
            vibrate: [200, 100, 200],
            tag: `rt-task-${r.id}`,
            renotify: true,
            requireInteraction: true,
            data: { url: './' },
          });
        }, delay);
        scheduledTimers.set(r.id, tid);
      }
    }
  }
});

// Check IndexedDB reminders on periodic background sync (supported on installed Android PWAs)
async function checkIndexedDbReminders() {
  return new Promise((resolve) => {
    try {
      const req = indexedDB.open('RT_Armadio_DB', 1);
      req.onerror = () => resolve();
      req.onsuccess = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains('dayPlans')) {
          db.close();
          return resolve();
        }
        const now = new Date();
        const y = now.getFullYear();
        const m = String(now.getMonth() + 1).padStart(2, '0');
        const d = String(now.getDate()).padStart(2, '0');
        const todayKey = `${y}-${m}-${d}`;

        const tx = db.transaction('dayPlans', 'readwrite');
        const store = tx.objectStore('dayPlans');
        const getReq = store.get(todayKey);
        getReq.onerror = () => {
          db.close();
          resolve();
        };
        getReq.onsuccess = async () => {
          const plan = getReq.result;
          if (!plan || !Array.isArray(plan.tasks)) {
            db.close();
            return resolve();
          }
          let changed = false;
          const promises = [];
          for (const task of plan.tasks) {
            if (task.done || task.notified || !task.time || task.reminderOffset === 'none') {
              continue;
            }
            const parts = task.time.split(':').map(Number);
            if (parts.length < 2 || Number.isNaN(parts[0]) || Number.isNaN(parts[1])) continue;
            const target = new Date(now.getFullYear(), now.getMonth(), now.getDate(), parts[0], parts[1], 0);
            const trigger = target.getTime() - Number(task.reminderOffset) * 60 * 1000;
            if (now.getTime() >= trigger && now.getTime() <= target.getTime() + 900000) {
              changed = true;
              task.notified = true;
              const offsetLabel =
                task.reminderOffset === '0'
                  ? `Alle ${task.time}`
                  : `Tra ${task.reminderOffset} min (alle ${task.time})`;
              promises.push(
                self.registration.showNotification('R🤍T · Promemoria', {
                  body: `${task.title} — ${offsetLabel}`,
                  icon: './icon-192.png',
                  badge: './icon-192.png',
                  vibrate: [200, 100, 200],
                  tag: `rt-task-${task.id}`,
                  renotify: true,
                  requireInteraction: true,
                  data: { url: './' },
                })
              );
            }
          }
          if (changed) {
            store.put(plan);
          }
          await Promise.all(promises);
          db.close();
          resolve();
        };
      };
    } catch {
      resolve();
    }
  });
}

self.addEventListener('periodicsync', (event) => {
  if (event.tag === 'rt-reminders-check') {
    event.waitUntil(checkIndexedDbReminders());
  }
});

// Tapping a notification opens or focuses the app
self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clients) => {
      for (const client of clients) {
        if ('focus' in client) {
          return client.focus();
        }
      }
      if (self.clients.openWindow) {
        return self.clients.openWindow('./');
      }
    })
  );
});
