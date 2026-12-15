# Changelog

Формат — [Keep a Changelog](https://keepachangelog.com/ru/1.1.0/), версии — [SemVer](https://semver.org/lang/ru/).

## [Unreleased]

### Added
- План содержания, таблица сохранения URL и инвентаризация исходников с проверкой экспорта WebP и AVIF.
- Аудит четырёх страниц Astra, изолированная проверка в Playwright и axe-core, исходные замеры Lighthouse и критерии завершения ночного этапа.
- Рабочий процесс Codex с журналом передачи задач, локальными проверками, Git hooks и отправкой этапов в черновик PR.
- Проверка локальных страниц и sitemap, тесты правил публикации, временное предотвращение сна Windows при питании от сети.

### Changed
- Подтверждён перенос сайта в локальную среду. WordPress, Mailpit и phpMyAdmin привязаны к loopback, автоматический WP-Cron локально выключен.

### Исходная настройка
- Локальная среда разработки на Docker Compose: WordPress 6.9 (PHP 8.3), MariaDB 11.4, WP-CLI, phpMyAdmin, Mailpit.
- mu-plugin `local-mailpit`: перехват всей почты WordPress в локальной среде.
- Регламент работы AI-агента (`CLAUDE.md`), MCP-серверы Playwright и Windows.
- CI на GitHub Actions: проверка `docker-compose.yml` и синтаксиса PHP.
- ADR 0001–0003: WordPress как CMS, блочная тема вместо конструктора, Docker-окружение.
