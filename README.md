# Ananas Rent — витрина сайта

Финальная версия дизайна с **четвёртым вариантом карточек каталога**. Другие варианты и переключатель между ними убраны.

Текущий тестовый сайт: **https://ananas.arok.pro/**

Проект полностью автономный: исходники, готовые HTML-файлы, изображения, шрифты, тестовые данные и резервная копия версии 0.9 находятся в этом репозитории. Для локального просмотра не нужны база данных, API-ключи или установка npm-зависимостей.

> В каталоге используются демонстрационные байки, цены, даты и отзывы. Заявки в этой сборке тестовые: сайт не подключён к боевой базе проката. Для проверки формы используйте вымышленные имя и контакт.

## 1. Как восстановить проект у себя

Нужны только **Git** и **Node.js 22 или новее**. Подойдут Windows, macOS или Linux.

Проверьте версии:

```sh
git --version
node --version
```

Скачайте проект и перейдите в его папку:

```sh
git clone https://github.com/KapustaKapusta/ananas-rent-storefront.git
cd ananas-rent-storefront
```

Если репозиторий уже скачан раньше, получите последнюю версию:

```sh
git pull origin main
```

### Запуск с локальным сервером

Из корня проекта выполните:

```sh
npm run dev
```

Откройте в браузере:

```text
http://127.0.0.1:4173/?lang=ru
```

Остановить сервер можно сочетанием **Ctrl+C** в том же терминале.

Если порт 4173 занят, выберите другой, например 7100:

```sh
npm run dev -- --port 7100
```

Тогда адрес будет `http://127.0.0.1:7100/?lang=ru`.

Команда `npm install` не нужна: у проекта нет внешних npm-зависимостей.

### Просмотр без Node.js

Готовая сборка уже лежит в `dist/`. Можно скачать репозиторий как ZIP на GitHub, распаковать его и открыть `dist/index.html` в Chrome или Edge.

Файлы `terms.html`, `rides.html` и `guide.html` должны оставаться рядом с `index.html`, чтобы работали переходы между страницами.

## 2. Как собрать сайт заново

После любых изменений выполните:

```sh
npm run build
```

Сборка полностью очищает и заново создаёт папку `dist/`. В ней должно быть ровно пять HTML-файлов:

| Файл | Назначение |
|---|---|
| `index.html` | Главная страница, четвёртый вариант карточек |
| `cards-04.html` | Та же главная по сохранённому прямому адресу |
| `terms.html` | Условия проката |
| `rides.html` | Маршруты из Паттайи |
| `guide.html` | Короткая памятка райдера |

Все стили, скрипты, шрифты и изображения встроены в HTML. Поэтому сборку можно размещать на обычном статическом хостинге без Node.js.

## 3. Что где редактировать

Для текущего дизайна меняйте файлы в `preview/`, затем запускайте `npm run build`.

| Задача | Файл |
|---|---|
| Общий вид, шапка, каталог, отступы, фоны, футер | `preview/site-enhancements.css` |
| Четвёртый вариант карточек и его мобильная версия | `preview/card-variants.css` |
| Страница открытого байка, галерея и календарь | `preview/listing-enhancements.css` |
| Главный экран, преимущества, памятка, отзывы, хлебные крошки | `preview/content-blocks.mjs` |
| Интерактивность галереи, отзывов, контактов и памятки | `preview/listing-ui.js` |
| Тестовые байки, даты, цены и ответы формы | `preview/fixtures.js` |
| Правила сборки HTML | `preview/build.mjs` |
| Локальный сервер | `preview/server.mjs` |
| Дополнительные фотографии тестового байка | `preview/assets/` |

Папка `site/` содержит исходный снимок рабочей витрины `booking-receipt-20261127`, из которого собирается демонстрационная версия. Не переносите текущие правки дизайна прямо в `site/rent-pilot/`: сначала меняйте `preview/`, иначе следующая сборка затрёт изменения.

`dist/` — готовый результат сборки. Его можно публиковать, но удобнее редактировать исходники и собирать его заново.

## 4. Что проверить после изменений

Проверьте сайт минимум на ширинах **390 px** и **1440 px**. Для широких экранов полезно дополнительно проверить 1920 px: максимальная ширина контента — 1600 px.

1. На главной открывается четвёртый вариант карточек, переключателя дизайнов нет.
2. RU/EN переключается на всех страницах.
3. Категории каталога фильтруют технику.
4. На компьютере клик по карточке открывает выбранный байк.
5. На мобильном карточки прокручиваются пальцем, цены и кнопки помещаются на экране.
6. На странице байка работают фотографии, календарь и расчёт аренды.
7. В калькуляторе проверяются модель, срок, даты, итог, залог и доставка.
8. Форма принимает тестовую заявку и показывает квитанцию.
9. «Условия проката», «Куда съездить» и «Памятка райдера» открываются из меню или футера.
10. В памятке раскрываются шесть пунктов; одновременно открыт только один.
11. Кнопки Telegram, WhatsApp и телефона ведут на указанные контакты.
12. В консоли браузера нет ошибок, а страница не прокручивается горизонтально.

