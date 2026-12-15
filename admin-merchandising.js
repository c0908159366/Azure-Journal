
/* =========================================
   Azure Journal
   商品上市日期與風格管理
   admin-merchandising.js
========================================= */

(function () {

    const $ = id => document.getElementById(id);

    let currentId = null;
    let loading = false;
    let saving = false;
    let requestId = 0;

    function initialize() {

        const page = $("page-products");
        const list = $("pm-list");

        if (!page || !list) return;

        const panel = document.createElement("div");

        panel.id = "merch-panel";
        panel.className = "panel";
        panel.hidden = true;

        panel.innerHTML = `

            <style>

                .merch-subtitle {
                    color: #5B86A6;
                    font-size: 11px;
                    letter-spacing: 2px;
                    margin-bottom: 8px;
                }

                .merch-product {
                    color: #102A45;
                    font-size: 18px;
                    margin: 16px 0;
                }

                .merch-field {
                    margin-bottom: 24px;
                }

                .merch-field label {
                    display: block;
                    margin-bottom: 10px;
                    font-weight: 600;
                }

                #merch-date {
                    width: 100%;
                    max-width: 320px;
                    padding: 12px;
                    border: 1px solid #C7D9E8;
                    border-radius: 6px;
                    box-sizing: border-box;
                }

                .merch-hint {
                    font-size: 12px;
                    color: #52606D;
                    line-height: 1.8;
                    margin-top: 10px;
                }

                .merch-preview {
                    background: #F2F6FA;
                    border-radius: 8px;
                    padding: 15px;
                    margin-top: 15px;
                    font-size: 13px;
                    line-height: 1.8;
                    color: #2C4D63;
                }

                .merch-styles {
                    display: grid;
                    grid-template-columns:
                        repeat(2, minmax(0, 1fr));
                    gap: 12px;
                }

                .merch-option {
                    display: flex !important;
                    align-items: center;
                    gap: 12px;
                    padding: 16px;
                    border: 1px solid #C7D9E8;
                    border-radius: 8px;
                    cursor: pointer;
                    background: #FFFFFF;
                    margin: 0 !important;
                }

                .merch-option:has(input:checked) {
                    background: #E2ECF4;
                    border-color: #5B86A6;
                }

                .merch-option input {
                    width: 17px !important;
                    height: 17px;
                    flex-shrink: 0;
                    accent-color: #5B86A6;
                }

                .merch-style-name {
                    display: block;
                    color: #102A45;
                    font-size: 14px;
                }

                .merch-style-en {
                    display: block;
                    color: #5B86A6;
                    font-size: 11px;
                    font-weight: 400;
                    margin-top: 5px;
                }

                .merch-actions {
                    display: flex;
                    gap: 10px;
                    flex-wrap: wrap;
                    margin-top: 20px;
                }

                #merch-message {
                    font-size: 13px;
                    line-height: 1.8;
                    margin-top: 15px;
                }

                @media (max-width: 600px) {

                    .merch-styles {
                        grid-template-columns: 1fr;
                    }

                }

            </style>

            <div class="panel-header">

                <div>
                    <div class="merch-subtitle">
                        PRODUCT MERCHANDISING
                    </div>

                    <h3>商品展示設定</h3>
                </div>

                <button type="button"
                        id="merch-close"
                        class="pm-button pm-secondary">
                    關閉
                </button>

            </div>

            <div id="merch-product"
                 class="merch-product">
            </div>

            <form id="merch-form">

                <fieldset id="merch-fields"
                          style="border:0;padding:0;margin:0"
                          disabled>

                    <div class="merch-field">

                        <label for="merch-date">
                            商品上市日期
                        </label>

                        <input type="date"
                               id="merch-date"
                               min="1900-01-01"
                               max="9999-12-31">

                        <p class="merch-hint">
                            上市後 14 天內列入新品展示。
                            未填寫則不顯示新品標籤。
                            日期以台灣時間為準。
                        </p>

                        <div id="merch-preview"
                             class="merch-preview">
                        </div>

                    </div>

                    <div class="merch-field">

                        <label>商品風格</label>

                        <p class="merch-hint">
                            可同時選擇多種風格，
                            也可以不設定任何風格。
                        </p>

                        <div id="merch-styles"
                             class="merch-styles">
                        </div>

                        <p id="merch-count"
                           class="merch-hint">
                        </p>

                    </div>

                    <div class="merch-actions">

                        <button type="submit"
                                id="merch-save"
                                class="pm-button">
                            儲存展示設定
                        </button>

                        <button type="button"
                                id="merch-clear"
                                class="pm-button pm-secondary">
                            清除設定
                        </button>

                    </div>

                </fieldset>

            </form>

            <p id="merch-message"
               role="status"
               aria-live="polite">
            </p>

        `;

        page.insertBefore(panel, page.firstChild);

        $("merch-close").addEventListener(
            "click",
            closePanel
        );

        $("merch-date").addEventListener(
            "change",
            updatePreview
        );

        $("merch-styles").addEventListener(
            "change",
            updateCount
        );

        $("merch-form").addEventListener(
            "submit",
            saveSettings
        );

        $("merch-clear").addEventListener(
            "click",
            () => {

                if (loading || saving) return;

                $("merch-date").value = "";

                $("merch-styles")
                    .querySelectorAll("input")
                    .forEach(input => {
                        input.checked = false;
                    });

                updatePreview();
                updateCount();

                showMessage(
                    "已清除選擇，按下儲存後才會生效。"
                );

            }
        );


        // 在原本商品列表加入展示設定按鈕

        function addButtons() {

            list.querySelectorAll(
                'button[data-action="edit"]'
            ).forEach(editButton => {

                const actions = editButton.parentElement;

                if (actions.querySelector(
                    ".merch-open"
                )) return;

                const button =
                    document.createElement("button");

                button.type = "button";

                button.className =
                    "pm-button pm-secondary merch-open";

                button.textContent = "展示設定";

                button.dataset.productId =
                    editButton.dataset.id;

                actions.appendChild(button);

            });

        }

        const observer = new MutationObserver(
            addButtons
        );

        observer.observe(list, {
            childList: true,
            subtree: true
        });

        addButtons();


        list.addEventListener("click", event => {

            const button = event.target.closest(
                ".merch-open"
            );

            if (!button) return;

            openPanel(button.dataset.productId);

        });

    }


    // 顯示操作訊息

    function showMessage(text, error = false) {

        $("merch-message").textContent = text;

        $("merch-message").style.color =
            error ? "#C0392B" : "#2458A6";

    }


    // 控制表單狀態

    function updateBusy() {

        $("merch-fields").disabled =
            loading || saving || currentId === null;

        $("merch-close").disabled = saving;

    }


    // 台灣日期格式

    function taiwanDate(value) {

        if (!value) return "";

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
            parts.find(p => p.type === type)?.value;

        return [
            get("year"),
            get("month"),
            get("day")
        ].join("-");

    }


    // 新品期間預覽

    function updatePreview() {

        const value = $("merch-date").value;

        const preview = $("merch-preview");

        if (!value) {

            preview.textContent =
                "未設定上市日期，不列入新品專區。";

            return;

        }

        const start = new Date(
            value + "T00:00:00+08:00"
        );

        if (Number.isNaN(start.getTime())) {

            preview.textContent = "請輸入有效日期。";

            return;

        }

        const end = new Date(
            start.getTime() + 13 * 86400000
        );

        preview.textContent =
            "新品展示期間：" +
            value + " ～ " +
            taiwanDate(end) +
            "（商品必須已上架）";

    }


    // 更新已選擇風格數量

    function updateCount() {

        const count = $("merch-styles")
            .querySelectorAll("input:checked")
            .length;

        $("merch-count").textContent =
            "已選擇 " + count + " 種風格";

    }


    // 建立風格選項

    function renderStyles(styles, selectedIds) {

        const container = $("merch-styles");

        container.replaceChildren();

        const selected = new Set(
            selectedIds.map(String)
        );

        styles.forEach(style => {

            const label =
                document.createElement("label");

            label.className = "merch-option";

            const checkbox =
                document.createElement("input");

            checkbox.type = "checkbox";

            checkbox.value = String(style.id);

            checkbox.checked = selected.has(
                String(style.id)
            );

            const text =
                document.createElement("span");

            const name =
                document.createElement("span");

            name.className = "merch-style-name";
            name.textContent = style.name;

            const english =
                document.createElement("span");

            english.className = "merch-style-en";

            english.textContent =
                style.english_name || "";

            text.append(name, english);

            label.append(checkbox, text);

            container.appendChild(label);

        });

        if (!styles.length) {

            container.textContent =
                "目前沒有啟用中的風格。";

        }

        updateCount();

    }


    // 開啟商品展示設定

    async function openPanel(productId) {

        if (saving) return;

        const token = ++requestId;

        currentId = null;
        loading = true;

        $("merch-panel").hidden = false;

        $("merch-product").textContent =
            "正在讀取商品...";

        $("merch-date").value = "";

        $("merch-styles").replaceChildren();

        updatePreview();
        updateCount();
        updateBusy();

        showMessage("正在讀取展示設定...");

        $("merch-panel").scrollIntoView({
            behavior: "smooth",
            block: "start"
        });

        try {

            if (!(await requireAdmin())) {
                return;
            }

            const results = await Promise.all([

                db.from("products")
                    .select("id, name, launch_at")
                    .eq("id", productId)
                    .single(),

                db.from("styles")
                    .select(
                        "id, name, english_name, sort_order"
                    )
                    .eq("is_active", true)
                    .order("sort_order")
                    .order("id"),

                db.from("product_styles")
                    .select("style_id")
                    .eq("product_id", productId)

            ]);

            if (token !== requestId) return;

            for (const result of results) {

                if (result.error) {
                    throw result.error;
                }

            }

            const product = results[0].data;

            const styles = results[1].data || [];

            const relations = results[2].data || [];

            $("merch-product").textContent =
                product.name;

            $("merch-date").value =
                taiwanDate(product.launch_at);

            renderStyles(
                styles,
                relations.map(row => row.style_id)
            );

            updatePreview();

            currentId = product.id;

            showMessage("");

        } catch (error) {

            if (token !== requestId) return;

            console.error(error);

            showMessage(
                "讀取失敗：" + error.message,
                true
            );

        } finally {

            if (token === requestId) {

                loading = false;

                updateBusy();

            }

        }

    }


    // 儲存展示設定

    async function saveSettings(event) {

        event.preventDefault();

        if (
            loading ||
            saving ||
            currentId === null
        ) return;

        const date = $("merch-date").value;

        let launchAt = null;

        if (date) {

            const parsed = new Date(
                date + "T00:00:00+08:00"
            );

            if (Number.isNaN(parsed.getTime())) {

                showMessage("上市日期無效。", true);

                return;

            }

            launchAt = parsed.toISOString();

        }

        const styleIds = Array.from(

            $("merch-styles")
                .querySelectorAll("input:checked")

        ).map(input => input.value);

        saving = true;

        updateBusy();

        showMessage("正在儲存展示設定...");

        try {

            if (!(await requireAdmin())) {
                return;
            }

            const { error } = await db.rpc(
                "save_product_merchandising",
                {
                    p_product_id: currentId,
                    p_launch_at: launchAt,
                    p_style_ids: styleIds
                }
            );

            if (error) throw error;

            showMessage("展示設定已成功儲存！");

        } catch (error) {

            console.error(error);

            showMessage(
                "儲存失敗：" + error.message,
                true
            );

        } finally {

            saving = false;

            updateBusy();

        }

    }


    // 關閉設定面板

    function closePanel() {

        if (saving) return;

        requestId++;

        currentId = null;

        loading = false;

        $("merch-panel").hidden = true;

        showMessage("");

        updateBusy();

    }


    document.addEventListener(
        "DOMContentLoaded",
        initialize
    );

})();
