
/* =========================================
   Azure Journal - 商品分類管理
   admin-categories.js
========================================= */

(function () {

    let categories = [];
    let products = [];
    let busy = false;

    const $ = id => document.getElementById(id);


    // 建立分類管理介面

    function buildCategoriesPage() {

        const page = $("page-categories");

        if (!page) {

            console.error("找不到分類管理區塊");

            return;

        }

        page.innerHTML = `

            <style>

                #page-categories .cg-panel {
                    background: white;
                    border: 1px solid #dce7ef;
                    border-radius: 12px;
                    padding: 24px;
                    margin-bottom: 20px;
                }

                #page-categories .cg-grid {
                    display: grid;
                    grid-template-columns:
                        repeat(auto-fit, minmax(150px, 1fr));
                    gap: 16px;
                }

                #page-categories .cg-stat {
                    background: #f0f7fc;
                    padding: 20px;
                    border-radius: 8px;
                }

                #page-categories .cg-stat strong {
                    display: block;
                    font-size: 28px;
                    color: #2458a6;
                    margin-top: 8px;
                }

                #page-categories label {
                    display: block;
                    font-size: 13px;
                    color: #64748b;
                    margin-bottom: 8px;
                }

                #page-categories input {
                    width: 100%;
                    padding: 12px;
                    border: 1px solid #cbd5e1;
                    border-radius: 6px;
                    box-sizing: border-box;
                    font-size: 14px;
                }

                #page-categories button {
                    padding: 10px 18px;
                    border: none;
                    border-radius: 6px;
                    background: #2458a6;
                    color: white;
                    cursor: pointer;
                }

                #page-categories button:disabled {
                    opacity: .5;
                    cursor: not-allowed;
                }

                #page-categories .cg-secondary {
                    background: #eaf5fc;
                    color: #2458a6;
                }

                #page-categories .cg-actions {
                    display: flex;
                    flex-wrap: wrap;
                    gap: 10px;
                    margin-top: 16px;
                }

                #page-categories .cg-table-wrap {
                    overflow-x: auto;
                }

                #page-categories table {
                    width: 100%;
                    border-collapse: collapse;
                    white-space: nowrap;
                }

                #page-categories th,
                #page-categories td {
                    padding: 15px;
                    text-align: left;
                    border-bottom: 1px solid #e2e8f0;
                }

                #page-categories th {
                    font-size: 13px;
                    color: #64748b;
                }

                #page-categories [hidden] {
                    display: none !important;
                }

                #cg-message {
                    margin-top: 15px;
                    overflow-wrap: anywhere;
                }

            </style>


            <div class="cg-panel">

                <div class="cg-grid">

                    <div class="cg-stat">

                        分類總數

                        <strong id="cg-total">0</strong>

                    </div>

                    <div class="cg-stat">

                        已使用分類

                        <strong id="cg-used">0</strong>

                    </div>

                    <div class="cg-stat">

                        尚未使用分類

                        <strong id="cg-empty">0</strong>

                    </div>

                </div>

            </div>


            <div class="cg-panel">

                <h3 id="cg-editor-title">

                    新增商品分類

                </h3>

                <form id="cg-form">

                    <input
                        id="cg-id"
                        type="hidden">

                    <label for="cg-name">

                        分類名稱

                    </label>

                    <input
                        id="cg-name"
                        type="text"
                        maxlength="50"
                        placeholder="例如：髮飾"
                        required>

                    <div class="cg-actions">

                        <button
                            id="cg-save"
                            type="submit">

                            新增分類

                        </button>

                        <button
                            id="cg-cancel"
                            class="cg-secondary"
                            type="button"
                            hidden>

                            取消編輯

                        </button>

                    </div>

                </form>

                <p id="cg-message" role="status"></p>

            </div>


            <div class="cg-panel">

                <h3>商品分類列表</h3>

                <div class="cg-actions">

                    <button
                        id="cg-refresh"
                        class="cg-secondary"
                        type="button">

                        重新整理

                    </button>

                </div>

                <div class="cg-table-wrap">

                    <table>

                        <thead>

                            <tr>

                                <th>分類編號</th>
                                <th>分類名稱</th>
                                <th>商品數量</th>
                                <th>上架商品</th>
                                <th>操作</th>

                            </tr>

                        </thead>

                        <tbody id="cg-list"></tbody>

                    </table>

                </div>

            </div>

        `;

        bindEvents();

    }


    // 顯示訊息

    function showMessage(message, error = false) {

        $("cg-message").textContent = message;

        $("cg-message").style.color = error

            ? "#c0392b"

            : "#2458a6";

    }


    // 控制操作狀態

    function setBusy(value) {

        busy = value;

        document.querySelectorAll(

            "#page-categories button, " +

            "#page-categories input"

        ).forEach(element => {

            element.disabled = value;

        });

    }


    // 取得分類所屬商品

    function getCategoryProducts(categoryId) {

        return products.filter(

            product =>

                String(product.category_id) ===

                String(categoryId)

        );

    }


    // 讀取資料庫

    async function fetchData() {

        const results = await Promise.all([

            readAllRows(

                "categories",

                "id,name,created_at"

            ),

            readAllRows(

                "products",

                "id,category_id,is_active"

            )

        ]);

        categories = results[0];

        products = results[1];

        categories.sort(

            (a, b) => Number(a.id) - Number(b.id)

        );

        renderCategories();

    }


    // 載入分類

    async function loadCategoriesPage() {

        if (busy) return;

        setBusy(true);

        showMessage("正在載入商品分類...");

        try {

            if (!(await requireAdmin())) {

                throw new Error("管理員驗證失敗");

            }

            await fetchData();

            showMessage("分類載入完成。");

        } catch (error) {

            showMessage(

                "載入失敗：" + error.message,

                true

            );

        } finally {

            setBusy(false);

        }

    }


    // 顯示分類列表及統計

    function renderCategories() {

        const usedCount = categories.filter(

            category =>

                getCategoryProducts(category.id).length > 0

        ).length;

        $("cg-total").textContent = categories.length;

        $("cg-used").textContent = usedCount;

        $("cg-empty").textContent =

            categories.length - usedCount;

        const list = $("cg-list");

        list.replaceChildren();

        if (categories.length === 0) {

            const row = list.insertRow();

            const cell = row.insertCell();

            cell.colSpan = 5;

            cell.textContent = "目前尚未建立商品分類。";

            return;

        }

        categories.forEach(category => {

            const categoryProducts =

                getCategoryProducts(category.id);

            const activeCount = categoryProducts.filter(

                product => product.is_active

            ).length;

            const row = list.insertRow();

            row.insertCell().textContent = category.id;

            row.insertCell().textContent = category.name;

            row.insertCell().textContent =

                categoryProducts.length + " 件";

            row.insertCell().textContent =

                activeCount + " 件";

            const action = row.insertCell();

            const button = document.createElement("button");

            button.type = "button";

            button.textContent = "編輯";

            button.disabled = busy;

            button.addEventListener(

                "click",

                () => openEditor(category)

            );

            action.appendChild(button);

        });

    }


    // 編輯分類

    function openEditor(category) {

        if (busy) return;

        $("cg-id").value = category.id;

        $("cg-name").value = category.name;

        $("cg-editor-title").textContent =

            "編輯商品分類";

        $("cg-save").textContent = "儲存修改";

        $("cg-cancel").hidden = false;

        showMessage("");

        $("cg-name").focus();

        $("cg-form").scrollIntoView({

            behavior: "smooth",

            block: "nearest"

        });

    }


    // 清除編輯狀態

    function resetEditor() {

        $("cg-form").reset();

        $("cg-id").value = "";

        $("cg-editor-title").textContent =

            "新增商品分類";

        $("cg-save").textContent = "新增分類";

        $("cg-cancel").hidden = true;

    }


    // 新增或修改分類

    async function saveCategory(event) {

        event.preventDefault();

        if (busy) return;

        const id = $("cg-id").value;

        const name = $("cg-name").value.trim();

        if (!name) {

            showMessage("請輸入分類名稱。", true);

            return;

        }

        if (name.length > 50) {

            showMessage(

                "分類名稱不得超過 50 個字。",

                true

            );

            return;

        }

        const duplicate = categories.some(

            category =>

                String(category.id) !== id &&

                category.name.trim().toLowerCase() ===

                name.toLowerCase()

        );

        if (duplicate) {

            showMessage("此分類名稱已存在。", true);

            return;

        }

        setBusy(true);

        showMessage("正在儲存分類...");

        try {

            if (!(await requireAdmin())) {

                throw new Error("管理員驗證失敗");

            }

            if (id) {

                const { data, error } = await db

                    .from("categories")

                    .update({ name })

                    .eq("id", id)

                    .select("id")

                    .single();

                if (error) throw error;

                if (!data) {

                    throw new Error("找不到要修改的分類");

                }

            } else {

                const { error } = await db

                    .from("categories")

                    .insert({ name });

                if (error) throw error;

            }

            resetEditor();

            await fetchData();

            showMessage(

                id

                    ? "分類修改成功！"

                    : "分類新增成功！"

            );

        } catch (error) {

            showMessage(

                error.code === "23505"

                    ? "此分類名稱已存在。"

                    : "儲存失敗：" + error.message,

                true

            );

        } finally {

            setBusy(false);

        }

    }


    // 綁定操作事件

    function bindEvents() {

        $("cg-form").addEventListener(

            "submit",

            saveCategory

        );

        $("cg-cancel").addEventListener(

            "click",

            () => {

                resetEditor();

                showMessage("");

            }

        );

        $("cg-refresh").addEventListener(

            "click",

            () => {

                if (busy) return;

                resetEditor();

                loadCategoriesPage();

            }

        );

        const menuButton = document.querySelector(

            '.menu-button[data-page="categories"]'

        );

        if (menuButton) {

            menuButton.addEventListener(

                "click",

                () => {

                    if (busy) return;

                    resetEditor();

                    loadCategoriesPage();

                }

            );

        }

    }


    // 初始化

    document.addEventListener(

        "DOMContentLoaded",

        buildCategoriesPage

    );

})();
