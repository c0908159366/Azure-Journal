
/* =========================================
   Azure Journal - 銷售分析與 ABC 分析
   admin-analytics.js
========================================= */
 
(function () {

    let records = [];
    let categories = [];
    let report = [];
    let busy = false;
    let loaded = false;

    const $ = id => document.getElementById(id);

    const colors = {
        A: "#3679c9",
        B: "#e4ad52",
        C: "#a1a8b3",
        "-": "#dce7ef"
    };

    function buildAnalytics() {

        const page = $("page-analytics");

        if (!page) return;

        page.innerHTML = `

            <style>

                #page-analytics .an-filters {
                    display: flex;
                    flex-wrap: wrap;
                    gap: 15px;
                    align-items: end;
                }

                #page-analytics .an-field {
                    display: flex;
                    flex-direction: column;
                    gap: 8px;
                    flex: 1;
                    min-width: 145px;
                }

                #page-analytics label {
                    font-size: 13px;
                    color: #718096;
                }

                #page-analytics input,
                #page-analytics select {
                    padding: 11px;
                    border: 1px solid #dce7ef;
                    border-radius: 5px;
                    background: white;
                    color: #243b53;
                    width: 100%;
                    box-sizing: border-box;
                }

                #page-analytics .an-button {
                    padding: 12px 18px;
                    border: 0;
                    border-radius: 5px;
                    background: #2458a6;
                    color: white;
                    cursor: pointer;
                }

                #page-analytics button:disabled {
                    opacity: .5;
                    cursor: not-allowed;
                }

                #page-analytics .an-chart {
                    overflow-x: auto;
                }

                #page-analytics .an-legend {
                    display: flex;
                    flex-wrap: wrap;
                    justify-content: center;
                    gap: 20px;
                    font-size: 13px;
                    margin: 20px 0;
                }

                #page-analytics .an-summary {
                    display: grid;
                    grid-template-columns: repeat(3, 1fr);
                    gap: 15px;
                }

                #page-analytics .an-summary-card {
                    border: 1px solid #dce7ef;
                    border-radius: 6px;
                    padding: 20px;
                    line-height: 1.8;
                }

                #page-analytics .an-bar {
                    height: 8px;
                    border-radius: 8px;
                    background: #edf2f7;
                    overflow: hidden;
                    margin-top: 12px;
                }

                #page-analytics .an-badge {
                    display: inline-block;
                    padding: 5px 12px;
                    color: #173d70;
                    background: #eaf5fc;
                    border-radius: 4px;
                    font-weight: bold;
                }

                #an-message {
                    margin: 15px 0;
                    line-height: 1.8;
                    font-size: 13px;
                }

                @media (max-width: 700px) {

                    #page-analytics .an-summary {
                        grid-template-columns: 1fr;
                    }

                }

            </style>

            <div class="panel">

                <div class="panel-header">
                    <h3>分析條件</h3>

                    <button id="an-refresh"
                            class="refresh-button">
                        ↻ 更新資料
                    </button>
                </div>

                <div class="an-filters">

                    <div class="an-field">
                        <label for="an-period">統計期間</label>
                        <select id="an-period">
                            <option value="all">全部期間</option>
                            <option value="today">今日</option>
                            <option value="7">最近 7 天</option>
                            <option value="30">最近 30 天</option>
                            <option value="month">本月</option>
                            <option value="custom">自訂期間</option>
                        </select>
                    </div>

                    <div class="an-field">
                        <label for="an-category">商品分類</label>
                        <select id="an-category">
                            <option value="all">全部分類</option>
                        </select>
                    </div>

                    <div class="an-field">
                        <label for="an-status">訂單狀態</label>
                        <select id="an-status">
                            <option value="all">不含已取消</option>
                        </select>
                    </div>

                    <button id="an-export"
                            class="an-button"
                            disabled>
                        匯出 CSV
                    </button>

                </div>

                <div id="an-custom"
                     class="an-filters"
                     style="margin-top:15px"
                     hidden>

                    <div class="an-field">
                        <label for="an-start">開始日期</label>
                        <input id="an-start" type="date">
                    </div>

                    <div class="an-field">
                        <label for="an-end">結束日期</label>
                        <input id="an-end" type="date">
                    </div>

                </div>

                <p id="an-message" role="status">
                    等待讀取資料...
                </p>

            </div>

            <div class="stats-grid">

                <div class="stat-card">
                    <p>訂單商品總金額</p>
                    <h3 id="an-revenue">—</h3>
                </div>

                <div class="stat-card">
                    <p>銷售數量</p>
                    <h3 id="an-quantity">—</h3>
                </div>

                <div class="stat-card">
                    <p>銷售商品數</p>
                    <h3 id="an-products">—</h3>
                </div>

                <div class="stat-card">
                    <p>A 類商品</p>
                    <h3 id="an-a-count">—</h3>
                </div>

            </div>

            <div class="panel">

                <div class="panel-header">
                    <h3>ABC 商品貢獻分析</h3>
                </div>

                <div id="an-chart"
                     class="an-chart">
                </div>

                <div class="an-legend">
                    <span style="color:#3679c9">■ A 類</span>
                    <span style="color:#b45309">■ B 類</span>
                    <span style="color:#718096">■ C 類</span>
                    <span style="color:#168578">━ 累計貢獻率</span>
                </div>

                <p class="page-message">
                    圖表最多顯示銷售金額最高的 20 種商品，
                    累計貢獻率以全部符合條件的商品計算。
                </p>

            </div>

            <div class="panel">

                <div class="panel-header">
                    <h3>ABC 分類摘要</h3>
                </div>

                <div id="an-summary"
                     class="an-summary">
                </div>

            </div>

            <div class="panel">

                <div class="panel-header">
                    <h3>商品銷售排行榜</h3>
                </div>

                <div class="table-wrapper">

                    <table class="admin-table">

                        <thead>
                            <tr>
                                <th>排名</th>
                                <th>商品名稱</th>
                                <th>分類</th>
                                <th>銷售數量</th>
                                <th>銷售金額</th>
                                <th>貢獻率</th>
                                <th>累計貢獻率</th>
                                <th>ABC 類別</th>
                                <th>管理建議</th>
                            </tr>
                        </thead>

                        <tbody id="an-table">
                            <tr>
                                <td colspan="9"
                                    class="empty-state">
                                    等待讀取資料...
                                </td>
                            </tr>
                        </tbody>

                    </table>

                </div>

            </div>

            <div class="panel">

                <div class="panel-header">
                    <h3>分類銷售統計</h3>
                </div>

                <div class="table-wrapper">

                    <table class="admin-table">

                        <thead>
                            <tr>
                                <th>商品分類</th>
                                <th>銷售數量</th>
                                <th>銷售金額</th>
                                <th>金額占比</th>
                            </tr>
                        </thead>

                        <tbody id="an-category-table">
                        </tbody>

                    </table>

                </div>

            </div>

            <p class="page-message">
                本報表依訂單成立日期及目前訂單狀態統計，
                不代表實際收款金額或會計認列營收。
            </p>

        `;

        $("an-refresh").addEventListener(
            "click", loadAnalytics
        );

        $("an-export").addEventListener(
            "click", exportCSV
        );

        [
            "an-period",
            "an-category",
            "an-status",
            "an-start",
            "an-end"
        ].forEach(id => {

            $(id).addEventListener(
                "change", applyFilters
            );

        });

        const menu = document.querySelector(
            '.menu-button[data-page="analytics"]'
        );

        if (menu) {

            menu.addEventListener(
                "click", loadAnalytics
            );

        }

    }

    // 取得台灣日期

    function taiwanDate(value = new Date()) {

        const date = new Date(value);

        if (Number.isNaN(date.getTime())) {
            return "";
        }

        const parts = new Intl.DateTimeFormat(
            "en-CA",
            {
                timeZone: "Asia/Taipei",
                year: "numeric",
                month: "2-digit",
                day: "2-digit"
            }
        ).formatToParts(date);

        const get = type =>
            parts.find(p => p.type === type).value;

        return get("year") + "-" +
               get("month") + "-" +
               get("day");

    }

    function daysAgo(days) {

        const today = taiwanDate();

        const date = new Date(
            today + "T00:00:00+08:00"
        );

        date.setUTCDate(
            date.getUTCDate() - days
        );

        return taiwanDate(date);

    }

    function percent(value) {

        return Number(value || 0)
            .toFixed(2) + "%";

    }

    function showMessage(message, error = false) {

        $("an-message").textContent = message;

        $("an-message").style.color =
            error ? "#c0392b" : "#718096";

    }

    // 從資料庫讀取資料

    async function loadAnalytics() {

        if (busy) return;

        busy = true;
        loaded = false;

        $("an-refresh").disabled = true;
        $("an-export").disabled = true;

        showMessage("正在讀取銷售資料...");

        try {

            if (!(await requireAdmin())) {

                clearReport();

                return;

            }

            const [
                orders,
                items,
                variants,
                products,
                categoryRows
            ] = await Promise.all([

                readAllRows(
                    "orders",
                    "id,status,created_at"
                ),

                readAllRows(
                    "order_items",
                    "id,order_id,variant_id,quantity,unit_price"
                ),

                readAllRows(
                    "product_variants",
                    "id,product_id"
                ),

                readAllRows(
                    "products",
                    "id,name,category_id"
                ),

                readAllRows(
                    "categories",
                    "id,name"
                )

            ]);

            categories = categoryRows;

            const orderMap = new Map(
                orders.map(o => [String(o.id), o])
            );

            const variantMap = new Map(
                variants.map(v => [String(v.id), v])
            );

            const productMap = new Map(
                products.map(p => [String(p.id), p])
            );

            const categoryMap = new Map(
                categories.map(c => [
                    String(c.id), c.name
                ])
            );

            records = [];

            for (const item of items) {

                const order = orderMap.get(
                    String(item.order_id)
                );

                const variant = variantMap.get(
                    String(item.variant_id)
                );

                const product = variant
                    ? productMap.get(
                        String(variant.product_id)
                    )
                    : null;

                if (!order || !variant || !product) {

                    throw new Error(
                        "訂單明細關聯資料不完整：" +
                        item.id
                    );

                }

                const quantity = Number(item.quantity);
                const unitPrice = Number(item.unit_price);

                if (
                    !Number.isSafeInteger(quantity) ||
                    quantity <= 0 ||
                    item.unit_price == null ||
                    !Number.isFinite(unitPrice) ||
                    unitPrice < 0
                ) {

                    throw new Error(
                        "訂單明細金額或數量異常：" +
                        item.id
                    );

                }

                const amountCents =
                    Math.round(unitPrice * 100) *
                    quantity;

                if (!Number.isSafeInteger(amountCents)) {

                    throw new Error("訂單金額超出計算範圍");

                }

                records.push({

                    productId: String(product.id),

                    productName: product.name,

                    categoryId: String(
                        product.category_id
                    ),

                    categoryName: categoryMap.get(
                        String(product.category_id)
                    ) || "未分類",

                    quantity,

                    amountCents,

                    status: order.status,

                    date: taiwanDate(order.created_at)

                });

            }

            fillFilters(orders);

            loaded = true;

            applyFilters();

        } catch (error) {

            console.error("銷售分析讀取失敗：", error);

            records = [];
            loaded = false;

            clearReport();

            showMessage(
                "銷售分析讀取失敗：" +
                (error.message || "請稍後再試"),
                true
            );

        } finally {

            busy = false;

            $("an-refresh").disabled = false;

            $("an-export").disabled =
                !loaded || report.length === 0;

        }

    }

    // 建立分類及訂單狀態選單

    function fillFilters(orders) {

        const categorySelect = $("an-category");
        const oldCategory = categorySelect.value;

        categorySelect.replaceChildren(
            new Option("全部分類", "all")
        );

        categories.forEach(category => {

            categorySelect.add(
                new Option(
                    category.name,
                    String(category.id)
                )
            );

        });

        if (
            Array.from(categorySelect.options)
                .some(o => o.value === oldCategory)
        ) {

            categorySelect.value = oldCategory;

        }

        const statusSelect = $("an-status");
        const oldStatus = statusSelect.value;

        statusSelect.replaceChildren(
            new Option("不含已取消", "all")
        );

        const statuses = [
            ...new Set(
                orders.map(o => o.status)
                    .filter(s => s && s !== "已取消")
            )
        ].sort();

        statuses.forEach(status => {

            statusSelect.add(
                new Option(status, status)
            );

        });

        if (
            Array.from(statusSelect.options)
                .some(o => o.value === oldStatus)
        ) {

            statusSelect.value = oldStatus;

        }

    }

    // 日期、分類、訂單狀態篩選

    function applyFilters() {

        const period = $("an-period").value;

        $("an-custom").hidden =
            period !== "custom";

        if (!loaded) return;

        const category = $("an-category").value;
        const status = $("an-status").value;

        let start = "";
        let end = "";

        const today = taiwanDate();

        if (period === "today") {

            start = today;
            end = today;

        } else if (period === "7") {

            start = daysAgo(6);
            end = today;

        } else if (period === "30") {

            start = daysAgo(29);
            end = today;

        } else if (period === "month") {

            start = today.slice(0, 7) + "-01";
            end = today;

        } else if (period === "custom") {

            start = $("an-start").value;
            end = $("an-end").value;

            if (!start || !end || start > end) {

                clearReport();

                showMessage(
                    "請輸入有效的開始及結束日期。",
                    true
                );

                return;

            }

        }

        const filtered = records.filter(row => {

            if (row.status === "已取消") return false;

            if (
                status !== "all" &&
                row.status !== status
            ) return false;

            if (
                category !== "all" &&
                row.categoryId !== category
            ) return false;

            if (start && row.date < start) return false;
            if (end && row.date > end) return false;

            return true;

        });

        calculateReport(filtered);

        showMessage(
            "符合條件的訂單明細：" +
            filtered.length + " 筆"
        );

    }

    // 商品銷售彙總及 ABC 分析

    function calculateReport(rows) {

        const productTotals = new Map();

        for (const row of rows) {

            if (!productTotals.has(row.productId)) {

                productTotals.set(row.productId, {

                    id: row.productId,

                    name: row.productName,

                    category: row.categoryName,

                    categoryId: row.categoryId,

                    quantity: 0,

                    amountCents: 0

                });

            }

            const product = productTotals.get(
                row.productId
            );

            product.quantity += row.quantity;
            product.amountCents += row.amountCents;

        }

        report = Array.from(
            productTotals.values()
        ).sort((a, b) =>

            b.amountCents - a.amountCents ||
            b.quantity - a.quantity ||
            a.id.localeCompare(b.id)

        );

        const totalCents = report.reduce(
            (sum, p) => sum + p.amountCents, 0
        );

        const totalQuantity = report.reduce(
            (sum, p) => sum + p.quantity, 0
        );

        let cumulativeCents = 0;

        report.forEach((product, index) => {

            const before = totalCents > 0
                ? cumulativeCents / totalCents * 100
                : 0;

            product.rank = index + 1;

            product.share = totalCents > 0
                ? product.amountCents / totalCents * 100
                : 0;

            cumulativeCents += product.amountCents;

            product.cumulative = totalCents > 0
                ? cumulativeCents / totalCents * 100
                : 0;

            if (totalCents === 0) {

                product.grade = "-";

            } else if (product.amountCents === 0) {

                product.grade = "C";

            } else if (before < 80) {

                product.grade = "A";

            } else if (before < 95) {

                product.grade = "B";

            } else {

                product.grade = "C";

            }

        });

        $("an-revenue").textContent =
            formatPrice(totalCents / 100);

        $("an-quantity").textContent =
            totalQuantity + " 件";

        $("an-products").textContent =
            report.length + " 種";

        $("an-a-count").textContent =
            report.filter(p => p.grade === "A")
                .length + " 種";

        renderTable();
        renderSummary(totalCents);
        renderChart();
        renderCategoryTable(totalCents);

        $("an-export").disabled =
            report.length === 0;

    }

    function clearReport() {

        calculateReport([]);

        $("an-export").disabled = true;

    }

    // 管理建議

    function recommendation(grade) {

        const advice = {

            A: "優先補貨、重點行銷",

            B: "維持庫存、觀察銷量",

            C: "評估促銷及庫存調整",

            "-": "目前無金額貢獻"

        };

        return advice[grade];

    }

    // 商品排行榜

    function renderTable() {

        if (report.length === 0) {

            $("an-table").innerHTML = `
                <tr>
                    <td colspan="9"
                        class="empty-state">
                        目前沒有符合條件的銷售資料
                    </td>
                </tr>
            `;

            return;

        }

        $("an-table").innerHTML = report.map(p => `

            <tr>

                <td>${p.rank}</td>

                <td>${escapeHTML(p.name)}</td>

                <td>${escapeHTML(p.category)}</td>

                <td>${p.quantity}</td>

                <td>${formatPrice(p.amountCents / 100)}</td>

                <td>${percent(p.share)}</td>

                <td>${percent(p.cumulative)}</td>

                <td>
                    <span class="an-badge"
                          style="border-left:4px solid ${colors[p.grade]}">
                        ${p.grade}
                    </span>
                </td>

                <td>${recommendation(p.grade)}</td>

            </tr>

        `).join("");

    }

    // ABC 分類摘要

    function renderSummary(totalCents) {

        $("an-summary").innerHTML =
            ["A", "B", "C"].map(grade => {

                const products = report.filter(
                    p => p.grade === grade
                );

                const amountCents = products.reduce(
                    (sum, p) => sum + p.amountCents,
                    0
                );

                const share = totalCents > 0
                    ? amountCents / totalCents * 100
                    : 0;

                return `

                    <div class="an-summary-card">

                        <h3 style="color:#173d70">
                            ${grade} 類商品
                        </h3>

                        <p>${products.length} 種商品</p>

                        <h3>
                            ${formatPrice(amountCents / 100)}
                        </h3>

                        <p>銷售占比：${percent(share)}</p>

                        <div class="an-bar">
                            <div style="
                                width:${share}%;
                                height:100%;
                                background:${colors[grade]};
                            "></div>
                        </div>

                        <p style="
                            font-size:13px;
                            margin-top:12px;
                            color:#718096;
                        ">
                            ${recommendation(grade)}
                        </p>

                    </div>

                `;

            }).join("");

    }

    // SVG 長條圖及累計貢獻率折線

    function renderChart() {

        if (
            report.length === 0 ||
            report[0].amountCents === 0
        ) {

            $("an-chart").innerHTML = `
                <div class="empty-state">
                    目前沒有可分析的銷售金額
                </div>
            `;

            return;

        }

        const rows = report.slice(0, 20);

        const width = Math.max(
            650, rows.length * 85 + 140
        );

        const height = 340;
        const left = 85;
        const right = 55;
        const top = 30;
        const bottom = 250;

        const plotHeight = bottom - top;

        const plotWidth =
            width - left - right;

        const step = plotWidth / rows.length;

        const barWidth = Math.min(
            45, step * 0.55
        );

        const maxCents = Math.max(
            ...rows.map(p => p.amountCents), 1
        );

        let svg = `
            <svg xmlns="http://www.w3.org/2000/svg"
                 viewBox="0 0 ${width} ${height}"
                 style="width:100%;min-width:${width}px"
                 role="img"
                 aria-label="商品銷售金額及累計貢獻率圖表">
        `;

        for (let i = 0; i <= 4; i++) {

            const y = bottom -
                plotHeight * i / 4;

            const amount =
                maxCents / 100 * i / 4;

            svg += `

                <line x1="${left}"
                      y1="${y}"
                      x2="${width - right}"
                      y2="${y}"
                      stroke="#dce7ef"/>

                <text x="${left - 8}"
                      y="${y + 4}"
                      text-anchor="end"
                      font-size="11"
                      fill="#718096">
                    ${Math.round(amount).toLocaleString("zh-TW")}
                </text>

                <text x="${width - right + 8}"
                      y="${y + 4}"
                      font-size="11"
                      fill="#718096">
                    ${i * 25}%
                </text>

            `;

        }

        const points = [];

        rows.forEach((p, i) => {

            const x = left + step * (i + 0.5);

            const barHeight =
                p.amountCents / maxCents * plotHeight;

            const lineY = bottom -
                p.cumulative / 100 * plotHeight;

            points.push(x + "," + lineY);

            const shortName =
                Array.from(String(p.name || ""));

            const label = shortName.length > 7
                ? shortName.slice(0, 7).join("") + "…"
                : shortName.join("");

            svg += `

                <rect x="${x - barWidth / 2}"
                      y="${bottom - barHeight}"
                      width="${barWidth}"
                      height="${barHeight}"
                      rx="3"
                      fill="${colors[p.grade]}">

                    <title>
                        ${escapeHTML(p.name)}
                        ${formatPrice(p.amountCents / 100)}
                    </title>

                </rect>

                <text x="${x}"
                      y="${bottom + 22}"
                      text-anchor="middle"
                      font-size="11"
                      fill="#243b53">
                    ${escapeHTML(label)}
                </text>

                <text x="${x}"
                      y="${bottom + 40}"
                      text-anchor="middle"
                      font-size="11"
                      fill="#718096">
                    ${p.grade} 類
                </text>

            `;

        });

        svg += `

            <polyline
                points="${points.join(" ")}"
                fill="none"
                stroke="#168578"
                stroke-width="2.5"/>

        `;

        rows.forEach((p, i) => {

            const x = left + step * (i + 0.5);

            const y = bottom -
                p.cumulative / 100 * plotHeight;

            svg += `

                <circle cx="${x}"
                        cy="${y}"
                        r="4"
                        fill="#168578">

                    <title>
                        累計貢獻率：${percent(p.cumulative)}
                    </title>

                </circle>

            `;

        });

        svg += `

            <text x="${left}"
                  y="15"
                  font-size="11"
                  fill="#718096">
                銷售金額（NT$）
            </text>

            <text x="${width - 8}"
                  y="15"
                  text-anchor="end"
                  font-size="11"
                  fill="#718096">
                累計占比
            </text>

            </svg>

        `;

        $("an-chart").innerHTML = svg;

    }

    // 商品分類銷售統計

    function renderCategoryTable(totalCents) {

        const totals = new Map();

        for (const product of report) {

            if (!totals.has(product.categoryId)) {

                totals.set(product.categoryId, {

                    name: product.category,

                    quantity: 0,

                    amountCents: 0

                });

            }

            const row = totals.get(
                product.categoryId
            );

            row.quantity += product.quantity;

            row.amountCents += product.amountCents;

        }

        const rows = Array.from(
            totals.values()
        ).sort(
            (a, b) => b.amountCents - a.amountCents
        );

        if (rows.length === 0) {

            $("an-category-table").innerHTML = `
                <tr>
                    <td colspan="4"
                        class="empty-state">
                        目前沒有分類銷售資料
                    </td>
                </tr>
            `;

            return;

        }

        $("an-category-table").innerHTML =
            rows.map(row => `

                <tr>

                    <td>${escapeHTML(row.name)}</td>

                    <td>${row.quantity}</td>

                    <td>
                        ${formatPrice(row.amountCents / 100)}
                    </td>

                    <td>
                        ${percent(
                            totalCents > 0
                                ? row.amountCents / totalCents * 100
                                : 0
                        )}
                    </td>

                </tr>

            `).join("");

    }

    // CSV 格式處理，避免試算表公式注入

    function csvCell(value) {

        let text = String(value ?? "");

        if (/^[\s\uFEFF]*[=+\-@]/.test(text) ||
            /^[\t\r\n]/.test(text)) {

            text = "'" + text;

        }

        return '"' +
            text.replace(/"/g, '""') +
            '"';

    }

    // 匯出 CSV 報表

    async function exportCSV() {

        if (busy || !loaded || !report.length) {
            return;
        }

        $("an-export").disabled = true;

        try {

            if (!(await requireAdmin())) return;

            if (!loaded || !report.length) return;

            const rows = [

                [
                    "排名",
                    "商品編號",
                    "商品名稱",
                    "商品分類",
                    "銷售數量",
                    "銷售金額",
                    "貢獻率",
                    "累計貢獻率",
                    "ABC 類別",
                    "管理建議"
                ],

                ...report.map(p => [

                    p.rank,
                    p.id,
                    p.name,
                    p.category,
                    p.quantity,
                    (p.amountCents / 100).toFixed(2),
                    percent(p.share),
                    percent(p.cumulative),
                    p.grade,
                    recommendation(p.grade)

                ])

            ];

            const csv = "\uFEFF" + rows.map(

                row => row.map(csvCell).join(",")

            ).join("\r\n");

            const blob = new Blob(
                [csv],
                { type: "text/csv;charset=utf-8;" }
            );

            const url = URL.createObjectURL(blob);

            const link = document.createElement("a");

            link.href = url;

            link.download =
                "Azure-Journal-ABC-" +
                taiwanDate() + ".csv";

            document.body.appendChild(link);

            link.click();

            link.remove();

            setTimeout(() => {
                URL.revokeObjectURL(url);
            }, 1000);

            showMessage("已提出 CSV 報表下載請求。");

        } catch (error) {

            showMessage(
                "匯出失敗，請重新嘗試。",
                true
            );

        } finally {

            $("an-export").disabled =
                busy || !loaded || !report.length;

        }

    }

    document.addEventListener(
        "DOMContentLoaded",
        buildAnalytics
    );

})();
