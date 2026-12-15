
/* =========================================
   Azure Journal
   New Arrivals & Style Collection
   preview-merchandising.js
========================================= */

(function () {

    "use strict";

    // =====================================
    // 首頁展示設定
    // =====================================

    const CONFIG = {

        newArrivalLimit: 12,

        newArrivalDays: 14,

        scrollBehavior: window.matchMedia(
            "(prefers-reduced-motion: reduce)"
        ).matches ? "auto" : "smooth"

    };

    const $ = id => document.getElementById(id);

    let launchProducts = new Map();

    let styleList = [];

    let styleRelations = new Map();

    let activeStyle = null;

    let newOnly = false;

    let ready = false;

    let loading = false;

    let originalRender = null;

    let originalSelectCategory = null;


    // =====================================
    // 安全文字處理
    // =====================================

    function esc(value) {

        return String(value ?? "")
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;")
            .replace(/'/g, "&#39;");

    }

    function imageURL(value) {

        try {

            const url = new URL(value);

            return url.protocol === "https:"
                ? url.href
                : "";

        } catch {

            return "";

        }

    }

    function formatMoney(value) {

        return "NT$ " +
            Number(value).toLocaleString("zh-TW");

    }


    // =====================================
    // 判斷新品
    // =====================================

    function isNewProduct(product) {

        if (!product || !product.launch_at) {

            return false;

        }

        const launch = new Date(
            product.launch_at
        ).getTime();

        const now = Date.now();

        if (!Number.isFinite(launch)) {

            return false;

        }

        const duration =
            CONFIG.newArrivalDays *
            24 * 60 * 60 * 1000;

        return launch <= now &&
               now < launch + duration;

    }

    function getNewProducts() {

        return Array.from(
            launchProducts.values()
        )
        .filter(isNewProduct)
        .sort((a, b) => {

            const difference =
                new Date(b.launch_at).getTime() -
                new Date(a.launch_at).getTime();

            return difference ||
                Number(b.id) - Number(a.id);

        });

    }


    // =====================================
    // 分頁讀取資料
    // =====================================

    async function fetchRows(
        table,
        columns,
        orderColumns,
        activeOnly = false
    ) {

        const rows = [];

        const pageSize = 500;

        for (
            let start = 0;
            ;
            start += pageSize
        ) {

            let query = db
                .from(table)
                .select(columns);

            if (activeOnly) {

                query = query.eq(
                    "is_active",
                    true
                );

            }

            orderColumns.forEach(column => {

                query = query.order(column);

            });

            const { data, error } =
                await query.range(
                    start,
                    start + pageSize - 1
                );

            if (error) throw error;

            rows.push(...(data || []));

            if (
                !data ||
                data.length < pageSize
            ) break;

        }

        return rows;

    }


    // =====================================
    // 新品及風格專屬 CSS
    // =====================================

    function installStyles() {

        if ($("aj-merch-css")) return;

        const style =
            document.createElement("style");

        style.id = "aj-merch-css";

        style.textContent = `

            #aj-new-section[hidden],
            #aj-style-section[hidden],
            #aj-latest-card[hidden],
            #aj-new-nav[hidden],
            #aj-filter-bar[hidden],
            #aj-more-products[hidden] {
                display: none !important;
            }

            .aj-editorial-section {

                margin: 80px 0;

                scroll-margin-top: 180px;

            }

            .aj-editorial-heading {

                text-align: center;

                margin-bottom: 34px;

            }

            .aj-eyebrow {

                color: #5B86A6;

                font-size: 11px;

                letter-spacing: 4px;

                font-weight: 500;

                margin-bottom: 14px;

            }

            .aj-editorial-heading h2 {

                font-family:
                    "Noto Serif TC",
                    serif;

                font-size:
                    clamp(23px, 3vw, 34px);

                font-weight: 500;

                letter-spacing: 3px;

                color: #102A45;

                margin: 0 0 14px;

            }

            .aj-editorial-heading p {

                font-size: 13px;

                line-height: 1.9;

                letter-spacing: 1px;

                color: #52606D;

                margin: 0;

            }


            /* 新品橫向滑動 */

            .aj-slider {

                position: relative;

            }

            .aj-new-track {

                display: grid;

                grid-auto-flow: column;

                grid-auto-columns:
                    calc((100% - 72px) / 4);

                gap: 24px;

                overflow-x: auto;

                overscroll-behavior-inline: contain;

                scroll-snap-type: x mandatory;

                scrollbar-width: thin;

                scrollbar-color:
                    #9BBFD9 transparent;

                padding: 5px 0 18px;

            }

            .aj-new-track::-webkit-scrollbar {

                height: 4px;

            }

            .aj-new-track::-webkit-scrollbar-thumb {

                background: #9BBFD9;

                border-radius: 10px;

            }

            .aj-new-card {

                min-width: 0;

                scroll-snap-align: start;

            }

            .aj-new-image {

                position: relative;

                display: block;

                aspect-ratio: 4 / 5;

                overflow: hidden;

                background: #E2ECF4;

                border-radius: 5px;

                color: #5B86A6;

                text-decoration: none;

            }

            .aj-new-image img {

                width: 100%;

                height: 100%;

                display: block;

                object-fit: cover;

                transition:
                    transform .7s ease;

            }

            .aj-new-image:hover img {

                transform: scale(1.06);

            }

            .aj-image-placeholder {

                position: absolute;

                inset: 0;

                display: grid;

                place-items: center;

                font-size: 32px;

                color: #9BBFD9;

            }

            .aj-new-badge {

                position: absolute;

                top: 12px;

                left: 12px;

                z-index: 2;

                background: #102A45;

                color: white;

                padding: 7px 12px;

                border-radius: 2px;

                font-size: 10px;

                letter-spacing: 2px;

                pointer-events: none;

            }

            .product-image > .aj-new-badge {

                left: auto;

                right: 12px;

            }

            .aj-new-info {

                padding: 15px 2px 5px;

            }

            .aj-new-number {

                font-family:
                    "Playfair Display",
                    serif;

                color: #5B86A6;

                font-size: 11px;

                letter-spacing: 2px;

            }

            .aj-new-info h3 {

                font-size: 15px;

                font-weight: 500;

                margin: 8px 0;

                line-height: 1.7;

            }

            .aj-new-info h3 a {

                color: #102A45;

                text-decoration: none;

            }

            .aj-new-material {

                font-size: 12px;

                color: #52606D;

                min-height: 18px;

            }

            .aj-new-price {

                color: #102A45;

                font-size: 14px;

                margin-top: 8px;

            }


            /* 滑動控制 */

            .aj-slider-controls {

                display: flex;

                justify-content: flex-end;

                align-items: center;

                gap: 12px;

                margin-bottom: 16px;

            }

            .aj-slider-arrow {

                width: 40px;

                height: 40px;

                border: 1px solid #C7D9E8;

                border-radius: 50%;

                background: white;

                color: #102A45;

                cursor: pointer;

                transition: .25s ease;

            }

            .aj-slider-arrow:hover {

                background: #102A45;

                color: white;

            }

            .aj-slider-arrow:disabled {

                opacity: .35;

                cursor: default;

            }

            .aj-slider-count {

                font-size: 12px;

                color: #5B86A6;

                letter-spacing: 1px;

            }

            .aj-view-all {

                display: block;

                width: fit-content;

                margin: 28px auto 0;

                padding: 13px 26px;

                border: 1px solid #5B86A6;

                background: transparent;

                color: #102A45;

                cursor: pointer;

                letter-spacing: 2px;

                font-size: 12px;

                transition: .3s ease;

            }

            .aj-view-all:hover {

                background: #102A45;

                color: white;

                border-color: #102A45;

            }


            /* 風格選購 */

            .aj-style-grid {

                display: grid;

                grid-template-columns:
                    repeat(5, minmax(0, 1fr));

                gap: 18px;

            }

            .aj-style-card {

                position: relative;

                min-width: 0;

                min-height: 240px;

                overflow: hidden;

                border: 1px solid #C7D9E8;

                border-radius: 5px;

                background:
                    linear-gradient(
                        145deg,
                        #F2F6FA,
                        #C7D9E8
                    );

                padding: 0;

                color: #102A45;

                cursor: pointer;

                text-align: left;

                transition:
                    transform .3s ease,
                    box-shadow .3s ease;

            }

            .aj-style-card:hover {

                transform: translateY(-5px);

                box-shadow:
                    0 12px 30px #102A4512;

            }

            .aj-style-card.active {

                outline: 2px solid #5B86A6;

                outline-offset: 3px;

            }

            .aj-style-card:nth-child(2n) {

                background:
                    linear-gradient(
                        145deg,
                        #FFFFFF,
                        #E2ECF4
                    );

            }

            .aj-style-card:nth-child(3n) {

                background:
                    linear-gradient(
                        145deg,
                        #E2ECF4,
                        #9BBFD9
                    );

            }

            .aj-style-photo {

                position: absolute;

                inset: 0;

                width: 100%;

                height: 100%;

                object-fit: cover;

            }

            .aj-style-card.has-photo::after {

                content: "";

                position: absolute;

                inset: 0;

                background:
                    linear-gradient(
                        transparent 20%,
                        #102A45D9 100%
                    );

            }

            .aj-style-symbol {

                position: absolute;

                top: 30px;

                right: 22px;

                font-size: 46px;

                font-weight: 300;

                color: #5B86A6;

                opacity: .55;

            }

            .aj-style-content {

                position: absolute;

                left: 18px;

                right: 18px;

                bottom: 20px;

                z-index: 2;

            }

            .aj-style-en {

                display: block;

                font-family:
                    "Playfair Display",
                    serif;

                font-style: italic;

                font-size: 23px;

                line-height: 1.2;

                margin-bottom: 10px;

            }

            .aj-style-name {

                display: block;

                font-family:
                    "Noto Serif TC",
                    serif;

                font-size: 16px;

                letter-spacing: 2px;

                margin-bottom: 12px;

            }

            .aj-style-description {

                display: block;

                font-size: 11px;

                line-height: 1.8;

                opacity: .8;

            }

            .aj-style-count {

                display: block;

                font-size: 10px;

                letter-spacing: 1px;

                margin-top: 14px;

            }

            .aj-style-card.has-photo
            .aj-style-content {

                color: white;

            }


            /* 首頁最新商品消息 */

            #aj-latest-card {

                width: 100%;

                display: flex;

                align-items: center;

                gap: 15px;

                padding: 20px;

                text-align: left;

                border: 1px solid #C7D9E8;

                border-radius: 8px;

                background:
                    linear-gradient(
                        135deg,
                        #FFFFFF,
                        #E2ECF4
                    );

                color: #102A45;

                cursor: pointer;

            }

            .aj-latest-label {

                font-size: 10px;

                color: #5B86A6;

                letter-spacing: 2px;

                margin-bottom: 8px;

            }

            .aj-latest-name {

                font-size: 15px;

                font-weight: 500;

                line-height: 1.7;

            }

            .aj-latest-subtitle {

                font-size: 11px;

                color: #52606D;

                margin-top: 7px;

            }

            .aj-latest-image {

                width: 65px;

                height: 78px;

                object-fit: cover;

                border-radius: 4px;

                flex-shrink: 0;

            }

            .aj-announcement-button {

                border: 0;

                background: transparent;

                color: inherit;

                font: inherit;

                cursor: pointer;

                padding: 0 10px;

                line-height: 1.8;

            }

            #aj-new-nav {

                white-space: nowrap;

            }


            /* 目前篩選條件 */

            #aj-filter-bar {

                display: flex;

                flex-wrap: wrap;

                align-items: center;

                justify-content: space-between;

                gap: 12px;

                padding: 15px 18px;

                margin: 0 0 20px;

                background: #E2ECF4;

                border-radius: 5px;

                color: #102A45;

                font-size: 13px;

            }

            #aj-reset-filter {

                border: none;

                background: transparent;

                color: #3A6F94;

                cursor: pointer;

                text-decoration: underline;

                font-size: 12px;

            }

            #aj-more-products {

                margin: 25px auto;

            }


            /* 平板版 */

            @media (max-width: 1000px) {

                .aj-new-track {

                    grid-auto-columns:
                        calc((100% - 40px) / 3);

                    gap: 20px;

                }

                .aj-style-grid {

                    grid-template-columns:
                        repeat(3, minmax(0, 1fr));

                }

            }


            /* 手機版 */

            @media (max-width: 600px) {

                .aj-editorial-section {

                    margin: 50px 0;

                    scroll-margin-top: 150px;

                }

                .aj-editorial-heading {

                    margin-bottom: 24px;

                }

                .aj-editorial-heading h2 {

                    letter-spacing: 1px;

                }

                .aj-new-track {

                    grid-auto-columns:
                        calc((100% - 12px) / 2);

                    gap: 12px;

                }

                .aj-style-grid {

                    grid-template-columns:
                        repeat(2, minmax(0, 1fr));

                    gap: 12px;

                }

                .aj-style-card {

                    min-height: 220px;

                }

                .aj-style-content {

                    left: 14px;

                    right: 14px;

                    bottom: 16px;

                }

                .aj-style-en {

                    font-size: 20px;

                }

                .aj-new-info h3 {

                    font-size: 13px;

                }

                .aj-new-badge {

                    padding: 5px 8px;

                    font-size: 9px;

                }

            }

            @media (
                prefers-reduced-motion: reduce
            ) {

                .aj-style-card,
                .aj-new-image img,
                .aj-view-all,
                .aj-slider-arrow {

                    transition: none;

                }

            }

        `;

        document.head.appendChild(style);

    }


    // =====================================
    // 建立首頁展示區
    // =====================================

    function buildSections() {

        const collection = $("collection");

        if (!collection) return;

        if (!$("aj-new-section")) {

            const section =
                document.createElement("section");

            section.id = "aj-new-section";

            section.className =
                "aj-editorial-section";

            section.hidden = true;

            section.innerHTML = `

                <div class="aj-editorial-heading">

                    <div class="aj-eyebrow">
                        NEW ARRIVALS
                    </div>

                    <h2>新一頁的湛藍日記</h2>

                    <p>
                        每一次相遇，
                        都是值得收藏的微光。
                    </p>

                </div>

                <div class="aj-slider-controls">

                    <span id="aj-slider-count"
                          class="aj-slider-count">
                    </span>

                    <button id="aj-prev"
                            class="aj-slider-arrow"
                            type="button"
                            aria-label="上一組新品">

                        <i class="fa-solid fa-arrow-left"></i>

                    </button>

                    <button id="aj-next"
                            class="aj-slider-arrow"
                            type="button"
                            aria-label="下一組新品">

                        <i class="fa-solid fa-arrow-right"></i>

                    </button>

                </div>

                <div class="aj-slider">

                    <div id="aj-new-track"
                         class="aj-new-track"
                         tabindex="0"
                         aria-label="新品商品列表">

                    </div>

                </div>

                <button id="aj-view-all"
                        class="aj-view-all"
                        type="button">

                    VIEW ALL NEW ARRIVALS

                    <i class="fa-solid fa-arrow-right"></i>

                </button>

            `;

            collection.before(section);

        }

        if (!$("aj-style-section")) {

            const section =
                document.createElement("section");

            section.id = "aj-style-section";

            section.className =
                "aj-editorial-section";

            section.hidden = true;

            section.innerHTML = `

                <div class="aj-editorial-heading">

                    <div class="aj-eyebrow">
                        FIND YOUR STYLE
                    </div>

                    <h2>尋找屬於你的微光</h2>

                    <p>
                        不必被風格定義，
                        只需要找到喜歡的自己。
                    </p>

                </div>

                <div id="aj-style-grid"
                     class="aj-style-grid">

                </div>

            `;

            collection.before(section);

        }


        // 新品導覽按鈕

        if (!$("aj-new-nav")) {

            const button =
                document.createElement("button");

            button.id = "aj-new-nav";

            button.type = "button";

            button.className =
                "category-button";

            button.textContent = "新品上市 ✧";

            button.hidden = true;

            const allButton =
                document.querySelector(
                    '[data-category="all"]'
                );

            if (allButton) {

                allButton.after(button);

            }

        }


        // 目前篩選條件

        if (!$("aj-filter-bar")) {

            const bar =
                document.createElement("div");

            bar.id = "aj-filter-bar";

            bar.hidden = true;

            bar.innerHTML = `

                <span id="aj-filter-text"></span>

                <button id="aj-reset-filter"
                        type="button">

                    清除展示篩選

                </button>

            `;

            $("products-grid").before(bar);

        }


        // 最新商品消息卡片

        if (!$("aj-latest-card")) {

            const card =
                document.createElement("button");

            card.id = "aj-latest-card";

            card.type = "button";

            card.hidden = true;

            const benefits =
                document.querySelector(".benefits");

            if (benefits) {

                benefits.appendChild(card);

            }

        }

    }


    // =====================================
    // 建立新品卡片
    // =====================================

    function newCard(product, index) {

        const image =
            imageURL(product.image_url);

        const link =
            "product.html?id=" +
            encodeURIComponent(product.id);

        return `

            <article class="aj-new-card">

                <a class="aj-new-image"
                   href="${link}">

                    ${
                        image
                        ? `<img src="${esc(image)}"
                                alt="${esc(product.name)}"
                                loading="lazy">`
                        : `<span class="aj-image-placeholder">
                               <i class="fa-regular fa-gem"></i>
                           </span>`
                    }

                    <span class="aj-new-badge">
                        NEW
                    </span>

                </a>

                <div class="aj-new-info">

                    <div class="aj-new-number">

                        ${
                            String(index + 1)
                                .padStart(2, "0")
                        }

                        / NEW ARRIVAL

                    </div>

                    <h3>

                        <a href="${link}">

                            ${esc(product.name)}

                        </a>

                    </h3>

                    <div class="aj-new-material">

                        ${esc(product.material || "")}

                    </div>

                    <div class="aj-new-price">

                        ${formatMoney(product.price)}

                    </div>

                </div>

            </article>

        `;

    }


    // =====================================
    // 更新滑動控制
    // =====================================

    function updateSliderControls() {

        const track = $("aj-new-track");

        if (!track) return;

        const max =
            track.scrollWidth -
            track.clientWidth;

        $("aj-prev").disabled =
            track.scrollLeft <= 2;

        $("aj-next").disabled =
            track.scrollLeft >= max - 2;

    }

    function moveSlider(direction) {

        const track = $("aj-new-track");

        if (!track) return;

        track.scrollBy({

            left:
                direction * track.clientWidth,

            behavior: CONFIG.scrollBehavior

        });

    }


    // =====================================
    // 顯示新品
    // =====================================

    function renderNewArrivals() {

        const allNew = getNewProducts();

        const featured = allNew.slice(
            0,
            CONFIG.newArrivalLimit
        );

        $("aj-new-section").hidden =
            featured.length === 0;

        $("aj-new-nav").hidden =
            featured.length === 0;

        $("aj-new-track").innerHTML =
            featured.map(newCard).join("");

        $("aj-slider-count").textContent =
            featured.length +
            " / " +
            allNew.length +
            " 款新品";

        $("aj-view-all").textContent =
            "探索全部 " +
            allNew.length +
            " 款新品 →";

        requestAnimationFrame(
            updateSliderControls
        );

        renderLatestNews(allNew);

    }


    // =====================================
    // 最新商品消息
    // =====================================

    function renderLatestNews(allNew) {

        const card = $("aj-latest-card");

        const announcement =
            document.querySelector(
                ".announcement"
            );

        if (!card) return;

        if (!allNew.length) {

            card.hidden = true;

            if (announcement) {

                announcement.textContent =
                    "Azure Journal ✧ 韓系冰藍海洋飾品 ｜ Blue Aesthetic Jewelry";

            }

            return;

        }

        const latest = allNew[0];

        const image =
            imageURL(latest.image_url);

        card.hidden = false;

        card.innerHTML = `

            ${
                image
                ? `<img class="aj-latest-image"
                        src="${esc(image)}"
                        alt="${esc(latest.name)}"
                        loading="lazy">`
                : ""
            }

            <div>

                <div class="aj-latest-label">
                    JUST ARRIVED
                </div>

                <div class="aj-latest-name">

                    ${esc(latest.name)}

                </div>

                <div class="aj-latest-subtitle">

                    探索 ${allNew.length} 款新品 →

                </div>

            </div>

        `;

        if (announcement) {

            announcement.innerHTML = `

                <button type="button"
                        class="aj-announcement-button"
                        id="aj-announcement-new">

                    JUST ARRIVED ✧

                    ${esc(latest.name)} 等

                    ${allNew.length} 款新品已上市 →

                </button>

            `;

            $("aj-announcement-new")
                .addEventListener(
                    "click",
                    showAllNew
                );

        }

    }


    // =====================================
    // 顯示風格選購
    // =====================================

    function renderStyles() {

        const container =
            $("aj-style-grid");

        container.replaceChildren();

        $("aj-style-section").hidden =
            styleList.length === 0;

        const symbols = [
            "✧",
            "❋",
            "♡",
            "◇",
            "✦"
        ];

        styleList.forEach((style, index) => {

            const id = String(style.id);

            const relation =
                styleRelations.get(id) ||
                new Set();

            const image =
                imageURL(style.image_url);

            const button =
                document.createElement("button");

            button.type = "button";

            button.className =
                "aj-style-card" +
                (image ? " has-photo" : "");

            button.dataset.styleId = id;

            button.setAttribute(
                "aria-pressed",
                String(activeStyle === id)
            );

            button.innerHTML = `

                ${
                    image
                    ? `<img class="aj-style-photo"
                            src="${esc(image)}"
                            alt=""
                            loading="lazy">`
                    : `<span class="aj-style-symbol"
                             aria-hidden="true">

                           ${
                               symbols[
                                   index % symbols.length
                               ]
                           }

                       </span>`
                }

                <span class="aj-style-content">

                    <span class="aj-style-en">

                        ${esc(style.english_name)}

                    </span>

                    <span class="aj-style-name">

                        ${esc(style.name)}

                    </span>

                    <span class="aj-style-description">

                        ${esc(style.description || "")}

                    </span>

                    <span class="aj-style-count">

                        ${relation.size} 款飾品 →

                    </span>

                </span>

            `;

            button.addEventListener(
                "click",
                () => selectStyle(id)
            );

            container.appendChild(button);

        });

        updateFilterUI();

    }


    // =====================================
    // 篩選條件
    // =====================================

    function resetExistingFilters() {

        $("search-input").value = "";

        selectedTags.clear();

        $("preference-tags")
            .querySelectorAll(".tag")
            .forEach(button => {

                button.classList.remove(
                    "active"
                );

                button.setAttribute(
                    "aria-pressed",
                    "false"
                );

            });

        originalSelectCategory("all");

    }

    function scrollToCollection() {

        $("collection").scrollIntoView({

            behavior: CONFIG.scrollBehavior,

            block: "start"

        });

    }

    function showAllNew() {

        if (!ready) return;

        activeStyle = null;

        newOnly = true;

        resetExistingFilters();

        renderProducts();

        scrollToCollection();

    }

    function selectStyle(id) {

        if (!ready) return;

        newOnly = false;

        activeStyle = String(id);

        resetExistingFilters();

        renderProducts();

        scrollToCollection();

    }

    function clearDisplayFilter() {

        activeStyle = null;

        newOnly = false;

        renderProducts();

    }


    // =====================================
    // 更新篩選畫面
    // =====================================

    function updateFilterUI() {

        const bar = $("aj-filter-bar");

        const text = $("aj-filter-text");

        const nav = $("aj-new-nav");

        if (!bar || !text || !nav) return;

        const style = styleList.find(

            item =>
                String(item.id) === activeStyle

        );

        bar.hidden =
            !newOnly && !style;

        if (newOnly) {

            text.textContent =
                "目前瀏覽：新品上市";

        } else if (style) {

            text.textContent =
                "目前風格：" + style.name;

        } else {

            text.textContent = "";

        }

        nav.classList.toggle(
            "active",
            newOnly
        );

        if (newOnly || style) {

            const allButton =
                document.querySelector(
                    '[data-category="all"]'
                );

            if (allButton) {

                allButton.classList.remove(
                    "active"
                );

            }

        } else {

            document.querySelectorAll(
                "[data-category]"
            ).forEach(button => {

                button.classList.toggle(
                    "active",
                    button.dataset.category ===
                    selectedCategory
                );

            });

        }

        const title = $("category-title");

        if (newOnly) {

            title.textContent =
                selectedCategory === "all"
                ? "最新上市飾品"
                : categoryName(selectedCategory) +
                  " · 新品";

        } else if (style) {

            title.textContent =
                selectedCategory === "all"
                ? style.name + " · 風格選購"
                : style.name + " · " +
                  categoryName(selectedCategory);

        } else {

            title.textContent =
                selectedCategory === "all"
                ? "全部湛藍飾品"
                : categoryName(selectedCategory);

        }

        document.querySelectorAll(
            ".aj-style-card"
        ).forEach(button => {

            const active =
                button.dataset.styleId ===
                activeStyle;

            button.classList.toggle(
                "active",
                active
            );

            button.setAttribute(
                "aria-pressed",
                String(active)
            );

        });

    }


    // =====================================
    // 商品列表 NEW 標籤
    // =====================================

    function addNewBadges() {

        const grid = $("products-grid");

        if (!grid) return;

        grid.querySelectorAll(
            ".product-image"
        ).forEach(link => {

            const url = new URL(
                link.href,
                window.location.href
            );

            const id =
                url.searchParams.get("id");

            const product =
                launchProducts.get(String(id));

            const existing =
                link.querySelector(
                    ".aj-new-badge"
                );

            if (isNewProduct(product)) {

                if (!existing) {

                    const badge =
                        document.createElement(
                            "span"
                        );

                    badge.className =
                        "aj-new-badge";

                    badge.textContent = "NEW";

                    link.appendChild(badge);

                }

            } else if (existing) {

                existing.remove();

            }

        });

    }


    // =====================================
    // 商品列表分批展示
    // =====================================

    const PAGE_SIZE = 24;

    let visibleLimit = PAGE_SIZE;

    function paginateGrid(reset = true) {

        if (reset) {

            visibleLimit = PAGE_SIZE;

        }

        const grid = $("products-grid");

        if (!grid) return;

        let more = $("aj-more-products");

        if (!more) {

            more =
                document.createElement("button");

            more.id = "aj-more-products";

            more.type = "button";

            more.className = "aj-view-all";

            more.hidden = true;

            grid.after(more);

            more.addEventListener(
                "click",
                () => {

                    visibleLimit += PAGE_SIZE;

                    paginateGrid(false);

                }
            );

        }

        const cards = Array.from(
            grid.querySelectorAll(
                ".product-card"
            )
        );

        cards.forEach((card, index) => {

            card.hidden =
                index >= visibleLimit;

            card.style.display =
                index >= visibleLimit
                ? "none"
                : "";

        });

        const remaining = Math.max(
            0,
            cards.length - visibleLimit
        );

        more.hidden = remaining === 0;

        more.textContent =
            "載入更多飾品（剩餘 " +
            remaining +
            " 款）";

    }


    // =====================================
    // 擴充原本商品篩選
    // =====================================

    function connectOriginalFunctions() {

        originalRender = renderProducts;

        originalSelectCategory =
            selectCategory;

        renderProducts = function () {

            if (!ready) {

                originalRender();

                return;

            }

            const originalProducts = products;

            try {

                let filtered =
                    originalProducts.filter(
                        product => {

                            const id =
                                String(product.id);

                            if (newOnly) {

                                if (!isNewProduct(
                                    launchProducts.get(id)
                                )) {

                                    return false;

                                }

                            }

                            if (activeStyle) {

                                const relation =
                                    styleRelations.get(
                                        activeStyle
                                    );

                                if (
                                    !relation ||
                                    !relation.has(id)
                                ) {

                                    return false;

                                }

                            }

                            return true;

                        }
                    );

                if (newOnly) {

                    filtered.sort((a, b) => {

                        const first =
                            launchProducts.get(
                                String(a.id)
                            );

                        const second =
                            launchProducts.get(
                                String(b.id)
                            );

                        return (
                            new Date(
                                second.launch_at
                            ).getTime() -
                            new Date(
                                first.launch_at
                            ).getTime()
                        ) || (
                            Number(b.id) -
                            Number(a.id)
                        );

                    });

                }

                products = filtered;

                originalRender();

            } finally {

                products = originalProducts;

            }

            updateFilterUI();

            addNewBadges();

            paginateGrid();

        };


        selectCategory = function (id) {

            if (String(id) === "all") {

                activeStyle = null;

                newOnly = false;

            }

            originalSelectCategory(id);

        };

    }


    // =====================================
    // 讀取 Supabase 展示資料
    // =====================================

    async function loadMerchandising() {

        if (loading) return;

        loading = true;

        try {

            const result =
                await Promise.all([

                    fetchRows(
                        "products",
                        "id,name,price,material,image_url,category_id,launch_at",
                        ["id"],
                        true
                    ),

                    fetchRows(
                        "styles",
                        "id,name,english_name,description,image_url,sort_order",
                        ["sort_order", "id"],
                        true
                    ),

                    fetchRows(
                        "product_styles",
                        "product_id,style_id",
                        ["product_id", "style_id"]
                    )

                ]);

            launchProducts = new Map(

                result[0].map(product => [

                    String(product.id),

                    product

                ])

            );

            styleList = result[1];

            styleRelations = new Map();

            const activeStyleIds = new Set(

                styleList.map(
                    style => String(style.id)
                )

            );

            result[2].forEach(relation => {

                const styleId =
                    String(relation.style_id);

                const productId =
                    String(relation.product_id);

                if (
                    !activeStyleIds.has(styleId) ||
                    !launchProducts.has(productId)
                ) {

                    return;

                }

                if (!styleRelations.has(styleId)) {

                    styleRelations.set(
                        styleId,
                        new Set()
                    );

                }

                styleRelations
                    .get(styleId)
                    .add(productId);

            });

            if (
                activeStyle &&
                !activeStyleIds.has(activeStyle)
            ) {

                activeStyle = null;

            }

            ready = true;

            renderNewArrivals();

            renderStyles();

            // 原商品資料已載入時才重繪，
            // 避免覆蓋原本的載入提示。

            if (products.length > 0) {

                renderProducts();

            }

        } catch (error) {

            console.error(
                "新品與風格讀取失敗：",
                error
            );

            // 不影響原本的購物功能

            if (!ready) {

                $("aj-new-section").hidden = true;

                $("aj-style-section").hidden = true;

                $("aj-new-nav").hidden = true;

                $("aj-latest-card").hidden = true;

            }

        } finally {

            loading = false;

        }

    }


    // =====================================
    // 綁定操作
    // =====================================

    function bindEvents() {

        $("aj-prev").addEventListener(
            "click",
            () => moveSlider(-1)
        );

        $("aj-next").addEventListener(
            "click",
            () => moveSlider(1)
        );

        $("aj-new-track").addEventListener(
            "scroll",
            updateSliderControls,
            { passive: true }
        );

        $("aj-view-all").addEventListener(
            "click",
            showAllNew
        );

        $("aj-new-nav").addEventListener(
            "click",
            showAllNew
        );

        $("aj-latest-card").addEventListener(
            "click",
            showAllNew
        );

        $("aj-reset-filter").addEventListener(
            "click",
            clearDisplayFilter
        );

        $("explore-button").addEventListener(
            "click",
            clearDisplayFilter,
            true
        );

        window.addEventListener(
            "resize",
            updateSliderControls
        );

        window.addEventListener(
            "pageshow",
            event => {

                if (event.persisted) {

                    loadMerchandising();

                }

            }
        );

        // 定期重新判斷新品期限。
        // 不會每分鐘重新查詢資料庫。

        window.setInterval(() => {

            if (!ready || document.hidden) {

                return;

            }

            renderNewArrivals();

            if (newOnly) {

                renderProducts();

            } else {

                addNewBadges();

            }

        }, 60000);

    }


    // =====================================
    // 初始化
    // =====================================

    function initialize() {

        if (
            !$("collection") ||
            !$("products-grid")
        ) return;

        if (
            typeof renderProducts !== "function" ||
            typeof selectCategory !== "function"
        ) {

            console.error(
                "找不到原本的商品展示功能"
            );

            return;

        }

        installStyles();

        buildSections();

        connectOriginalFunctions();

        bindEvents();

        loadMerchandising();

    }

    if (document.readyState === "loading") {

        document.addEventListener(
            "DOMContentLoaded",
            initialize
        );

    } else {

        initialize();

    }

})();
