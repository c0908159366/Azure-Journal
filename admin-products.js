
/* =========================================
   Azure Journal - 商品管理系統
   admin-products.js
========================================= */

(function () {

    let products = [];
    let categories = [];
    let editingId = null;
    let busy = false;
    let loading = false;

    const $ = id => document.getElementById(id);


    // 建立商品管理介面

    function buildProductPage() {

        const page = $("page-products");

        if (!page) return;

        page.innerHTML = `

            <style>

                .pm-toolbar {
                    display: flex;
                    flex-wrap: wrap;
                    align-items: center;
                    gap: 12px;
                    margin-bottom: 20px;
                }

                .pm-toolbar input,
                .pm-toolbar select {
                    width: auto;
                    flex: 1;
                    min-width: 130px;
                }

                .pm-button {
                    background: #2458a6;
                    color: white;
                    border: none;
                    border-radius: 5px;
                    padding: 12px 18px;
                    cursor: pointer;
                    font-size: 14px;
                }

                .pm-button:hover {
                    background: #173d70;
                }

                .pm-button:disabled {
                    opacity: .5;
                    cursor: not-allowed;
                }

                .pm-secondary {
                    background: #eaf5fc;
                    color: #2458a6;
                }

                .pm-secondary:hover {
                    background: #dce7ef;
                }

                .pm-form-grid {
                    display: grid;
                    grid-template-columns:
                        repeat(2, minmax(0, 1fr));
                    gap: 20px;
                }

                .pm-full {
                    grid-column: 1 / -1;
                }

                .pm-form-grid input,
                .pm-form-grid select,
                .pm-form-grid textarea {
                    width: 100%;
                    box-sizing: border-box;
                }

                .pm-form-grid textarea {
                    min-height: 110px;
                    resize: vertical;
                }

                .pm-actions {
                    display: flex;
                    flex-wrap: wrap;
                    gap: 8px;
                }

                .pm-image {
                    width: 65px;
                    height: 65px;
                    object-fit: cover;
                    border-radius: 5px;
                    background: #eaf5fc;
                }

                .pm-no-image {
                    width: 65px;
                    height: 65px;
                    display: grid;
                    place-items: center;
                    background: #eaf5fc;
                    color: #718096;
                    font-size: 11px;
                    border-radius: 5px;
                }

                .pm-preview {
                    width: 150px;
                    height: 150px;
                    object-fit: cover;
                    border-radius: 6px;
                    margin-top: 12px;
                    border: 1px solid #dce7ef;
                }

                .pm-status {
                    display: inline-block;
                    padding: 5px 10px;
                    border-radius: 4px;
                    font-size: 12px;
                }

                .pm-active {
                    background: #e8f5ed;
                    color: #267448;
                }

                .pm-inactive {
                    background: #eeeeee;
                    color: #666666;
                }

                .pm-message {
                    font-size: 14px;
                    color: #2458a6;
                    margin: 15px 0;
                    line-height: 1.8;
                }

                .pm-error {
                    color: #c0392b;
                }

                .pm-hint {
                    font-size: 12px;
                    color: #718096;
                    line-height: 1.8;
                    margin-top: 8px;
                }

                @media (max-width: 700px) {

                    .pm-form-grid {
                        grid-template-columns: 1fr;
                    }

                    .pm-toolbar {
                        align-items: stretch;
                    }

                    .pm-toolbar input,
                    .pm-toolbar select {
                        width: 100%;
                    }

                }

            </style>


            <!-- 商品編輯表單 -->

            <div id="pm-editor"
                 class="panel"
                 hidden>

                <div class="panel-header">

                    <h3 id="pm-form-title">
                        新增商品
                    </h3>

                    <button type="button"
                            id="pm-close"
                            class="pm-button pm-secondary">
                        關閉
                    </button>

                </div>

                <form id="pm-form">

                    <div class="pm-form-grid">

                        <div class="form-group">

                            <label for="pm-name">
                                商品名稱 *
                            </label>

                            <input id="pm-name"
                                   type="text"
                                   maxlength="100"
                                   required>

                        </div>

                        <div class="form-group">

                            <label for="pm-category">
                                商品分類 *
                            </label>

                            <select id="pm-category"
                                    required>
                            </select>

                        </div>

                        <div class="form-group">

                            <label for="pm-price">
                                商品價格（NT$）*
                            </label>

                            <input id="pm-price"
                                   type="number"
                                   min="0"
                                   max="99999999"
                                   step="1"
                                   required>

                        </div>

                        <div class="form-group">

                            <label for="pm-material">
                                商品材質
                            </label>

                            <input id="pm-material"
                                   type="text"
                                   maxlength="200"
                                   placeholder="例如：925 純銀">

                        </div>

                        <div class="form-group pm-full">

                            <label for="pm-description">
                                商品描述
                            </label>

                            <textarea
                                id="pm-description"
                                maxlength="5000"
                                placeholder="輸入商品特色及介紹">
                            </textarea>

                        </div>

                        <div class="form-group pm-full">

                            <label for="pm-image-url">
                                商品圖片網址
                            </label>

                            <input id="pm-image-url"
                                   type="url"
                                   placeholder="https://...">

                            <p class="pm-hint">
                                目前先使用 HTTPS 圖片網址，
                                下一階段將加入直接上傳圖片功能。
                            </p>

                            <img id="pm-preview"
                                 class="pm-preview"
                                 alt="商品圖片預覽"
                                 hidden>

                        </div>

                        <div class="form-group">

                            <label for="pm-active">
                                商品狀態
                            </label>

                            <select id="pm-active">

                                <option value="false">
                                    下架／草稿
                                </option>

                                <option value="true">
                                    上架
                                </option>

                            </select>

                            <p class="pm-hint">
                                新商品建議先儲存為下架，
                                完成規格及庫存後再上架。
                            </p>

                        </div>

                        <div class="pm-full pm-actions">

                            <button type="submit"
                                    id="pm-save"
                                    class="pm-button">
                                儲存商品
                            </button>

                            <button type="button"
                                    id="pm-cancel"
                                    class="pm-button pm-secondary">
                                取消
                            </button>

                        </div>

                    </div>

                    <p id="pm-form-message"
                       class="pm-message"
                       role="status">
                    </p>

                </form>

            </div>


            <!-- 商品列表 -->

            <div class="panel">

                <div class="panel-header">

                    <h3>商品列表</h3>

                    <button id="pm-add"
                            class="pm-button">
                        ＋ 新增商品
                    </button>

                </div>

                <div class="pm-toolbar">

                    <input id="pm-search"
                           type="search"
                           placeholder="搜尋商品名稱或材質">

                    <select id="pm-filter-category">
                        <option value="">
                            全部分類
                        </option>
                    </select>

                    <select id="pm-filter-status">

                        <option value="">
                            全部狀態
                        </option>

                        <option value="true">
                            上架中
                        </option>

                        <option value="false">
                            下架中
                        </option>

                    </select>

                    <button id="pm-refresh"
                            class="pm-button pm-secondary">
                        ↻ 重新整理
                    </button>

                </div>

                <p id="pm-message"
                   class="pm-message"
                   role="status">
                </p>

                <div class="table-wrapper">

                    <table class="admin-table">

                        <thead>

                            <tr>
                                <th>圖片</th>
                                <th>商品名稱</th>
                                <th>分類</th>
                                <th>材質</th>
                                <th>價格</th>
                                <th>狀態</th>
                                <th>操作</th>
                            </tr>

                        </thead>

                        <tbody id="pm-list"></tbody>

                    </table>

                </div>

            </div>

        `;

        bindEvents();

    }


    // 顯示訊息

    function message(text, error = false, form = false) {

        const element = $(
            form ? "pm-form-message" : "pm-message"
        );

        element.textContent = text;

        element.className = error
            ? "pm-message pm-error"
            : "pm-message";

    }


    // 控制操作按鈕

    function setBusy(value) {

        busy = value;

        document.querySelectorAll(
            "#page-products button"
        ).forEach(button => {

            button.disabled = value || loading;

        });

    }


    // 讀取商品與分類

    async function loadProducts() {

        if (loading || busy) return;

        loading = true;

        setBusy(false);

        message("正在讀取商品資料...");

        try {

            if (!(await requireAdmin())) return;

            const result = await Promise.all([

                readAllRows(
                    "products",
                    "id, name, price, description, material, image_url, category_id, is_active, created_at"
                ),

                readAllRows(
                    "categories",
                    "id, name"
                )

            ]);

            products = result[0].sort(
                (a, b) => Number(b.id) - Number(a.id)
            );

            categories = result[1];

            renderCategoryOptions();

            renderProducts();

        } catch (error) {

            console.error("商品讀取失敗：", error);

            message(
                "商品讀取失敗，請重新整理後再試。",
                true
            );

        } finally {

            loading = false;

            setBusy(false);

        }

    }


    // 產生分類選項

    function renderCategoryOptions() {

        const filter = $("pm-filter-category");
        const form = $("pm-category");

        const oldFilter = filter.value;
        const oldCategory = form.value;

        const options = categories.map(category => `

            <option value="${escapeHTML(category.id)}">
                ${escapeHTML(category.name)}
            </option>

        `).join("");

        filter.innerHTML =
            '<option value="">全部分類</option>'
            + options;

        form.innerHTML =
            '<option value="">請選擇分類</option>'
            + options;

        filter.value = oldFilter;

        if (filter.selectedIndex < 0) {
            filter.value = "";
        }

        form.value = oldCategory;

        if (form.selectedIndex < 0) {
            form.value = "";
        }

    }


    // 顯示商品列表及篩選

    function renderProducts() {

        const search = $("pm-search")
            .value.trim().toLowerCase();

        const categoryId =
            $("pm-filter-category").value;

        const status =
            $("pm-filter-status").value;

        const categoryMap = new Map(

            categories.map(category => [
                String(category.id),
                category.name
            ])

        );

        const filtered = products.filter(product => {

            const matchesSearch =

                String(product.name || "")
                    .toLowerCase().includes(search)

                ||

                String(product.material || "")
                    .toLowerCase().includes(search);

            const matchesCategory =

                !categoryId ||

                String(product.category_id)
                    === categoryId;

            const matchesStatus =

                !status ||

                String(product.is_active === true)
                    === status;

            return matchesSearch
                && matchesCategory
                && matchesStatus;

        });


        message(
            "共 " + products.length +
            " 項商品，目前顯示 " +
            filtered.length + " 項。"
        );


        if (filtered.length === 0) {

            $("pm-list").innerHTML = `

                <tr>
                    <td colspan="7"
                        class="empty-state">
                        沒有符合條件的商品
                    </td>
                </tr>

            `;

            return;

        }


        $("pm-list").innerHTML = filtered.map(product => {

            const image = safeImageURL(
                product.image_url
            );

            const category = categoryMap.get(
                String(product.category_id)
            ) || "未分類";

            const active = product.is_active === true;

            return `

                <tr>

                    <td>

                        ${image

                            ? `<img class="pm-image"
                                    src="${escapeHTML(image)}"
                                    alt="${escapeHTML(product.name)}"
                                    loading="lazy">`

                            : `<div class="pm-no-image">
                                    無圖片
                               </div>`

                        }

                    </td>

                    <td>
                        ${escapeHTML(product.name)}
                    </td>

                    <td>
                        ${escapeHTML(category)}
                    </td>

                    <td>
                        ${escapeHTML(product.material || "—")}
                    </td>

                    <td>
                        ${formatPrice(product.price)}
                    </td>

                    <td>

                        <span class="pm-status ${
                            active ? "pm-active" : "pm-inactive"
                        }">

                            ${active ? "上架中" : "下架中"}

                        </span>

                    </td>

                    <td>

                        <div class="pm-actions">

                            <button class="pm-button pm-secondary"
                                    data-action="edit"
                                    data-id="${escapeHTML(product.id)}">
                                編輯
                            </button>

                            <button class="pm-button pm-secondary"
                                    data-action="toggle"
                                    data-id="${escapeHTML(product.id)}">

                                ${active ? "下架" : "上架"}

                            </button>

                        </div>

                    </td>

                </tr>

            `;

        }).join("");

        setBusy(busy);

    }


    // 開啟新增或編輯表單

    function openEditor(product = null) {

        if (busy || loading) return;

        $("pm-form").reset();

        editingId = product ? product.id : null;

        $("pm-form-title").textContent = product
            ? "編輯商品"
            : "新增商品";

        $("pm-name").value =
            product?.name || "";

        $("pm-category").value =
            product?.category_id || "";

        $("pm-price").value =
            product?.price ?? "";

        $("pm-material").value =
            product?.material || "";

        $("pm-description").value =
            product?.description || "";

        $("pm-image-url").value =
            product?.image_url || "";

        $("pm-active").value =
            product?.is_active === true
                ? "true"
                : "false";

        message("", false, true);

        $("pm-editor").hidden = false;

        updatePreview();

        $("pm-editor").scrollIntoView({
            behavior: "smooth",
            block: "start"
        });

        $("pm-name").focus();

    }


    // 關閉表單

    function closeEditor() {

        editingId = null;

        $("pm-form").reset();

        $("pm-editor").hidden = true;

        $("pm-preview").hidden = true;

        $("pm-preview").removeAttribute("src");

        message("", false, true);

    }


    // 更新圖片預覽

    function updatePreview() {

        const url = safeImageURL(
            $("pm-image-url").value.trim()
        );

        const preview = $("pm-preview");

        if (!url) {

            preview.hidden = true;

            preview.removeAttribute("src");

            return;

        }

        preview.src = url;

        preview.hidden = false;

    }


    // 檢查商品是否有可販售庫存

    async function hasAvailableStock(productId) {

        const { data, error } = await db

            .from("product_variants")

            .select("id")

            .eq("product_id", productId)

            .gt("stock", 0)

            .limit(1);

        if (error) throw error;

        return Boolean(data && data.length);

    }


    // 新增或修改商品

    async function saveProduct(event) {

        event.preventDefault();

        if (busy || loading) return;

        const name = $("pm-name").value.trim();

        const rawPrice = $("pm-price").value;

        const price = Number(rawPrice);

        const categoryId = $("pm-category").value;

        const imageUrl =
            $("pm-image-url").value.trim();

        const active =
            $("pm-active").value === "true";


        if (!name) {

            message("請輸入商品名稱。", true, true);

            return;

        }

        if (
            rawPrice === "" ||
            !Number.isSafeInteger(price) ||
            price < 0 ||
            price > 99999999
        ) {

            message(
                "請輸入有效的非負整數價格。",
                true,
                true
            );

            return;

        }

        if (!categories.some(
            category =>
                String(category.id) === categoryId
        )) {

            message("請選擇有效分類。", true, true);

            return;

        }

        if (imageUrl && !safeImageURL(imageUrl)) {

            message(
                "圖片必須使用有效的 HTTPS 網址。",
                true,
                true
            );

            return;

        }

        if (editingId === null && active) {

            message(
                "新商品請先儲存為下架，完成規格與庫存後再上架。",
                true,
                true
            );

            return;

        }


        const payload = {

            name: name,

            price: price,

            category_id: categoryId,

            material:
                $("pm-material").value.trim() || null,

            description:
                $("pm-description").value.trim() || null,

            image_url: imageUrl || null,

            is_active: active

        };


        setBusy(true);

        message("正在儲存商品...", false, true);

        let success = false;

        const isNew = editingId === null;

        try {

            if (!(await requireAdmin())) return;

            if (!isNew && active) {

                const original = products.find(
                    p => String(p.id) === String(editingId)
                );

                if (!original?.is_active) {

                    if (!(await hasAvailableStock(editingId))) {

                        throw new Error(
                            "商品尚未建立可販售庫存，請先維持下架。"
                        );

                    }

                }

            }


            let result;

            if (isNew) {

                result = await db

                    .from("products")

                    .insert(payload)

                    .select("id")

                    .single();

            } else {

                result = await db

                    .from("products")

                    .update(payload)

                    .eq("id", editingId)

                    .select("id")

                    .single();

            }

            if (result.error) throw result.error;

            if (!result.data) {

                throw new Error(
                    "沒有成功儲存商品，請確認權限。"
                );

            }

            success = true;

            closeEditor();

        } catch (error) {

            console.error("商品儲存失敗：", error);

            message(
                "儲存失敗：" + error.message,
                true,
                true
            );

        } finally {

            setBusy(false);

        }


        if (success) {

            await loadProducts();

            message(
                isNew
                    ? "商品已成功新增！目前可繼續編輯。"
                    : "商品資料已成功更新！"
            );

        }

    }


    // 商品上架及下架

    async function toggleProduct(product) {

        if (busy || loading) return;

        const active = product.is_active !== true;

        const action = active ? "上架" : "下架";

        const confirmed = window.confirm(

            "確定要" + action +
            "「" + product.name + "」嗎？"

        );

        if (!confirmed) return;

        setBusy(true);

        let success = false;

        try {

            if (!(await requireAdmin())) return;

            if (active) {

                if (!(await hasAvailableStock(product.id))) {

                    throw new Error(
                        "商品尚未建立可販售庫存，暫時無法上架。"
                    );

                }

            }

            const { data, error } = await db

                .from("products")

                .update({
                    is_active: active
                })

                .eq("id", product.id)

                .select("id")

                .single();

            if (error) throw error;

            if (!data) {

                throw new Error("沒有成功更新商品。");

            }

            success = true;

            closeEditor();

        } catch (error) {

            console.error("狀態修改失敗：", error);

            message(
                action + "失敗：" + error.message,
                true
            );

        } finally {

            setBusy(false);

        }

        if (success) {

            await loadProducts();

            message(
                "商品已成功" + action + "！"
            );

        }

    }


    // 綁定操作事件

    function bindEvents() {

        $("pm-add").addEventListener(
            "click",
            () => openEditor()
        );

        $("pm-close").addEventListener(
            "click",
            closeEditor
        );

        $("pm-cancel").addEventListener(
            "click",
            closeEditor
        );

        $("pm-refresh").addEventListener(
            "click",
            loadProducts
        );

        $("pm-search").addEventListener(
            "input",
            renderProducts
        );

        $("pm-filter-category").addEventListener(
            "change",
            renderProducts
        );

        $("pm-filter-status").addEventListener(
            "change",
            renderProducts
        );

        $("pm-image-url").addEventListener(
            "input",
            updatePreview
        );

        $("pm-preview").addEventListener(
            "error",
            () => {

                $("pm-preview").hidden = true;

                message(
                    "圖片無法載入，請確認網址。",
                    true,
                    true
                );

            }
        );

        $("pm-form").addEventListener(
            "submit",
            saveProduct
        );


        // 商品列表操作按鈕

        $("pm-list").addEventListener("click", event => {

            const button = event.target.closest(
                "button[data-action]"
            );

            if (!button || busy || loading) return;

            const product = products.find(

                item =>
                    String(item.id) === button.dataset.id

            );

            if (!product) return;

            if (button.dataset.action === "edit") {

                openEditor(product);

            }

            if (button.dataset.action === "toggle") {

                toggleProduct(product);

            }

        });


        // 點擊商品管理選單時載入最新資料

        const menuButton = document.querySelector(
            '.menu-button[data-page="products"]'
        );

        if (menuButton) {

            menuButton.addEventListener(
                "click",
                () => {

                    if (currentAdmin) {

                        loadProducts();

                    }

                }
            );

        }

    }


    // 初始化商品管理功能

    document.addEventListener(
        "DOMContentLoaded",
        buildProductPage
    );

})();