Быстрая техническая проверка:

```sh
npm run build
node --check preview/build.mjs
node --check preview/content-blocks.mjs
node --check preview/listing-ui.js
node --check preview/server.mjs
```

## 5. Как развернуть на текущем сервере

Ниже предполагается, что у вас есть SSH-доступ к `root@ananas.arok.pro`, а Nginx уже настроен на папку `/var/www/ananas.arok.pro/`.

Сначала соберите сайт на своём компьютере:

```sh
npm run build
```

Перед обновлением можно сохранить текущую серверную копию:

```sh
ssh root@ananas.arok.pro "cp -a /var/www/ananas.arok.pro /var/www/ananas.arok.pro.before-update"
```

Загрузите новые файлы и удалите страницы старых вариантов:

```sh
scp -r dist/. root@ananas.arok.pro:/var/www/ananas.arok.pro/
ssh root@ananas.arok.pro "rm -f /var/www/ananas.arok.pro/preview.html /var/www/ananas.arok.pro/cards-01.html /var/www/ananas.arok.pro/cards-02.html /var/www/ananas.arok.pro/cards-03.html /var/www/ananas.arok.pro/cards-03b.html"
ssh root@ananas.arok.pro "chown -R www-data:www-data /var/www/ananas.arok.pro"
```

Проверьте результат:

```sh
curl -I https://ananas.arok.pro/
curl -I https://ananas.arok.pro/guide.html
```

Обе команды должны вернуть `HTTP/2 200` или `HTTP/1.1 200`. Затем откройте сайт в браузере и проверьте главную, карточку байка и памятку.

## 6. Как развернуть на новом сервере с Ubuntu и Nginx

1. Создайте DNS-запись домена на IP нового сервера.
2. Установите Nginx:

```sh
sudo apt update
sudo apt install -y nginx
```

3. Создайте папку сайта:

```sh
sudo mkdir -p /var/www/ananas.arok.pro
sudo chown -R "$USER":"$USER" /var/www/ananas.arok.pro
```

4. Со своего компьютера загрузите готовую сборку:

```sh
scp -r dist/. root@IP_СЕРВЕРА:/var/www/ananas.arok.pro/
```

5. Создайте конфигурацию `/etc/nginx/sites-available/ananas.arok.pro`:

```nginx
server {
    listen 80;
    listen [::]:80;
    server_name ananas.arok.pro;

    root /var/www/ananas.arok.pro;
    index index.html;

    location / {
        try_files $uri $uri/ =404;
    }
}
```

6. Включите конфигурацию и проверьте Nginx:

```sh
sudo ln -s /etc/nginx/sites-available/ananas.arok.pro /etc/nginx/sites-enabled/ananas.arok.pro
sudo nginx -t
sudo systemctl reload nginx
sudo chown -R www-data:www-data /var/www/ananas.arok.pro
```

Если символическая ссылка уже существует, повторно создавать её не нужно.

7. После проверки HTTP подключите HTTPS, например через Certbot:

```sh
sudo apt install -y certbot python3-certbot-nginx
sudo certbot --nginx -d ananas.arok.pro
```

## 7. Как восстановить резервную версию 0.9

Архив `backups/ananas-v0.9.zip` содержит состояние проекта до последних правок памятки и оформления. В нём сохранены прежние варианты карточек и готовая папка `dist/`.

Распакуйте архив в отдельную папку:

```sh
mkdir -p backups/ananas-v0.9
unzip backups/ananas-v0.9.zip -d backups/ananas-v0.9
```

Для локального просмотра откройте:

```text
backups/ananas-v0.9/dist/index.html
```

Чтобы временно опубликовать эту версию на сервере, сначала сохраните текущую, затем загрузите старую сборку:

```sh
ssh root@ananas.arok.pro "cp -a /var/www/ananas.arok.pro /var/www/ananas.arok.pro.before-rollback"
scp -r backups/ananas-v0.9/dist/. root@ananas.arok.pro:/var/www/ananas.arok.pro/
ssh root@ananas.arok.pro "chown -R www-data:www-data /var/www/ananas.arok.pro"
```

На исходном сервере также сохранены каталог `/var/www/ananas.arok.pro.v0.9` и конфигурация `/etc/nginx/sites-available/ananas.arok.pro.v0.9`. Они не перезаписываются при обычном обновлении.

## 8. Как сохранить свои изменения в GitHub

После проверки выполните:

```sh
git add .
git commit -m "Update Ananas storefront"
git push origin main
```

Перед коммитом посмотрите список файлов командой `git status`. Не добавляйте в репозиторий пароли, SSH-ключи и файлы `.env`.

## 9. Просмотр через GitHub Codespaces

1. Откройте [Codespaces для этого репозитория](https://codespaces.new/KapustaKapusta/ananas-rent-storefront).
2. Создайте среду из ветки `main`.
3. Дождитесь запуска проекта и откройте порт **4173** на вкладке **Ports**.
4. После просмотра остановите Codespace, чтобы не расходовать квоту.

GitHub Actions также собирает проект и прикладывает архив **design-preview** с мобильным и десктопным снимками. В архиве открывайте `index.html`.
