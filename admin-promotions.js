
(() => {
    "use strict";

    let promotions = [];
    let products = [];
    let categories = [];
    let codes = [];
    let usages = [];
    let shipping = [];
    let productLinks = [];
    let categoryLinks = [];
    let editingId = null;
    let editingCodeId = null;
    let busy = false;

    const $ = id => document.getElementById(id);

    const types = {
        fixed_amount: "固定金額折扣",
        percentage: "百分比折扣",
        free_shipping: "免運優惠"
    };

    const scopes = {
        all: "全館商品",
        products: "指定商品",
        categories: "指定分類",
        new_arrivals: "新品"
    };

    const esc = value => String(value ?? "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");

    const money = value =>
        "NT$ " + Number(value || 0).toLocaleString("zh-TW");

    function localDate(value) {
        if (!value) return "";

        const parts = new Intl.DateTimeFormat("sv-SE", {
            timeZone: "Asia/Taipei",
            year: "numeric",
            month: "2-digit",
            day: "2-digit",
            hour: "2-digit",
            minute: "2-digit",
            hourCycle: "h23"
        }).formatToParts(new Date(value));

        const p = Object.fromEntries(
            parts.map(x => [x.type, x.value])
        );

        return `${p.year}-${p.month}-${p.day}T${p.hour}:${p.minute}`;
    }

    function toISO(value) {
        return value
            ? new Date(value + ":00+08:00").toISOString()
            : null;
    }

    function message(text, error = false) {
        const el = $("promo-message");
        el.textContent = text;
        el.style.color = error ? "#B91C1C" : "#166534";
    }

    function status(p) {
        const now = Date.now();

        if (!p.is_active) return "已停用";
        if (new Date(p.starts_at).getTime() > now)
            return "尚未開始";
        if (p.ends_at &&
            new Date(p.ends_at).getTime() <= now)
            return "已結束";

        return "進行中";
    }

    function offer(p) {
        if (p.discount_type === "free_shipping")
            return "免運";

        if (p.discount_type === "fixed_amount")
            return "折抵 " + money(p.discount_value);

        return Number(p.discount_value) + "% OFF";
    }

    async function action(fn) {
        if (busy) return;

        busy = true;

        const page = $("page-promotions");

        page.setAttribute("aria-busy", "true");

        try {
            if (!await requireAdmin()) return;

            await fn();

        } catch (error) {

            console.error(error);

            message(
                error.message || "操作失敗，請稍後再試。",
                true
            );

        } finally {

            busy = false;
            page.removeAttribute("aria-busy");

        }
    }

    function check(result) {
        if (result.error) throw result.error;
        return result.data;
    }

    async function readLinks(table, column) {
        let rows = [];
        let from = 0;

        while (true) {
            const data = check(
                await db.from(table)
                    .select("*")
                    .order("promotion_id")
                    .order(column)
                    .range(from, from + 499)
            ) || [];

            rows.push(...data);

            if (data.length < 500) break;

            from += 500;
        }

        return rows;
    }

    async function load() {

        [
            promotions,
            products,
            categories,
            codes,
            usages,
            productLinks,
            categoryLinks
        ] = await Promise.all([

            readAllRows("promotions", "*"),

            readAllRows(
                "products",
                "id,name,is_active"
            ),

            readAllRows(
                "categories",
                "id,name"
            ),

            readAllRows("promotion_codes", "*"),

            readAllRows(
                "order_promotions",
                "id,promotion_id,promotion_code_id,discount_amount"
            ),

            readLinks(
                "promotion_products",
                "product_id"
            ),

            readLinks(
                "promotion_categories",
                "category_id"
            )

        ]);

        shipping = check(
            await db.from("shipping_settings")
                .select("*")
        ) || [];

        render();

    }

    function render() {

        $("promo-total").textContent =
            promotions.length;

        $("promo-active-count").textContent =
            promotions.filter(
                p => status(p) === "進行中"
            ).length;

        $("promo-code-count").textContent =
            codes.length;

        $("promo-savings").textContent =
            money(usages.reduce(
                (sum, u) =>
                    sum + Number(u.discount_amount),
                0
            ));

        const search =
            $("promo-search").value.trim().toLowerCase();

        const filter = $("promo-filter").value;

        const rows = promotions.filter(p => {

            const matchSearch =
                p.name.toLowerCase().includes(search);

            const matchStatus =
                filter === "all" ||
                status(p) === filter;

            return matchSearch && matchStatus;

        });

        $("promo-list").innerHTML = rows.length
            ? rows.map(p => `

                <tr>
                    <td>
                        <strong>${esc(p.name)}</strong>
                        <small>${esc(scopes[p.scope])}</small>
                    </td>

                    <td>${esc(offer(p))}</td>

                    <td>
                        ${money(p.min_amount)}
                        ／ ${p.min_quantity} 件
                    </td>

                    <td>
                        ${p.requires_code
                            ? "需要優惠碼"
                            : "自動套用"}
                    </td>

                    <td>
                        <span class="promo-status">
                            ${esc(status(p))}
                        </span>
                    </td>

                    <td>
                        <button data-edit="${p.id}">
                            編輯
                        </button>

                        <button data-toggle="${p.id}">
                            ${p.is_active ? "停用" : "啟用"}
                        </button>
                    </td>
                </tr>

            `).join("")
            : `<tr><td colspan="6">沒有符合的活動</td></tr>`;

        $("promo-code-promotion").innerHTML =
            promotions
                .filter(p => p.requires_code)
                .map(p => `
                    <option value="${p.id}">
                        ${esc(p.name)}
                    </option>
                `).join("");

        $("promo-code-list").innerHTML =
            codes.length
            ? codes.map(c => {

                const p = promotions.find(
                    x => x.id === c.promotion_id
                );

                const count = usages.filter(
                    u => u.promotion_code_id === c.id
                ).length;

                return `
                    <tr>
                        <td><strong>${esc(c.code)}</strong></td>
                        <td>${esc(p?.name || "")}</td>
                        <td>
                            ${count} /
                            ${c.max_uses ?? "不限"}
                        </td>
                        <td>${esc(status(c))}</td>
                        <td>
                            <button data-code-edit="${c.id}">
                                編輯
                            </button>
                        </td>
                    </tr>
                `;

            }).join("")
            : `<tr><td colspan="5">尚未建立優惠碼</td></tr>`;

        $("promo-store-fee").value =
            shipping.find(
                s => s.delivery_method === "超商取貨"
            )?.fee ?? 60;

        $("promo-home-fee").value =
            shipping.find(
                s => s.delivery_method === "宅配"
            )?.fee ?? 100;

    }

    function renderTargets() {

        const scope = $("promo-scope").value;

        const selectedProducts = new Set(
            productLinks
                .filter(x => x.promotion_id === editingId)
                .map(x => String(x.product_id))
        );

        const selectedCategories = new Set(
            categoryLinks
                .filter(x => x.promotion_id === editingId)
                .map(x => String(x.category_id))
        );

        const container = $("promo-targets");

        container.hidden =
            !["products", "categories"].includes(scope);

        if (scope === "products") {

            container.innerHTML = products.map(p => `
                <label class="promo-check">
                    <input type="checkbox"
                           value="${p.id}"
                           ${selectedProducts.has(String(p.id))
                               ? "checked" : ""}>
                    ${esc(p.name)}
                    ${p.is_active ? "" : "（未上架）"}
                </label>
            `).join("");

        } else if (scope === "categories") {

            container.innerHTML = categories.map(c => `
                <label class="promo-check">
                    <input type="checkbox"
                           value="${c.id}"
                           ${selectedCategories.has(String(c.id))
                               ? "checked" : ""}>
                    ${esc(c.name)}
                </label>
            `).join("");

        } else {

            container.innerHTML = "";

        }

    }

    function updateType() {

        const type = $("promo-type").value;
        const free = type === "free_shipping";

        $("promo-value").disabled = free;
        $("promo-scope").disabled = free;

        $("promo-max").disabled =
            type !== "percentage";

        if (free) {
            $("promo-value").value = 0;
            $("promo-scope").value = "all";
        }

        renderTargets();

    }

    function openEditor(p = null) {

        editingId = p?.id ?? null;

        $("promo-editor").hidden = false;

        $("promo-editor-title").textContent =
            p ? "編輯優惠活動" : "新增優惠活動";

        $("promo-name").value = p?.name ?? "";
        $("promo-description").value = p?.description ?? "";
        $("promo-type").value = p?.discount_type ?? "fixed_amount";
        $("promo-scope").value = p?.scope ?? "all";
        $("promo-value").value = p?.discount_value ?? 100;
        $("promo-min").value = p?.min_amount ?? 0;
        $("promo-quantity").value = p?.min_quantity ?? 1;
        $("promo-max").value = p?.max_discount ?? "";
        $("promo-start").value = localDate(p?.starts_at || new Date());
        $("promo-end").value = localDate(p?.ends_at);
        $("promo-requires-code").checked = p?.requires_code ?? false;
        $("promo-show").checked = p?.show_on_homepage ?? true;
        $("promo-banner-title").value = p?.banner_title ?? "";
        $("promo-banner-description").value = p?.banner_description ?? "";
        $("promo-banner-image").value = p?.banner_image_url ?? "";

        updateType();

        $("promo-editor").scrollIntoView({
            behavior: "smooth",
            block: "start"
        });

    }

    async function savePromotion() {

        const type = $("promo-type").value;
        const scope = $("promo-scope").value;

        const name = $("promo-name").value.trim();
        const value = Number($("promo-value").value);
        const min = Number($("promo-min").value);
        const qty = Number($("promo-quantity").value);

        const max = $("promo-max").value
            ? Number($("promo-max").value)
            : null;

        const start = toISO($("promo-start").value);
        const end = toISO($("promo-end").value);

        const targets = Array.from(
            $("promo-targets")
                .querySelectorAll("input:checked")
        ).map(x => Number(x.value));

        if (!name || !start)
            throw new Error("請填寫活動名稱及開始時間");

        if (end && new Date(end) <= new Date(start))
            throw new Error("結束時間必須晚於開始時間");

        if (type !== "free_shipping" && value <= 0)
            throw new Error("折扣數值必須大於 0");

        if (type === "percentage" && value > 100)
            throw new Error("折扣百分比不可超過 100");

        if (min < 0 || qty < 1 || !Number.isInteger(qty))
            throw new Error("優惠門檻設定錯誤");

        if (type === "percentage" && max !== null && max <= 0)
            throw new Error("最高折抵金額必須大於 0");

        if (["products", "categories"].includes(scope)
            && targets.length === 0)
            throw new Error("請至少選擇一項適用對象");

        const image =
            $("promo-banner-image").value.trim();

        if (image && !/^https:\/\//i.test(image))
            throw new Error("圖片網址必須使用 HTTPS");

        const payload = {

            name,

            description:
                $("promo-description").value.trim(),

            discount_type: type,

            scope,

            discount_value:
                type === "free_shipping" ? 0 : value,

            min_amount: min,

            min_quantity: qty,

            max_discount:
                type === "percentage" ? max : null,

            starts_at: start,

            ends_at: end,

            requires_code:
                $("promo-requires-code").checked,

            show_on_homepage:
                $("promo-show").checked,

            banner_title:
                $("promo-banner-title").value.trim(),

            banner_description:
                $("promo-banner-description").value.trim(),

            banner_image_url: image || null

        };

        // 編輯時先停用，避免關聯更新途中被顧客使用。

        let id = editingId;

        if (id) {

            check(await db.from("promotions")
                .update({
                    ...payload,
                    is_active: false
                })
                .eq("id", id));

        } else {

            const row = check(
                await db.from("promotions")
                    .insert({
                        ...payload,
                        eligibility: "everyone",
                        is_active: false
                    })
                    .select("id")
                    .single()
            );

            id = row.id;
            editingId = id;

        }

        check(await db.from("promotion_products")
            .delete()
            .eq("promotion_id", id));

        check(await db.from("promotion_categories")
            .delete()
            .eq("promotion_id", id));

        if (scope === "products") {

            check(await db.from("promotion_products")
                .insert(targets.map(product_id => ({
                    promotion_id: id,
                    product_id
                }))));

        }

        if (scope === "categories") {

            check(await db.from("promotion_categories")
                .insert(targets.map(category_id => ({
                    promotion_id: id,
                    category_id
                }))));

        }

        $("promo-editor").hidden = true;

        editingId = null;

        await load();

        message("活動已儲存，目前為停用狀態。");

    }

    async function togglePromotion(id) {

        const p = promotions.find(x => x.id === id);

        if (!p) return;

        if (!p.is_active) {

            if (p.eligibility !== "everyone")
                throw new Error("此活動需要尚未完成的會員或遊戲功能");

            if (p.scope === "products" &&
                !productLinks.some(x => x.promotion_id === id))
                throw new Error("請先設定適用商品");

            if (p.scope === "categories" &&
                !categoryLinks.some(x => x.promotion_id === id))
                throw new Error("請先設定適用分類");

            if (p.requires_code &&
                !codes.some(c =>
                    c.promotion_id === id &&
                    c.is_active
                ))
                throw new Error("請先建立並啟用優惠碼");

            if (!confirm("確定啟用「" + p.name + "」？"))
                return;

        }

        check(await db.from("promotions")
            .update({
                is_active: !p.is_active
            })
            .eq("id", id));

        await load();

        message("活動狀態已更新。");

    }

    function openCode(c = null) {

        editingCodeId = c?.id ?? null;

        $("promo-code-editor").hidden = false;

        $("promo-code-name").value = c?.code ?? "";

        $("promo-code-name").disabled = Boolean(c);

        $("promo-code-promotion").disabled = Boolean(c);

        if (c) {
            $("promo-code-promotion").value =
                c.promotion_id;
        }

        $("promo-code-limit").value = c?.max_uses ?? "";

        $("promo-code-start").value =
            localDate(c?.starts_at || new Date());

        $("promo-code-end").value =
            localDate(c?.ends_at);

        $("promo-code-active").checked =
            c?.is_active ?? false;

    }

    async function saveCode() {

        const code = $("promo-code-name")
            .value.trim().toUpperCase();

        const promotionId =
            Number($("promo-code-promotion").value);

        const limit = $("promo-code-limit").value
            ? Number($("promo-code-limit").value)
            : null;

        const start = toISO($("promo-code-start").value);
        const end = toISO($("promo-code-end").value);

        if (!/^[A-Z0-9_-]{3,40}$/.test(code))
            throw new Error("優惠碼須為 3 至 40 位英數字、底線或連字號");

        if (!promotionId || !start)
            throw new Error("請選擇活動及開始時間");

        if (limit !== null &&
            (!Number.isInteger(limit) || limit < 1))
            throw new Error("使用次數必須為正整數");

        if (end && new Date(end) <= new Date(start))
            throw new Error("結束時間必須晚於開始時間");

        const payload = {

            max_uses: limit,

            starts_at: start,

            ends_at: end,

            is_active:
                $("promo-code-active").checked

        };

        if (editingCodeId) {

            check(await db.from("promotion_codes")
                .update(payload)
                .eq("id", editingCodeId));

        } else {

            check(await db.from("promotion_codes")
                .insert({
                    ...payload,
                    code,
                    promotion_id: promotionId
                }));

        }

        $("promo-code-editor").hidden = true;

        await load();

        message("優惠碼已儲存。");

    }

    async function saveShipping() {

        const store = Number($("promo-store-fee").value);
        const home = Number($("promo-home-fee").value);

        if (!Number.isFinite(store) ||
            !Number.isFinite(home) ||
            store < 0 || home < 0)
            throw new Error("運費設定錯誤");

        check(await db.from("shipping_settings")
            .update({ fee: store })
            .eq("delivery_method", "超商取貨"));

        check(await db.from("shipping_settings")
            .update({ fee: home })
            .eq("delivery_method", "宅配"));

        await load();

        message("運費已更新。");

    }

    function buildPage() {

        const style = document.createElement("style");

        style.textContent = `
            #page-promotions {
                color: #2C4D63;
            }

            #page-promotions .promo-panel {
                background: white;
                border: 1px solid #DCE7EF;
                border-radius: 16px;
                padding: 24px;
                margin-bottom: 22px;
            }

            #page-promotions h2 {
                color: #102A45;
                margin: 0 0 18px;
                font-size: 20px;
            }

            #page-promotions .promo-stats,
            #page-promotions .promo-fields {
                display: grid;
                grid-template-columns: repeat(2,minmax(0,1fr));
                gap: 16px;
            }

            #page-promotions .promo-stats {
                grid-template-columns: repeat(4,minmax(0,1fr));
                margin-bottom: 22px;
            }

            #page-promotions .promo-stat {
                background: #E8F0F7;
                padding: 20px;
                border-radius: 14px;
            }

            #page-promotions .promo-stat strong {
                display: block;
                font-size: 26px;
                color: #102A45;
                margin-top: 8px;
            }

            #page-promotions label {
                display: block;
                font-size: 14px;
            }

            #page-promotions input:not([type=checkbox]),
            #page-promotions select,
            #page-promotions textarea {
                width: 100%;
                padding: 11px;
                border: 1px solid #C7D9E8;
                border-radius: 8px;
                background: #fff;
                color: #102A45;
                margin-top: 6px;
                box-sizing: border-box;
            }

            #page-promotions button {
                padding: 9px 15px;
                border: 1px solid #C7D9E8;
                background: #F2F6FA;
                color: #102A45;
                border-radius: 8px;
                cursor: pointer;
                font-size: 13px;
            }

            #page-promotions .promo-primary {
                background: #102A45;
                color: white;
                border-color: #102A45;
            }

            #page-promotions .promo-toolbar {
                display: flex;
                gap: 12px;
                flex-wrap: wrap;
                align-items: center;
                margin-bottom: 18px;
            }

            #page-promotions .promo-toolbar input,
            #page-promotions .promo-toolbar select {
                width: auto;
                max-width: 100%;
            }

            #page-promotions table {
                width: 100%;
                border-collapse: collapse;
                white-space: nowrap;
                font-size: 13px;
            }

            #page-promotions td,
            #page-promotions th {
                padding: 13px 10px;
                border-bottom: 1px solid #E2ECF4;
                text-align: left;
            }

            #page-promotions small {
                display: block;
                color: #64748B;
                margin-top: 5px;
            }

            #page-promotions .promo-table {
                overflow-x: auto;
            }

            #page-promotions .promo-status {
                background: #E8F0F7;
                border-radius: 20px;
                padding: 5px 10px;
            }

            #page-promotions .promo-check {
                display: flex;
                align-items: center;
                gap: 8px;
                padding: 7px;
            }

            #promo-targets {
                max-height: 240px;
                overflow: auto;
                background: #F2F6FA;
                padding: 12px;
                border-radius: 10px;
                margin: 15px 0;
            }

            #page-promotions .promo-actions {
                display: flex;
                gap: 10px;
                margin-top: 20px;
            }

            #promo-message {
                margin: 15px 0;
                font-size: 14px;
            }

            @media(max-width: 850px) {
                #page-promotions .promo-stats {
                    grid-template-columns: repeat(2,1fr);
                }
            }

            @media(max-width: 550px) {
                #page-promotions .promo-fields {
                    grid-template-columns: 1fr;
                }

                #page-promotions .promo-panel {
                    padding: 16px;
                }
            }
        `;

        document.head.appendChild(style);

        const button = document.createElement("button");

        button.className = "menu-button";
        button.dataset.page = "promotions";
        button.textContent = "✧　優惠活動";

        document.querySelector("nav.menu")
            .appendChild(button);

        pageInfo.promotions = [
            "Promotions.",
            "管理優惠活動、優惠代碼及配送運費。"
        ];

        const page = document.createElement("section");

        page.id = "page-promotions";
        page.className = "admin-page";
        page.hidden = true;

        page.innerHTML = `

            <div id="promo-message" role="status"></div>

            <div class="promo-stats">

                <div class="promo-stat">
                    活動總數
                    <strong id="promo-total">0</strong>
                </div>

                <div class="promo-stat">
                    進行中
                    <strong id="promo-active-count">0</strong>
                </div>

                <div class="promo-stat">
                    優惠碼數量
                    <strong id="promo-code-count">0</strong>
                </div>

                <div class="promo-stat">
                    歷史折抵總額
                    <strong id="promo-savings">0</strong>
                </div>

            </div>

            <div class="promo-panel">

                <h2>優惠活動管理</h2>

                <div class="promo-toolbar">

                    <button id="promo-add" class="promo-primary">
                        ＋ 新增活動
                    </button>

                    <input id="promo-search"
                           placeholder="搜尋活動名稱">

                    <select id="promo-filter">
                        <option value="all">全部狀態</option>
                        <option>進行中</option>
                        <option>尚未開始</option>
                        <option>已停用</option>
                        <option>已結束</option>
                    </select>

                    <button id="promo-refresh">重新整理</button>

                </div>

                <div class="promo-table">
                    <table>
                        <thead>
                            <tr>
                                <th>活動名稱</th>
                                <th>優惠內容</th>
                                <th>使用門檻</th>
                                <th>使用方式</th>
                                <th>狀態</th>
                                <th>操作</th>
                            </tr>
                        </thead>
                        <tbody id="promo-list"></tbody>
                    </table>
                </div>

            </div>

            <div class="promo-panel"
                 id="promo-editor" hidden>

                <h2 id="promo-editor-title">新增優惠活動</h2>

                <form id="promo-form">

                    <div class="promo-fields">

                        <label>
                            活動名稱
                            <input id="promo-name" required>
                        </label>

                        <label>
                            活動說明
                            <input id="promo-description">
                        </label>

                        <label>
                            折扣類型
                            <select id="promo-type">
                                <option value="fixed_amount">固定金額折扣</option>
                                <option value="percentage">百分比折扣</option>
                                <option value="free_shipping">免運優惠</option>
                            </select>
                        </label>

                        <label>
                            適用範圍
                            <select id="promo-scope">
                                <option value="all">全館商品</option>
                                <option value="products">指定商品</option>
                                <option value="categories">指定分類</option>
                                <option value="new_arrivals">新品</option>
                            </select>
                        </label>

                        <label>
                            折扣數值（95 折請填 5）
                            <input id="promo-value"
                                   type="number" min="0"
                                   step="0.01" required>
                        </label>

                        <label>
                            最低消費金額
                            <input id="promo-min"
                                   type="number" min="0"
                                   step="0.01" required>
                        </label>

                        <label>
                            最低購買件數
                            <input id="promo-quantity"
                                   type="number" min="1"
                                   step="1" required>
                        </label>

                        <label>
                            最高折抵金額（選填）
                            <input id="promo-max"
                                   type="number" min="0.01"
                                   step="0.01">
                        </label>

                        <label>
                            開始時間（台灣時間）
                            <input id="promo-start"
                                   type="datetime-local" required>
                        </label>

                        <label>
                            結束時間（空白代表不限）
                            <input id="promo-end"
                                   type="datetime-local">
                        </label>

                    </div>

                    <div id="promo-targets" hidden></div>

                    <label class="promo-check">
                        <input id="promo-requires-code"
                               type="checkbox">
                        必須輸入優惠碼
                    </label>

                    <label class="promo-check">
                        <input id="promo-show"
                               type="checkbox">
                        顯示於首頁活動區
                    </label>

                    <div class="promo-fields">

                        <label>
                            宣傳標題
                            <input id="promo-banner-title">
                        </label>

                        <label>
                            宣傳文字
                            <input id="promo-banner-description">
                        </label>

                        <label>
                            宣傳圖片網址
                            <input id="promo-banner-image"
                                   type="url">
                        </label>

                    </div>

                    <div class="promo-actions">

                        <button type="submit" class="promo-primary">
                            儲存活動
                        </button>

                        <button type="button" id="promo-cancel">
                            取消
                        </button>

                    </div>

                </form>

            </div>

            <div class="promo-panel">

                <h2>優惠碼管理</h2>

                <div class="promo-toolbar">
                    <button id="promo-code-add"
                            class="promo-primary">
                        ＋ 新增優惠碼
                    </button>
                </div>

                <div class="promo-table">
                    <table>
                        <thead>
                            <tr>
                                <th>優惠碼</th>
                                <th>對應活動</th>
                                <th>使用次數</th>
                                <th>狀態</th>
                                <th>操作</th>
                            </tr>
                        </thead>
                        <tbody id="promo-code-list"></tbody>
                    </table>
                </div>

                <form id="promo-code-editor" hidden>

                    <div class="promo-fields"
                         style="margin-top:20px">

                        <label>
                            優惠碼
                            <input id="promo-code-name"
                                   maxlength="40" required>
                        </label>

                        <label>
                            對應活動
                            <select id="promo-code-promotion"
                                    required></select>
                        </label>

                        <label>
                            使用次數上限（空白不限）
                            <input id="promo-code-limit"
                                   type="number" min="1" step="1">
                        </label>

                        <label>
                            開始時間
                            <input id="promo-code-start"
                                   type="datetime-local" required>
                        </label>

                        <label>
                            結束時間
                            <input id="promo-code-end"
                                   type="datetime-local">
                        </label>

                    </div>

                    <label class="promo-check">
                        <input id="promo-code-active"
                               type="checkbox">
                        啟用優惠碼
                    </label>

                    <div class="promo-actions">

                        <button type="submit" class="promo-primary">
                            儲存優惠碼
                        </button>

                        <button type="button" id="promo-code-cancel">
                            取消
                        </button>

                    </div>

                </form>

            </div>

            <div class="promo-panel">

                <h2>配送運費設定</h2>

                <form id="promo-shipping-form">

                    <div class="promo-fields">

                        <label>
                            超商取貨運費
                            <input id="promo-store-fee"
                                   type="number" min="0"
                                   step="0.01" required>
                        </label>

                        <label>
                            宅配到府運費
                            <input id="promo-home-fee"
                                   type="number" min="0"
                                   step="0.01" required>
                        </label>

                    </div>

                    <div class="promo-actions">
                        <button type="submit" class="promo-primary">
                            儲存運費
                        </button>
                    </div>

                </form>

                <small>
                    免運門檻請至優惠活動管理中修改。
                </small>

            </div>

        `;

        document.querySelector("main.admin-main")
            .appendChild(page);

        button.addEventListener("click", () => {

            switchPage("promotions");

            action(load);

        });

        $("promo-add").onclick = () => openEditor();

        $("promo-cancel").onclick = () => {
            $("promo-editor").hidden = true;
        };

        $("promo-type").onchange = updateType;

        $("promo-scope").onchange = renderTargets;

        $("promo-search").oninput = render;

        $("promo-filter").onchange = render;

        $("promo-refresh").onclick = () => action(load);

        $("promo-form").onsubmit = event => {
            event.preventDefault();
            action(savePromotion);
        };

        $("promo-list").onclick = event => {

            const edit = event.target.closest("[data-edit]");

            const toggle = event.target.closest("[data-toggle]");

            if (edit) {

                const p = promotions.find(
                    x => x.id === Number(edit.dataset.edit)
                );

                if (p) openEditor(p);

            }

            if (toggle) {

                action(() => togglePromotion(
                    Number(toggle.dataset.toggle)
                ));

            }

        };

        $("promo-code-add").onclick = () => {

            if (!promotions.some(p => p.requires_code)) {

                message(
                    "請先新增一個需要優惠碼的活動。",
                    true
                );

                return;

            }

            openCode();

        };

        $("promo-code-list").onclick = event => {

            const button =
                event.target.closest("[data-code-edit]");

            if (!button) return;

            const code = codes.find(
                c => c.id === Number(button.dataset.codeEdit)
            );

            if (code) openCode(code);

        };

        $("promo-code-cancel").onclick = () => {
            $("promo-code-editor").hidden = true;
        };

        $("promo-code-editor").onsubmit = event => {
            event.preventDefault();
            action(saveCode);
        };

        $("promo-shipping-form").onsubmit = event => {
            event.preventDefault();
            action(saveShipping);
        };

    }

    document.addEventListener(
        "DOMContentLoaded",
        buildPage
    );

})();
document.addEventListener("DOMContentLoaded", () => {
    const fix = document.createElement("style");

    fix.textContent = `
        #page-promotions label.promo-check {
            display: flex !important;
            flex-direction: row !important;
            align-items: center !important;
            justify-content: flex-start !important;
            gap: 10px !important;
            width: 100% !important;
            padding: 8px 0 !important;
            margin: 8px 0 !important;
            white-space: normal !important;
            writing-mode: horizontal-tb !important;
        }

        #page-promotions input[type="checkbox"] {
            width: 16px !important;
            height: 16px !important;
            min-width: 16px !important;
            max-width: 16px !important;
            flex: 0 0 16px !important;
            margin: 0 !important;
            padding: 0 !important;
            accent-color: #3A6F94;
        }
    `;

    document.head.appendChild(fix);
});
