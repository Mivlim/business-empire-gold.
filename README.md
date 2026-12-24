# Business Empire: RichMan Gold (Mobile)

Экономический симулятор-песочница на базе **React + TypeScript + Tailwind CSS + Zustand + Capacitor** с автоматической облачной сборкой Android `.apk` через GitHub Actions (без установки Android Studio).

## Как получить `.apk` на телефон через GitHub

1. Распакуйте этот архив и загрузите **все файлы и папки** (включая скрытую папку `.github/workflows/build-apk.yml`) в новый репозиторий на GitHub (ветка `main`).
2. Один раз откройте в репозитории **Settings → Actions → General → Workflow permissions**, выберите **Read and write permissions** и нажмите **Save**.
3. Перейдите во вкладку **Actions** — сборка **Build Android APK** запустится автоматически (или нажмите **Run workflow**). Через 3–5 минут появится зелёная галочка.
4. Откройте раздел **Releases** в репозитории прямо с телефона и скачайте готовый файл **`BusinessEmpireGold.apk`**.
