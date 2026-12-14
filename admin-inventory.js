
/* =========================================
   Azure Journal - 商品規格及庫存管理
   admin-inventory.js
========================================= */

(function () {

    let products = [];
    let variants = [];
    let busy = false;

    const $ = id => document.getElementById(id);

    // 建立庫存管理介面

    function buildInventoryPage() {

        const page = $("page-inventory");

        if (!page) return;

        page.innerHTML = `

            <style>

                #page-inventory .iv-panel {
                    background: white;
                    border: 1px solid #dce7ef;
                    border-radius: 12px;
                    padding: 24px;
                    margin-bottom: 20px;
                }

                #page-inventory .iv-grid {
                    display: grid;
                    grid-template-columns:
                        repeat(auto-fit, minmax(160px, 1fr));
                    gap: 16px;
                }

                #page-inventory label {
                    display: block;
                    font-size: 13px;
                    color: #64748b;
                    margin-bottom: 8px;
                }

                #page-inventory input,
                #page-inventory select {
                    width: 100%;
                    padding: 12px;
                    border: 1px solid #cbd5e1;
                    border-radius: 6px;
                    box-sizing: border-box;
                    background: white;
                    font-size: 14px;
                }

                #page-inventory button {
                    padding: 10px 18px;
                    border: none;
                    border-radius: 6px;
                    background: #2458a6;
                    color: white;
                    cursor: pointer;
                }

                #page-inventory button:disabled {
                    opacity: .5;
                    cursor: not-allowed;
                }

                #page-inventory .iv-secondary {
                    background: #eaf5fc;
                    color: #2458a6;
                }

                #page-inventory .iv-stat {
                    background: #f0f7fc;
                    padding: 20px;
                    border-radius: 8px;
                }

                #page-inventory .iv-stat strong {
                    display: block;
                    font-size: 28px;
                    color: #2458a6;
                    margin-top: 8px;
                }

                #page-inventory .iv-table-wrap {
                    overflow-x: auto;
                }

                #page-inventory table {
                    width: 100%;
                    border-collapse: collapse;
                    white-space: nowrap;
                }

                #page-inventory th,
                #page-inventory td {
                    text-align: left;
                    padding: 15px;
                    border-bottom: 1px solid #e2e8f0;
                }

                #page-inventory th {
                    color: #64748b;
                    font-size: 13px;
                }

                #page-inventory .iv-actions {
                    display: flex;
                    gap: 10px;
                    flex-wrap: wrap;
                    margin-top: 18px;
                }

                #page-inventory [hidden] {
                    display: none !important;
                }

                #iv-message {
                    overflow-wrap: anywhere;
                    margin: 15px 0;
                }

            </style>

            <div class="iv-panel">

                <label for="iv-product">
                    選擇管理商品
                </label>

                <select id="iv-product">
                    <option value="">
                        請選擇商品
                    </option>
                </select>

                <div class="iv-actions">

                    <button
                        id="iv-refresh"
                        class="iv-secondary"
                        type="button">
                        重新整理
                    </button>

                </div>

                <p id="iv-message" role="status"></p>

            </div>

            <div id="iv-content" hidden>

                <div class="iv-panel">

                    <h3 id="iv-product-name"></h3>

                    <p id="iv-product-status"></p>

                    <div class="iv-grid">

                        <div class="iv-stat">

                            商品規格數量

                            <strong id="iv-count">
                                0
                            </strong>

                        </div>

                        <div class="iv-stat">

                            商品總庫存

                            <strong id="iv-total">
                                0
                            </strong>

                        </div>

                        <div class="iv-stat">

                            缺貨規格數量

                            <strong id="iv-out">
                                0
                            </strong>

                        </div>

                    </div>

                    <div class="iv-actions">

                        <button
                            id="iv-toggle-active"
                            type="button">
                            正式上架商品
                        </button>

                    </div>

                </div>

                <div class="iv-panel">

                    <h3>商品規格列表</h3>

                    <div class="iv-table-wrap">

                        <table>

                            <thead>

                                <tr>
                                    <th>顏色</th>
                                    <th>尺寸</th>
                                    <th>庫存</th>
                                    <th>狀態</th>
                                    <th>操作</th>
                                </tr>

                            </thead>

                            <tbody id="iv-list"></tbody>

                        </table>

                    </div>

                    <div class="iv-actions">

                        <button
                            id="iv-add"
                            type="button">
                            ＋ 新增商品規格
                        </button>

                    </div>

                </div>

                <div
                    id="iv-editor"
                    class="iv-panel"
                    hidden>

                    <h3 id="iv-editor-title">
                        新增商品規格
                    </h3>

                    <form id="iv-form">

                        <input
                            id="iv-variant-id"
                            type="hidden">

                        <div class="iv-grid">

                            <div>

                                <label for="iv-color">
                                    顏色
                                </label>

                                <input
                                    id="iv-color"
                                    maxlength="50"
                                    placeholder="例如：銀色"
                                    required>

                            </div>

                            <div>

                                <label for="iv-size">
                                    尺寸
                                </label>

                                <input
                                    id="iv-size"
                                    maxlength="50"
                                    value="單一尺寸"
                                    required>

                            </div>

                            <div>

                                <label for="iv-stock">
                                    庫存數量
                                </label>

                                <input
                                    id="iv-stock"
                                    type="number"
                                    min="0"
                                    max="999999"
                                    step="1"
                                    value="0"
                                    required>

                            </div>

                        </div>

                        <div class="iv-actions">

                            <button
                                id="iv-save"
                                type="submit">
                                儲存規格
                            </button>

                            <button
                                id="iv-cancel"
                                type="button"
                                class="iv-secondary">
                                取消
                            </button>

                        </div>

                    </form>

                </div>

            </div>

        `;

        bindEvents();

    }


    // 顯示訊息

    function showMessage(message, error = false) {

        $("iv-message").textContent = message;

        $("iv-message").style.color = error

            ? "#c0392b"

            : "#2458a6";

    }


    // 取得目前選擇的商品

    function getCurrentProduct() {

        return products.find(

            product =>

                String(product.id) ===

                $("iv-product").value

        );

    }


    // 控制操作狀態

    function setBusy(value) {

        busy = value;

        document.querySelectorAll(

            "#page-inventory button, " +

            "#page-inventory input, " +

            "#page-inventory select"

        ).forEach(element => {

            element.disabled = value;

        });

        if (!value) {

            const product = getCurrentProduct();

            $("iv-toggle-active").disabled =

                !product ||

                (

                    !product.is_active &&

                    !variants.some(v => v.stock > 0)

                );

        }

    }


    // 載入商品清單

    async function loadProducts() {

        if (busy) return;

        setBusy(true);

        showMessage("正在載入商品...");

        try {

            if (!(await requireAdmin())) {

                throw new Error("管理員驗證失敗");

            }

            const previousId = $("iv-product").value;

            products = await readAllRows(

                "products",

                "id,name,price,is_active"

            );

            products.sort(

                (a, b) => a.name.localeCompare(

                    b.name, "zh-Hant"

                )

            );

            const select = $("iv-product");

            select.replaceChildren();

            select.add(

                new Option("請選擇商品", "")

            );

            products.forEach(product => {

                select.add(

                    new Option(

                        product.name +

                        (product.is_active

                            ? "（已上架）"

                            : "（未上架）"),

                        String(product.id)

                    )

                );

            });

            select.value = previousId;

            if (!select.value) {

                $("iv-content").hidden = true;

                variants = [];

            } else {

                await fetchVariants();

            }

            showMessage("商品載入完成。");

        } catch (error) {

            showMessage(error.message, true);

        } finally {

            setBusy(false);

        }

    }


    // 取得商品規格

    async function fetchVariants() {

        const product = getCurrentProduct();

        if (!product) {

            variants = [];

            $("iv-content").hidden = true;

            return;

        }

        const allVariants = await readAllRows(

            "product_variants",

            "id,product_id,color,size,stock"

        );

        variants = allVariants.filter(

            variant =>

                String(variant.product_id) ===

                String(product.id)

        );

        renderInventory();

    }


    // 選擇商品

    async function selectProduct() {

        if (busy) return;

        setBusy(true);

        closeEditor();

        $("iv-content").hidden = true;

        variants = [];

        try {

            await fetchVariants();

            showMessage("");

        } catch (error) {

            showMessage(error.message, true);

        } finally {

            setBusy(false);

        }

    }


    // 顯示商品規格與庫存

    function renderInventory() {

        const product = getCurrentProduct();

        if (!product) return;

        $("iv-content").hidden = false;

        $("iv-product-name").textContent =

            product.name;

        $("iv-product-status").textContent =

            product.is_active

                ? "商品狀態：已上架"

                : "商品狀態：未上架";

        $("iv-count").textContent = variants.length;

        const total = variants.reduce(

            (sum, variant) =>

                sum + Number(variant.stock),

            0

        );

        $("iv-total").textContent = total + " 件";

        $("iv-out").textContent = variants.filter(

            variant => variant.stock === 0

        ).length;

        $("iv-toggle-active").textContent =

            product.is_active

                ? "商品下架"

                : "正式上架商品";

        $("iv-toggle-active").disabled =

            busy ||

            (!product.is_active && total === 0);

        const list = $("iv-list");

        list.replaceChildren();

        if (variants.length === 0) {

            const row = list.insertRow();

            const cell = row.insertCell();

            cell.colSpan = 5;

            cell.textContent =

                "尚未建立商品規格，請先新增。";

            return;

        }

        variants.forEach(variant => {

            const row = list.insertRow();

            row.insertCell().textContent =

                variant.color;

            row.insertCell().textContent =

                variant.size;

            row.insertCell().textContent =

                variant.stock + " 件";

            const status = row.insertCell();

            status.textContent =

                variant.stock === 0

                    ? "缺貨"

                    : variant.stock <= 5

                        ? "庫存偏低"

                        : "庫存充足";

            status.style.color =

                variant.stock === 0

                    ? "#c0392b"

                    : variant.stock <= 5

                        ? "#b7791f"

                        : "#267448";

            const actions = row.insertCell();

            const button = document.createElement(

                "button"

            );

            button.type = "button";

            button.textContent = "編輯";

            button.disabled = busy;

            button.addEventListener(

                "click",

                () => openEditor(variant)

            );

            actions.appendChild(button);

        });

    }


    // 開啟新增或編輯表單

    function openEditor(variant = null) {

        if (busy || !getCurrentProduct()) return;

        $("iv-form").reset();

        $("iv-variant-id").value =

            variant ? variant.id : "";

        $("iv-editor-title").textContent =

            variant

                ? "編輯商品規格"

                : "新增商品規格";

        $("iv-color").value =

            variant ? variant.color : "";

        $("iv-size").value =

            variant ? variant.size : "單一尺寸";

        $("iv-stock").value =

            variant ? variant.stock : 0;

        $("iv-editor").hidden = false;

        $("iv-editor").scrollIntoView({

            behavior: "smooth",

            block: "nearest"

        });

    }


    function closeEditor() {

        $("iv-editor").hidden = true;

        $("iv-form").reset();

        $("iv-variant-id").value = "";

    }


    // 儲存商品規格

    async function saveVariant(event) {

        event.preventDefault();

        if (busy) return;

        const product = getCurrentProduct();

        if (!product) return;

        const variantId = $("iv-variant-id").value;

        const color = $("iv-color").value.trim();

        const size = $("iv-size").value.trim();

        const stockText = $("iv-stock").value;

        const stock = Number(stockText);

        if (!color || !size) {

            showMessage(

                "請填寫顏色及尺寸。", true

            );

            return;

        }

        if (

            stockText === "" ||

            !Number.isInteger(stock) ||

            stock < 0 ||

            stock > 999999

        ) {

            showMessage(

                "請輸入有效的庫存整數。", true

            );

            return;

        }

        const duplicate = variants.some(

            variant =>

                String(variant.id) !== variantId &&

                variant.color === color &&

                variant.size === size

        );

        if (duplicate) {

            showMessage(

                "相同顏色及尺寸的規格已存在。",

                true

            );

            return;

        }

        setBusy(true);

        try {

            if (!(await requireAdmin())) {

                throw new Error("管理員驗證失敗");

            }

            const values = {

                color,

                size,

                stock

            };

            if (variantId) {

                const original = variants.find(

                    v => String(v.id) === variantId

                );

                if (!original) {

                    throw new Error("找不到原始規格");

                }

                // 避免覆蓋顧客剛下單後的庫存

                const { data, error } = await db

                    .from("product_variants")

                    .update(values)

                    .eq("id", variantId)

                    .eq("product_id", product.id)

                    .eq("stock", original.stock)

                    .select("id");

                if (error) throw error;

                if (!data || data.length !== 1) {

                    await fetchVariants();

                    closeEditor();

                    throw new Error(

                        "庫存已變動，請重新編輯。"

                    );

                }

            } else {

                const { error } = await db

                    .from("product_variants")

                    .insert({

                        product_id: product.id,

                        ...values

                    });

                if (error) throw error;

            }

            closeEditor();

            await fetchVariants();

            showMessage("商品規格儲存成功！");

        } catch (error) {

            showMessage(

                error.code === "23505"

                    ? "相同規格已存在。"

                    : error.message,

                true

            );

        } finally {

            setBusy(false);

        }

    }


    // 商品上架與下架

    async function toggleProductActive() {

        if (busy) return;

        const product = getCurrentProduct();

        if (!product) return;

        const nextStatus = !product.is_active;

        if (!confirm(

            nextStatus

                ? "確定要正式上架此商品？"

                : "確定要下架此商品？"

        )) return;

        setBusy(true);

        try {

            if (!(await requireAdmin())) {

                throw new Error("管理員驗證失敗");

            }

            // 上架前重新確認即時庫存

            await fetchVariants();

            if (

                nextStatus &&

                !variants.some(v => v.stock > 0)

            ) {

                throw new Error(

                    "商品沒有可販售庫存，無法上架。"

                );

            }

            const { data, error } = await db

                .from("products")

                .update({

                    is_active: nextStatus

                })

                .eq("id", product.id)

                .select("id,is_active")

                .single();

            if (error) throw error;

            product.is_active = data.is_active;

            const option = Array.from(

                $("iv-product").options

            ).find(

                option =>

                    option.value === String(product.id)

            );

            if (option) {

                option.textContent =

                    product.name +

                    (product.is_active

                        ? "（已上架）"

                        : "（未上架）");

            }

            renderInventory();

            showMessage(

                nextStatus

                    ? "商品上架成功！"

                    : "商品已下架。"

            );

        } catch (error) {

            showMessage(error.message, true);

        } finally {

            setBusy(false);

        }

    }


    // 綁定操作事件

    function bindEvents() {

        $("iv-product").addEventListener(

            "change",

            selectProduct

        );

        $("iv-refresh").addEventListener(

            "click",

            () => {

                closeEditor();

                loadProducts();

            }

        );

        $("iv-add").addEventListener(

            "click",

            () => openEditor()

        );

        $("iv-cancel").addEventListener(

            "click",

            closeEditor

        );

        $("iv-form").addEventListener(

            "submit",

            saveVariant

        );

        $("iv-toggle-active").addEventListener(

            "click",

            toggleProductActive

        );

        const menuButton = document.querySelector(

            '.menu-button[data-page="inventory"]'

        );

        if (menuButton) {

            menuButton.addEventListener(

                "click",

                () => {

                    closeEditor();

                    loadProducts();

                }

            );

        }

    }


    // 初始化

    document.addEventListener(

        "DOMContentLoaded",

        buildInventoryPage

    );

})();
