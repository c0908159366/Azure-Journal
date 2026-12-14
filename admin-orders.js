
/* =========================================
   Azure Journal - 訂單管理
   admin-orders.js
========================================= */

(function () {

    let orders = [];
    let orderItems = [];
    let products = [];
    let variants = [];
    let selectedId = null;
    let busy = false;

    const $ = id => document.getElementById(id);

    const statuses = [
        "待處理",
        "處理中",
        "已出貨",
        "已完成",
        "已取消"
    ];

    const transitions = {
        "待處理": ["處理中", "已取消"],
        "處理中": ["已出貨", "已取消"],
        "已出貨": ["已完成"],
        "已完成": [],
        "已取消": []
    };

    function money(value) {
        return "NT$ " + Number(value || 0)
            .toLocaleString("zh-TW");
    }

    function dateText(value) {
        return value
            ? new Date(value).toLocaleString("zh-TW")
            : "—";
    }

    // 建立訂單管理介面

    function buildOrdersPage() {

        const page = $("page-orders");

        if (!page) return;

        page.innerHTML = `

        <style>

            #page-orders .od-panel {
                background: white;
                border: 1px solid #dce7ef;
                border-radius: 12px;
                padding: 24px;
                margin-bottom: 20px;
            }

            #page-orders .od-grid {
                display: grid;
                grid-template-columns:
                    repeat(auto-fit, minmax(150px, 1fr));
                gap: 16px;
            }

            #page-orders .od-stat {
                background: #f0f7fc;
                padding: 20px;
                border-radius: 8px;
            }

            #page-orders .od-stat strong {
                display: block;
                font-size: 26px;
                color: #2458a6;
                margin-top: 10px;
            }

            #page-orders label {
                display: block;
                color: #64748b;
                font-size: 13px;
                margin-bottom: 8px;
            }

            #page-orders input,
            #page-orders select {
                width: 100%;
                padding: 12px;
                border: 1px solid #cbd5e1;
                border-radius: 6px;
                background: white;
                box-sizing: border-box;
            }

            #page-orders button {
                padding: 10px 18px;
                border: none;
                border-radius: 6px;
                background: #2458a6;
                color: white;
                cursor: pointer;
            }

            #page-orders button:disabled {
                opacity: .5;
                cursor: not-allowed;
            }

            #page-orders .od-secondary {
                background: #eaf5fc;
                color: #2458a6;
            }

            #page-orders .od-actions {
                display: flex;
                gap: 10px;
                flex-wrap: wrap;
                margin-top: 18px;
            }

            #page-orders .od-table-wrap {
                overflow-x: auto;
            }

            #page-orders table {
                width: 100%;
                border-collapse: collapse;
                white-space: nowrap;
            }

            #page-orders th,
            #page-orders td {
                padding: 14px;
                text-align: left;
                border-bottom: 1px solid #e2e8f0;
            }

            #page-orders th {
                color: #64748b;
                font-size: 13px;
            }

            #page-orders .od-info {
                padding: 14px;
                background: #f8fafc;
                border-radius: 6px;
                overflow-wrap: anywhere;
                white-space: pre-wrap;
            }

            #page-orders [hidden] {
                display: none !important;
            }

            #od-message {
                overflow-wrap: anywhere;
            }

        </style>

        <div class="od-panel">

            <div class="od-grid">

                <div class="od-stat">
                    全部訂單
                    <strong id="od-total">0</strong>
                </div>

                <div class="od-stat">
                    待處理訂單
                    <strong id="od-pending">0</strong>
                </div>

                <div class="od-stat">
                    已出貨訂單
                    <strong id="od-shipped">0</strong>
                </div>

                <div class="od-stat">
                    已完成訂單金額
                    <strong id="od-revenue">NT$ 0</strong>
                </div>

            </div>

        </div>

        <div class="od-panel">

            <h3>訂單搜尋及篩選</h3>

            <div class="od-grid">

                <div>
                    <label for="od-search">搜尋訂單</label>
                    <input id="od-search"
                        placeholder="訂單編號、姓名、電話">
                </div>

                <div>
                    <label for="od-status">訂單狀態</label>
                    <select id="od-status">
                        <option value="">全部狀態</option>
                        ${statuses.map(s =>
                            '<option>' + s + '</option>'
                        ).join("")}
                    </select>
                </div>

                <div>
                    <label for="od-delivery">配送方式</label>
                    <select id="od-delivery">
                        <option value="">全部方式</option>
                        <option>超商取貨</option>
                        <option>宅配</option>
                    </select>
                </div>

                <div>
                    <label for="od-sort">排序方式</label>
                    <select id="od-sort">
                        <option value="new">最新訂單</option>
                        <option value="old">最舊訂單</option>
                        <option value="high">金額由高到低</option>
                        <option value="low">金額由低到高</option>
                    </select>
                </div>

            </div>

            <div class="od-actions">

                <button id="od-refresh"
                    class="od-secondary">
                    重新整理
                </button>

                <button id="od-export">
                    匯出 CSV
                </button>

            </div>

            <p id="od-message" role="status"></p>

        </div>

        <div class="od-panel">

            <h3>訂單列表</h3>

            <p id="od-result-count"></p>

            <div class="od-table-wrap">

                <table>
                    <thead>
                        <tr>
                            <th>訂單編號</th>
                            <th>顧客姓名</th>
                            <th>配送方式</th>
                            <th>訂單金額</th>
                            <th>訂單狀態</th>
                            <th>建立時間</th>
                            <th>操作</th>
                        </tr>
                    </thead>
                    <tbody id="od-list"></tbody>
                </table>

            </div>

        </div>

        <div id="od-detail"
            class="od-panel" hidden>

            <h3 id="od-detail-title"></h3>

            <div class="od-grid">

                <div>
                    <h4>顧客資料</h4>
                    <div id="od-customer"
                        class="od-info"></div>
                </div>

                <div>
                    <h4>配送資訊</h4>
                    <div id="od-address"
                        class="od-info"></div>
                </div>

            </div>

            <h4>顧客備註</h4>

            <div id="od-note" class="od-info"></div>

            <h4>商品明細</h4>

            <div class="od-table-wrap">

                <table>
                    <thead>
                        <tr>
                            <th>商品名稱</th>
                            <th>顏色</th>
                            <th>尺寸</th>
                            <th>單價</th>
                            <th>數量</th>
                            <th>小計</th>
                        </tr>
                    </thead>
                    <tbody id="od-items"></tbody>
                </table>

            </div>

            <h3 id="od-detail-total"></h3>

            <p id="od-current-status"></p>

            <div id="od-status-editor">

                <label for="od-next-status">
                    更新訂單狀態
                </label>

                <select id="od-next-status"></select>

                <div class="od-actions">

                    <button id="od-save-status">
                        儲存訂單狀態
                    </button>

                </div>

            </div>

            <div class="od-actions">

                <button id="od-close"
                    class="od-secondary">
                    關閉訂單明細
                </button>

            </div>

        </div>

        `;

        bindEvents();

    }

    // 顯示操作訊息

    function showMessage(message, error = false) {

        $("od-message").textContent = message;

        $("od-message").style.color = error
            ? "#c0392b"
            : "#2458a6";

    }

    function setBusy(value) {

        busy = value;

        document.querySelectorAll(
            "#page-orders button, " +
            "#page-orders input, " +
            "#page-orders select"
        ).forEach(element => {

            element.disabled = value;

        });

        if (!value) {

            $("od-save-status").disabled =
                !$("od-next-status").value;

        }

    }

    // 讀取訂單資料

    async function fetchData() {

        const result = await Promise.all([

            readAllRows(
                "orders",
                "id,customer_name,phone,email," +
                "delivery_method,address,store_brand," +
                "store_name,note,total_amount,status,created_at"
            ),

            readAllRows(
                "order_items",
                "id,order_id,variant_id,quantity,unit_price"
            ),

            readAllRows(
                "products",
                "id,name"
            ),

            readAllRows(
                "product_variants",
                "id,product_id,color,size"
            )

        ]);

        orders = result[0];
        orderItems = result[1];
        products = result[2];
        variants = result[3];

        renderStats();
        renderOrders();

        if (selectedId !== null) {

            renderDetail(selectedId, false);

        }

    }

    async function loadOrders() {

        if (busy) return;

        setBusy(true);

        showMessage("正在載入訂單...");

        try {

            if (!(await requireAdmin())) {

                throw new Error("管理員驗證失敗");

            }

            await fetchData();

            showMessage("訂單載入完成。");

        } catch (error) {

            orders = [];
            orderItems = [];
            products = [];
            variants = [];
            selectedId = null;

            $("od-detail").hidden = true;

            renderStats();
            renderOrders();

            showMessage(error.message, true);

        } finally {

            setBusy(false);

        }

    }

    // 訂單統計

    function renderStats() {

        $("od-total").textContent = orders.length;

        $("od-pending").textContent =
            orders.filter(o =>
                o.status === "待處理"
            ).length;

        $("od-shipped").textContent =
            orders.filter(o =>
                o.status === "已出貨"
            ).length;

        const revenue = orders
            .filter(o => o.status === "已完成")
            .reduce((sum, o) =>
                sum + Number(o.total_amount), 0
            );

        $("od-revenue").textContent = money(revenue);

    }

    // 搜尋、篩選及排序

    function getFilteredOrders() {

        const keyword =
            $("od-search").value.trim().toLowerCase();

        const status = $("od-status").value;
        const delivery = $("od-delivery").value;
        const sort = $("od-sort").value;

        const result = orders.filter(order => {

            const searchable = [
                order.id,
                order.customer_name,
                order.phone
            ].join(" ").toLowerCase();

            return (
                (!keyword || searchable.includes(keyword))
                && (!status || order.status === status)
                && (!delivery ||
                    order.delivery_method === delivery)
            );

        });

        result.sort((a, b) => {

            if (sort === "old") {
                return new Date(a.created_at)
                    - new Date(b.created_at);
            }

            if (sort === "high") {
                return Number(b.total_amount)
                    - Number(a.total_amount);
            }

            if (sort === "low") {
                return Number(a.total_amount)
                    - Number(b.total_amount);
            }

            return new Date(b.created_at)
                - new Date(a.created_at);

        });

        return result;

    }

    // 顯示訂單列表

    function renderOrders() {

        const result = getFilteredOrders();

        const list = $("od-list");

        list.replaceChildren();

        $("od-result-count").textContent =
            "共 " + result.length + " 筆訂單";

        if (!result.length) {

            const cell = list.insertRow().insertCell();

            cell.colSpan = 7;
            cell.textContent = "沒有符合條件的訂單。";

            return;

        }

        result.forEach(order => {

            const row = list.insertRow();

            row.insertCell().textContent =
                "#" + order.id;

            row.insertCell().textContent =
                order.customer_name;

            row.insertCell().textContent =
                order.delivery_method;

            row.insertCell().textContent =
                money(order.total_amount);

            const statusCell = row.insertCell();

            statusCell.textContent = order.status;

            statusCell.style.color =
                order.status === "已取消"
                    ? "#c0392b"
                    : order.status === "已完成"
                        ? "#267448"
                        : "#2458a6";

            row.insertCell().textContent =
                dateText(order.created_at);

            const button =
                document.createElement("button");

            button.type = "button";
            button.textContent = "查看明細";
            button.disabled = busy;

            button.addEventListener("click", () => {

                renderDetail(order.id);

            });

            row.insertCell().appendChild(button);

        });

    }

    // 顯示訂單明細

    function renderDetail(id, scroll = true) {

        const order = orders.find(o =>
            String(o.id) === String(id)
        );

        if (!order) {

            selectedId = null;
            $("od-detail").hidden = true;

            return;

        }

        selectedId = order.id;

        $("od-detail").hidden = false;

        $("od-detail-title").textContent =
            "訂單 #" + order.id;

        $("od-customer").textContent = [
            "姓名：" + order.customer_name,
            "電話：" + order.phone,
            "Email：" + (order.email || "未填寫"),
            "下單時間：" + dateText(order.created_at)
        ].join("\n");

        $("od-address").textContent =
            order.delivery_method === "超商取貨"

            ? [
                "配送方式：超商取貨",
                "超商品牌：" + (order.store_brand || "—"),
                "門市名稱：" + (order.store_name || "—")
            ].join("\n")

            : [
                "配送方式：宅配",
                "收件地址：" + (order.address || "—")
            ].join("\n");

        $("od-note").textContent =
            order.note || "無備註";

        const items = orderItems.filter(item =>
            String(item.order_id) === String(order.id)
        );

        const list = $("od-items");

        list.replaceChildren();

        items.forEach(item => {

            const variant = variants.find(v =>
                String(v.id) === String(item.variant_id)
            );

            const product = variant
                ? products.find(p =>
                    String(p.id) ===
                    String(variant.product_id)
                )
                : null;

            const row = list.insertRow();

            row.insertCell().textContent =
                product ? product.name : "商品資料不存在";

            row.insertCell().textContent =
                variant ? variant.color : "—";

            row.insertCell().textContent =
                variant ? variant.size : "—";

            row.insertCell().textContent =
                money(item.unit_price);

            row.insertCell().textContent =
                item.quantity;

            row.insertCell().textContent =
                money(
                    Number(item.unit_price)
                    * Number(item.quantity)
                );

        });

        if (!items.length) {

            const cell = list.insertRow().insertCell();

            cell.colSpan = 6;
            cell.textContent = "此訂單沒有商品明細。";

        }

        $("od-detail-total").textContent =
            "訂單總金額：" + money(order.total_amount);

        $("od-current-status").textContent =
            "目前狀態：" + order.status;

        const allowed = transitions[order.status] || [];

        const select = $("od-next-status");

        select.replaceChildren();

        select.add(new Option("請選擇新狀態", ""));

        allowed.forEach(status => {

            select.add(new Option(status, status));

        });

        $("od-status-editor").hidden =
            allowed.length === 0;

        $("od-save-status").disabled = true;

        if (scroll) {

            $("od-detail").scrollIntoView({
                behavior: "smooth",
                block: "start"
            });

        }

    }

    // 更新訂單狀態

    async function saveStatus() {

        if (busy) return;

        const order = orders.find(o =>
            String(o.id) === String(selectedId)
        );

        if (!order) return;

        const nextStatus = $("od-next-status").value;

        if (!(transitions[order.status] || [])
            .includes(nextStatus)) {

            showMessage("不合法的訂單狀態。", true);

            return;

        }

        const message = nextStatus === "已取消"

            ? "確定取消訂單？系統將自動返還庫存，且無法恢復此訂單。"

            : "確定將訂單狀態更新為「"
                + nextStatus + "」？";

        if (!confirm(message)) return;

        setBusy(true);

        try {

            if (!(await requireAdmin())) {

                throw new Error("管理員驗證失敗");

            }

            const { data, error } = await db

                .from("orders")

                .update({
                    status: nextStatus
                })

                .eq("id", order.id)

                .eq("status", order.status)

                .select("id,status");

            if (error) throw error;

            if (!data || data.length !== 1) {

                await fetchData();

                throw new Error(
                    "訂單狀態已變動，請重新確認。"
                );

            }

            await fetchData();

            showMessage(

                nextStatus === "已取消"

                    ? "訂單已取消，庫存已自動返還。"

                    : "訂單狀態更新成功！"

            );

            alert(
                nextStatus === "已取消"
                    ? "訂單已取消，庫存已返還。"
                    : "訂單狀態更新成功！"
            );

        } catch (error) {

            showMessage(error.message, true);

            alert("更新失敗：" + error.message);

        } finally {

            setBusy(false);

        }

    }

    // CSV 欄位處理

    function csvCell(value) {

        let text = String(value ?? "");

        // 避免試算表將顧客輸入當成公式

        if (/^[\s]*[=+\-@]|^[\t\r\n]/.test(text)) {

            text = "'" + text;

        }

        return '"' + text.replace(/"/g, '""') + '"';

    }

    // 匯出目前篩選的訂單

    async function exportCSV() {

        if (busy) return;

        setBusy(true);

        try {

            if (!(await requireAdmin())) {

                throw new Error("管理員驗證失敗");

            }

            const result = getFilteredOrders();

            if (!result.length) {

                showMessage("沒有可匯出的訂單。", true);

                return;

            }

            if (!confirm(
                "CSV 包含顧客個人資料，請勿公開分享。確定匯出？"
            )) return;

            const rows = [[
                "訂單編號",
                "顧客姓名",
                "電話",
                "Email",
                "配送方式",
                "超商品牌",
                "門市名稱",
                "宅配地址",
                "訂單金額",
                "訂單狀態",
                "顧客備註",
                "建立時間"
            ]];

            result.forEach(order => {

                rows.push([
                    order.id,
                    order.customer_name,
                    order.phone ? "'" + order.phone : "",
                    order.email,
                    order.delivery_method,
                    order.store_brand,
                    order.store_name,
                    order.address,
                    order.total_amount,
                    order.status,
                    order.note,
                    dateText(order.created_at)
                ]);

            });

            const csv = "\uFEFF" + rows.map(row =>
                row.map(csvCell).join(",")
            ).join("\r\n");

            const blob = new Blob([csv], {
                type: "text/csv;charset=utf-8;"
            });

            const url = URL.createObjectURL(blob);

            const link = document.createElement("a");

            link.href = url;

            link.download =
                "Azure-Journal-orders-" +
                new Date().toISOString().slice(0, 10)
                + ".csv";

            document.body.appendChild(link);

            link.click();

            link.remove();

            setTimeout(() => {
                URL.revokeObjectURL(url);
            }, 1000);

            showMessage("訂單 CSV 已產生。");

        } catch (error) {

            showMessage(error.message, true);

        } finally {

            setBusy(false);

        }

    }

    // 綁定操作事件

    function bindEvents() {

        $("od-search").addEventListener(
            "input", renderOrders
        );

        ["od-status", "od-delivery", "od-sort"]
            .forEach(id => {

                $(id).addEventListener(
                    "change", renderOrders
                );

            });

        $("od-refresh").addEventListener(
            "click", loadOrders
        );

        $("od-export").addEventListener(
            "click", exportCSV
        );

        $("od-next-status").addEventListener(
            "change", () => {

                $("od-save-status").disabled =
                    busy || !$("od-next-status").value;

            }
        );

        $("od-save-status").addEventListener(
            "click", saveStatus
        );

        $("od-close").addEventListener(
            "click", () => {

                selectedId = null;

                $("od-detail").hidden = true;

            }
        );

        const menu = document.querySelector(
            '.menu-button[data-page="orders"]'
        );

        if (menu) {

            menu.addEventListener("click", () => {

                selectedId = null;

                $("od-detail").hidden = true;

                loadOrders();

            });

        }

    }

    document.addEventListener(
        "DOMContentLoaded",
        buildOrdersPage
    );

})();
