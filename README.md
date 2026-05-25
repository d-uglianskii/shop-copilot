# ShopCopilot 🛍️

AI-помощник для поиска товаров по AliExpress, Temu, Amazon и другим маркетплейсам.

---

## Локальный запуск

```bash
npm install
cp .env.example .env
# Вставь VITE_SERPAPI_KEY в .env
npm run dev
```

---

## Деплой на Vercel (5 минут)

### 1. Залей на GitHub

```bash
git init
git add .
git commit -m "init"
# Создай репо на github.com, затем:
git remote add origin https://github.com/d-uglianskii/shop-copilot.git
git push -u origin main
```

### 2. Подключи к Vercel

1. Зайди на **https://vercel.com** → Sign up с GitHub
2. New Project → выбери репо `shop-copilot`
3. Framework Preset: **Vite** (определится автоматически)
4. **Environment Variables** → добавь:
   - `SERPAPI_KEY` = `твой_ключ` *(без VITE_ — это серверная переменная)*
5. Deploy → через 1 минуту получишь URL типа `https://shop-copilot-xyz.vercel.app`

### 3. Готово

Vercel автоматически:
- Проксирует `/serpapi/*` через serverless function (файл `api/serpapi.ts`)
- Раздаёт PWA с service worker

---

## PWA — установка на телефон

После деплоя открой сайт в Chrome на телефоне:
- Android: появится баннер "Добавить на главный экран" или через меню ⋮ → "Установить приложение"
- iOS (Safari): Поделиться → "На экран «Домой»"

Приложение запустится как нативное — без адресной строки, в своём окне.

---

## Мобильная обёртка (Capacitor)

Если нужен `.apk` / `.ipa` вместо PWA:

```bash
npm install @capacitor/core @capacitor/cli @capacitor/android @capacitor/ios

npx cap init ShopCopilot com.shopcopliot.app --web-dir dist
npm run build
npx cap add android   # или ios
npx cap sync
npx cap open android  # откроет Android Studio
```

В Android Studio: Build → Generate Signed APK.

---

## Стек

- React 18 + TypeScript + Vite
- RTK (Redux Toolkit) + React Router
- FSD архитектура
- SerpAPI (Google Shopping + AliExpress + Temu)
- PWA (vite-plugin-pwa + Workbox)
- Vercel Serverless Functions (proxy)
