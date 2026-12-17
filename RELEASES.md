# Релизы

Выпускается только Android-приложение (`ios26-redesign/`). Десктопная версия
снята с поддержки начиная с 3.1: её код и сборки удалены из репозитория.

| Релиз | Что внутри | Тег указывает на | Состав |
|---|---|---|---|
| 3.0.0 | Android 3.0.0-ios26 + десктоп 3.0.0 | `3a04127` | APK `SchoolDiary_ios26.apk`, `.deb`, `.rpm`, `.msi` |
| 3.0.1 | десктоп 3.0.1 | `d2cc4b3` | `.deb`, `.rpm`, `.msi`, APK `SchoolDiary_3.0.1.apk` |
| 3.0.2 | десктоп 3.0.2 | `db61787` | `.deb`, `.rpm`, `.msi`, APK `SchoolDiary_3.0.2.apk` |
| 3.0.3 | Android 3.0.3 | `0f4c5bb` | APK `SchoolDiary_3.0.3.apk` |
| 3.0.4 | Android 3.0.4 | `0161570` | APK `SchoolDiary_3.0.4.apk` |
| 3.0.5 | десктоп 3.0.5 | `9baf1c1` | `.deb`, `.rpm`, `.msi` |
| 3.0.6 | десктоп 3.0.6 (снят с поддержки) | `e52edb7` | `.deb`, `.rpm`, `.msi` |
| 3.1 | Android 3.1 | тег `v3.1` | APK `SchoolDiary-3.1.apk` |
| 3.1.1 | Android 3.1.1 — вибрация | тег `v3.1.1` | APK `SchoolDiary-3.1.1.apk` |
| 3.1.2 | Android 3.1.2 — скрытые уроки | тег `v3.1.2` | APK `SchoolDiary-3.1.2.apk` |
| 3.1.3 | Android 3.1.3 — анимации | тег `v3.1.3` | APK `SchoolDiary-3.1.3.apk` |
| 3.2 | Android 3.2 — домашка на завтра | тег `v3.2` | APK `SchoolDiary-3.2.apk` |
| 3.2.1 | Android 3.2.1 — ИИ-сбор домашки | тег `v3.2.1` | APK `SchoolDiary-3.2.1.apk` |
| 3.2.2 | Android 3.2.2 — анонс домашки на завтра | тег `v3.2.2` | APK `SchoolDiary-3.2.2.apk` |
| 3.2.3 | Android 3.2.3 — плавная анимация обводки | тег `v3.2.3` | APK `SchoolDiary-3.2.3.apk` |
| 3.3 | Android 3.3 — новогоднее обновление | тег `v3.3` | APK `SchoolDiary-3.3.apk` |

## Как выбрать файл

- **Телефон или планшет:** `SchoolDiary*.apk` из последнего релиза.

## Нумерация

- Android: `versionCode` и `versionName` в `ios26-redesign/app/build.gradle`.

Перед релизом версия поднимается отдельным PR, затем ставится тег `vX.Y.Z`
на коммит из `master` и создаётся релиз с собранным APK.
