# Сборка мобильного релиза через GitHub Actions

Workflow [`.github/workflows/mobile-build.yml`](../.github/workflows/mobile-build.yml) собирает Android на GitHub Ubuntu runner и iOS на macOS runner. Пошаговые сведения о секретах и условиях сборки есть в [`ci/README-CI.md`](../ci/README-CI.md).

Ручной запуск или prerelease-тег без секретов подписи проверяет сборку и создаёт Android debug APK и неподписанный iOS archive. Полные секреты позволяют собирать подписанные пакеты для соответствующей платформы. Частичный набор секретов приводит к ошибке. Стабильный тег версии без дефиса требует полных комплектов Android и iOS secrets; если любой комплект неполон, соответствующая job завершается ошибкой.

## 1. Подготовить ключи и учётные данные

Для Android создайте keystore один раз командой `keytool` из JDK 17:

```bash
keytool -genkey -v -keystore aet-release.keystore -alias aet \
  -keyalg RSA -keysize 2048 -validity 10000
```

Сохраните keystore и пароли в надёжном месте с резервной копией. Потеря Android signing key может помешать выпускать обновления. Не добавляйте keystore или пароли в репозиторий.

Создайте в GitHub **Settings → Secrets and variables → Actions** эти четыре Android secrets:

| Secret | Значение |
|---|---|
| `ANDROID_KEYSTORE_BASE64` | Keystore, закодированный одной строкой в base64 |
| `ANDROID_KEYSTORE_PASSWORD` | Пароль keystore |
| `ANDROID_KEY_ALIAS` | Alias ключа, например `aet` |
| `ANDROID_KEY_PASSWORD` | Пароль ключа |

Кодирование keystore в base64:

```bash
# macOS
base64 -i aet-release.keystore | tr -d '\n' | pbcopy

# Linux
base64 -w0 aet-release.keystore
```

Для подписанного iOS IPA добавьте ещё четыре App Store Connect secrets:

| Secret | Значение |
|---|---|
| `ASC_API_KEY_P8` | App Store Connect `.p8` key в base64 |
| `ASC_KEY_ID` | Key ID |
| `ASC_ISSUER_ID` | Issuer ID |
| `APPLE_TEAM_ID` | Apple Developer Team ID |

До сборки iOS создайте запись приложения в App Store Connect с Bundle ID `com.aiteacher.app`. Инструкции о получении этих значений есть в `ci/README-CI.md`.

## 2. Выбрать запуск

Для проверки компиляции откройте **Actions → Mobile Build (Android APK + iOS Archive) → Run workflow**. Без signing secrets workflow выдаст только `android-debug-apk` и `ios-unsigned-archive`. Если для платформы заполнена лишь часть её secrets, job завершится ошибкой.

Prerelease-тег, например `v1.0.2-rc.1`, тоже запускает compile-only сборку при отсутствии secrets. Теги с дефисом не загружают IPA в TestFlight.

Стабильный релизный тег имеет формат без дефиса, например `v1.0.2`. Используйте только новую, ещё не занятую версию и пушьте тег после прохождения принятого release checklist. Для успешной стабильной сборки нужны все четыре Android secrets и все четыре iOS secrets. Ошибка подписи или provisioning также остановит соответствующую job.

```bash
# Замените версию на утверждённую и ещё не использованную
# git tag vX.Y.Z
# git push origin vX.Y.Z
```

Автозагрузка в TestFlight необязательна. Для неё задайте Actions variable `UPLOAD_TO_TESTFLIGHT=true`; требуется стабильный тег и корректная App Store Connect запись.

## 3. Скачать артефакты

Откройте завершившийся запуск в **Actions → Artifacts**. Возможные артефакты:

- `android-debug-apk` — тестовый `app-debug.apk`, подписанный debug-ключом, не release-ключом;
- `android-release` — подписанные `app-release.apk` и `app-release.aab`;
- `ios-unsigned-archive` — неподписанный `.xcarchive` для проверки компиляции;
- `ios-ipa` — подписанный IPA.

Наличие артефакта зависит от успешной сборки и настроенных secrets. GitHub отдаёт архивы как ZIP; распакуйте его, чтобы получить файлы сборки.

## 4. Установка и публикация

Debug APK предназначен для тестирования, а не для публикации в магазине. Подписанный APK можно установить для внутреннего тестирования. Для Google Play загрузите подписанный AAB через Play Console.

Для App Store Connect или TestFlight нужен подписанный IPA и созданная запись приложения. Публикацию и загрузку в магазины выполняет владелец учётной записи после проверки лицензий, приватности, notices и release checklist.

## Диагностика

| Результат | Что проверить |
|---|---|
| Есть только debug APK и unsigned archive | Ручной запуск или prerelease без полных secrets создаёт compile-only артефакты. |
| Стабильный тег завершился до сборки | Проверьте наличие всех четырёх Android и всех четырёх iOS secrets. Не вставляйте значения в чат или PR. |
| Ошибка keystore или пароля | Проверьте base64 без переносов строки, пароль хранилища, alias и пароль ключа. |
| iOS archive не экспортируется в IPA | Проверьте App Store Connect app record, Bundle ID `com.aiteacher.app`, Team ID и роль API key. |
| IPA не отправлен в TestFlight | Нужны стабильный тег, успешная подпись IPA и `UPLOAD_TO_TESTFLIGHT=true`. |
