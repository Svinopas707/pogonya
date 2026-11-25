'use strict';
// Площадка: GamePush (gamepush.com). Сохранение в облаке, реклама, таблица лидеров, достижения одним SDK.
// Без ключей игра идёт сама: сохранение в браузере, рекламы нет. Для проверки без площадки: ?sdkmock.

// Ключи проекта из панели GamePush: «Проект → Настройки → Публичная зона». Оба значения публичные.
const GP_CONFIG = {
  projectId: '',
  publicToken: '',
};

// Запасной путь, если ключей GamePush нет (сборка .\build.ps1 -Pikabu): SDK Пикабу Игр напрямую
// (games.pikabu.ru/sdk/docs). Там есть сохранения, реклама и покупки, таблицы лидеров и достижений нет.
const Platform = (() => {
  const GP_URLS = ['https://gs.eponesh.com/sdk/game-score.js', 'https://s3.gamepush.com/files/gs/sdk/game-score.js', 'https://gamepush.com/sdk/game-score.js'];
  const PKB_URL = 'https://games.pikabu.ru/sdk/sdk.js', PKB_KEY = 'kopeyka-save';
  let gp = null, sdk = null, mock = /[?&]sdkmock/.test(location.search), flushT = 0, pauseCb = null;
  // Пикабу: товары и покупки приходят асинхронно, держим копию, чтобы price/has/pending отвечали сразу
  let pkbProducts = [], pkbOwned = new Set(), pkbPending = [];
  const timeout = (p, ms) => Promise.race([p, new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), ms))]);
  const loadScript = src => new Promise((res, rej) => { const s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = () => { s.remove(); rej(new Error('load ' + src)); }; document.head.append(s); });
  const gpOn = () => !!(GP_CONFIG.projectId && GP_CONFIG.publicToken);
  const embedded = (() => { try { return window.top !== window; } catch (e) { return true; } })();
  async function connectPikabu() {
    await timeout(loadScript(PKB_URL), 6000); if (!window.PkbSDK) throw new Error('no PkbSDK');
    const s = await timeout(window.PkbSDK.init(), 6000);
    try {
      if (s.store) {
        pkbProducts = await s.store.getProducts();
        for (const p of await s.store.getPurchases()) { if (p.isConsumable) pkbPending.push(p); else pkbOwned.add(p.productId); }
      }
    } catch (e) { }
    return s;
  }
  // реклама Пикабу: проверка перед каждым показом, как просит документация
  async function pkbAd(kind) { const ad = sdk.ads[kind]; if (!ad || !ad.isSupported || !(await ad.canShow())) return null; return await ad.show(); }

  async function connectGP() {
    const ready = new Promise(res => { window.onGPInit = g => res(g); });
    const q = `?projectId=${encodeURIComponent(GP_CONFIG.projectId)}&publicToken=${encodeURIComponent(GP_CONFIG.publicToken)}&callback=onGPInit`;
    for (const u of GP_URLS) { try { await timeout(loadScript(u + q), 6000); break; } catch (e) { } }
    const g = await timeout(ready, 8000);
    await timeout(g.player.ready, 8000);
    g.on('pause', () => pauseCb && pauseCb(true)); g.on('resume', () => pauseCb && pauseCb(false));
    return g;
  }

  return {
    get active() { return !!(gp || sdk); },
    get hasAds() { return !!(gp || sdk) || mock; },
    get hasBoard() { return !!gp || mock; },
    async connect() {
      if (gpOn()) { try { gp = await connectGP(); return true; } catch (e) { gp = null; } }
      if (!embedded) return false;
      try { sdk = await connectPikabu(); return true; } catch (e) { sdk = null; return false; }
    },
    onPause(cb) { pauseCb = cb; },
    ready() { try { if (gp) gp.gameStart(); else if (sdk) sdk.gameStarted(); } catch (e) { } },
    gameplay(on) { try { if (gp) on ? gp.gameplayStart() : gp.gameplayStop(); } catch (e) { } },
    // GamePush: поле игрока save (строка), заводится в панели «Игроки → Поля». Пикабу: ключ kopeyka-save в sdk.storage
    cloudLoad() { try { if (gp) return gp.player.get('save') || null; return sdk ? sdk.storage.get(PKB_KEY) ?? null : null; } catch (e) { return null; } },
    cloudSave(json, now) {
      if (!gp && !sdk) return;
      try { if (gp) gp.player.set('save', json); else sdk.storage.set(PKB_KEY, json); } catch (e) { return; }
      if (now || performance.now() - flushT > 30000) { flushT = performance.now(); (gp ? gp.player.sync() : sdk.storage.flush()).catch(() => { }); }
    },
    // рекорд в секундах в стандартное поле score, по нему таблица лидеров
    setScore(sec) { if (!gp) return; try { if (sec > (gp.player.score || 0)) { gp.player.set('score', sec); gp.player.sync().catch(() => { }); } } catch (e) { } },
    openBoard() {
      if (mock) { alert('Тут откроется таблица лидеров GamePush'); return; }
      try { if (gp) gp.leaderboard.open({ orderBy: ['score'], order: 'DESC', limit: 20, withMe: 'last' }); } catch (e) { }
    },
    async rewarded() {
      if (mock) { await new Promise(r => setTimeout(r, 1000)); return true; }
      try {
        if (gp) return (await gp.ads.showRewardedVideo()) === true;
        if (sdk) { const r = await pkbAd('rewarded'); return !!(r && r.rendered && r.reward === true); }
        return false;
      } catch (e) { return false; }
    },
    async fullscreen() {
      if (mock) { await new Promise(r => setTimeout(r, 400)); return; }
      try {
        if (gp && gp.ads.isFullscreenAvailable) await gp.ads.showFullscreen({ showCountdownOverlay: true });
        else if (sdk) await pkbAd('fullscreen'); // Пикабу сам не даёт показывать чаще раза в 120 с
      } catch (e) { }
    },
    // теги достижений в панели совпадают с ключами ACH в game.js
    unlock(tag) { if (!gp) return; try { if (!gp.achievements.has(tag)) gp.achievements.unlock({ tag }).catch(() => { }); } catch (e) { } },

    // ---- покупки: товары заводятся в панели «Покупки» с тегами из SHOP в game.js ----
    get canPay() { if (mock) return true; try { return !!(gp && gp.payments.isAvailable) || !!(sdk && sdk.store && pkbProducts.length); } catch (e) { return false; } },
    // цена товара строкой, например «79 ₽» или «15 Голосов». На Пикабу id товаров в Студии совпадают с тегами SHOP
    price(tag) {
      if (mock) return { STARTER: '99 ₽', TALON_S: '49 ₽', TALON_M: '129 ₽', TALON_L: '249 ₽', NO_ADS: '199 ₽' }[tag] || '99 ₽';
      try {
        if (sdk) { const p = pkbProducts.find(p => p.id === tag); return p ? p.formattedPrice : null; }
        const p = gp && gp.payments.products.find(p => p.tag === tag); return p ? `${p.price} ${p.currencySymbol || ''}`.trim() : null;
      } catch (e) { return null; }
    },
    async buy(tag) {
      if (mock) return confirm('Тестовая покупка ' + tag + '?');
      try {
        if (gp) { const r = await gp.payments.purchase({ tag }); return !!(r && r.purchase); }
        if (!sdk) return false;
        const r = await sdk.store.purchase({ productId: tag });
        if (r && r.success) { if (r.purchase.isConsumable) pkbPending.push(r.purchase); else pkbOwned.add(tag); return true; }
        if (r && r.reason === 'NON_CONSUMABLE_ALREADY_OWNED') { pkbOwned.add(tag); return true; }
        return false;
      } catch (e) { return false; }
    },
    // разовые товары (талоны) списываются сразу после выдачи и сохранения.
    // Пикабу советует подтверждать покупку на своём сервере; сервера у игры нет, поэтому списываем сразу после облачного сохранения
    async consume(tag) {
      try {
        if (gp) { await gp.player.sync(); await gp.payments.consume({ tag }); return; }
        if (!sdk) return;
        const i = pkbPending.findIndex(p => p.productId === tag); if (i < 0) return;
        const p = pkbPending.splice(i, 1)[0];
        await sdk.storage.flush(); await sdk.store.consumePurchase(p.purchaseId);
      } catch (e) { }
    },
    has(tag) { try { if (sdk) return pkbOwned.has(tag); return !!(gp && gp.payments.has(tag)); } catch (e) { return false; } },
    // талоны, купленные, но не выданные (вылет во время оплаты): выдать при запуске
    pending() {
      try {
        if (sdk) return pkbPending.map(p => p.productId).filter(t => t && t.startsWith('TALON_'));
        return gp ? gp.payments.purchases.map(p => p.tag).filter(t => t && t.startsWith('TALON_')) : [];
      } catch (e) { return []; }
    },

    // ---- реклама ----
    sticky(on) {
      if (!gp) return;
      try { if (on) { if (gp.ads.isStickyAvailable && !gp.ads.isStickyPlaying) gp.ads.showSticky(); } else gp.ads.closeSticky(); } catch (e) { }
    },
    async preloader() {
      try {
        if (gp && gp.ads.isPreloaderAvailable) await gp.ads.showPreloader();
        else if (sdk) await pkbAd('preloader'); // Пикабу: только на телефонах и только до gameStarted()
      } catch (e) { }
    },
  };
})();
