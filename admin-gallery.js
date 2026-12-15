
/* =========================================
   Azure Journal - 圖片管理中心
   admin-gallery.js
========================================= */

(function () {

    const BUCKET = "product-images";

    let images = [];
    let busy = false;

    const $ = id => document.getElementById(id);

    // 格式化圖片容量

    function formatSize(bytes) {

        bytes = Number(bytes) || 0;

        if (bytes >= 1000000) {
            return (bytes / 1000000).toFixed(2) + " MB";
        }

        return (bytes / 1000).toFixed(2) + " KB";

    }

    // 建立圖片管理介面

    function buildGallery() {

        const page = $("page-images");

        if (!page) return;

        page.innerHTML = `

        <style>

            #page-images .ig-panel {
                background: white;
                border: 1px solid #dce7ef;
                border-radius: 12px;
                padding: 24px;
                margin-bottom: 20px;
            }

            #page-images .ig-stats {
                display: grid;
                grid-template-columns:
                    repeat(auto-fit, minmax(150px, 1fr));
                gap: 16px;
            }

            #page-images .ig-stat {
                background: #edf5fc;
                padding: 20px;
                border-radius: 8px;
                color: #64748b;
            }

            #page-images .ig-stat strong {
                display: block;
                color: #2458a6;
                font-size: 26px;
                margin-top: 10px;
            }

            #page-images .ig-toolbar {
                display: flex;
                flex-wrap: wrap;
                gap: 12px;
                margin: 16px 0;
            }

            #page-images input,
            #page-images select {
                padding: 12px;
                border: 1px solid #cbd5e1;
                border-radius: 6px;
                background: white;
                min-width: 0;
            }

            #page-images input {
                flex: 1;
            }

            #page-images button {
                border: none;
                border-radius: 6px;
                padding: 10px 16px;
                background: #2458a6;
                color: white;
                cursor: pointer;
            }

            #page-images button:disabled {
                opacity: .45;
                cursor: not-allowed;
            }

            #page-images .ig-grid {
                display: grid;
                grid-template-columns:
                    repeat(auto-fill, minmax(220px, 1fr));
                gap: 20px;
            }

            #page-images .ig-card {
                border: 1px solid #dce7ef;
                border-radius: 10px;
                overflow: hidden;
                background: white;
                min-width: 0;
            }

            #page-images .ig-card img {
                width: 100%;
                height: 210px;
                object-fit: contain;
                background: #f1f6fa;
                display: block;
            }

            #page-images .ig-content {
                padding: 16px;
                overflow-wrap: anywhere;
            }

            #page-images .ig-name {
                font-size: 13px;
                font-weight: bold;
            }

            #page-images .ig-meta {
                color: #64748b;
                font-size: 13px;
                line-height: 1.7;
            }

            #page-images .ig-used {
                color: #267448;
                font-weight: bold;
            }

            #page-images .ig-unused {
                color: #b7791f;
                font-weight: bold;
            }

            #page-images .ig-actions {
                display: grid;
                gap: 8px;
                margin-top: 14px;
            }

            #page-images .ig-secondary {
                background: #eaf5fc;
                color: #2458a6;
            }

        </style>

        <div class="ig-panel">

            <div class="ig-stats">

                <div class="ig-stat">
                    全部圖片
                    <strong id="ig-total">0</strong>
                </div>

                <div class="ig-stat">
                    使用中圖片
                    <strong id="ig-used">0</strong>
                </div>

                <div class="ig-stat">
                    未被商品引用
                    <strong id="ig-unused">0</strong>
                </div>

                <div class="ig-stat">
                    圖片總容量
                    <strong id="ig-size">0 KB</strong>
                </div>

            </div>

        </div>

        <div class="ig-panel">

            <h3>圖片搜尋及篩選</h3>

            <div class="ig-toolbar">

                <input id="ig-search"
                    placeholder="搜尋檔名或商品名稱">

                <select id="ig-filter">

                    <option value="all">全部圖片</option>
                    <option value="used">使用中</option>
                    <option value="unused">未被引用</option>

                </select>

                <select id="ig-sort">

                    <option value="new">最新上傳</option>
                    <option value="old">最早上傳</option>
                    <option value="large">容量由大到小</option>
                    <option value="small">容量由小到大</option>

                </select>

                <button id="ig-refresh">
                    重新整理
                </button>

            </div>

            <p id="ig-message" role="status"></p>

        </div>

        <div class="ig-panel">

            <h3>圖片列表</h3>

            <p id="ig-count"></p>

            <div id="ig-list" class="ig-grid"></div>

        </div>

        `;

        bindEvents();

    }

    // 顯示訊息

    function showMessage(message, error = false) {

        $("ig-message").textContent = message;

        $("ig-message").style.color =
            error ? "#c0392b" : "#2458a6";

    }

    function setBusy(value) {
        busy = value;
        document.querySelectorAll(
            "#ig-list button, #ig-search, #ig-filter, #ig-sort, #ig-refresh"
        ).forEach(element => {
            element.disabled = value || element.dataset.igUsed === "true";
        });
    }

    // 遞迴讀取 Storage 資料夾

    async function listFiles(folder = "") {

        let result = [];
        let offset = 0;

        while (true) {

            const { data, error } = await db.storage

                .from(BUCKET)

                .list(folder, {
                    limit: 100,
                    offset: offset,
                    sortBy: {
                        column: "name",
                        order: "asc"
                    }
                });

            if (error) throw error;

            for (const file of data || []) {

                const path = folder
                    ? folder + "/" + file.name
                    : file.name;

                if (!file.id) {

                    const children = await listFiles(path);

                    result.push(...children);

                } else {

                    result.push({
                        ...file,
                        path: path
                    });

                }

            }

            if (!data || data.length < 100) break;

            offset += 100;

        }

        return result;

    }

    // 比對圖片網址

    function normalizeURL(value) {

        try {

            const url = new URL(value);

            return url.origin +
                decodeURIComponent(url.pathname);

        } catch {

            return "";

        }

    }

    // 載入圖片及關聯商品

    async function loadGallery() {

        if (busy) return;

        setBusy(true);

        showMessage("正在載入圖片...");

        try {

            if (!(await requireAdmin())) {

                throw new Error("管理員驗證失敗");

            }

            const [files, products] = await Promise.all([

                listFiles(),

                readAllRows(
                    "products",
                    "id,name,image_url,is_active"
                )

            ]);

            images = files

                .filter(file =>
                    /^image\//.test(
                        file.metadata?.mimetype || ""
                    )
                    || /\.(jpg|jpeg|png|webp|gif|avif)$/i
                        .test(file.name)
                )

                .map(file => {

                    const { data } = db.storage

                        .from(BUCKET)

                        .getPublicUrl(file.path);

                    const url = data.publicUrl;

                    const related = products.filter(p =>

                        normalizeURL(p.image_url) ===
                        normalizeURL(url)

                    );

                    return {

                        path: file.path,

                        name: file.name,

                        url: url,

                        size: Number(
                            file.metadata?.size || 0
                        ),

                        type:
                            file.metadata?.mimetype || "",

                        created_at: file.created_at,

                        related: related,

                        used: related.length > 0

                    };

                });

            renderStats();

            renderGallery();

            showMessage("圖片載入完成。");

        } catch (error) {

            images = [];

            renderStats();

            renderGallery();

            showMessage(error.message, true);

        } finally {

            setBusy(false);

        }

    }

    // 圖片統計

    function renderStats() {

        $("ig-total").textContent = images.length;

        $("ig-used").textContent =
            images.filter(i => i.used).length;

        $("ig-unused").textContent =
            images.filter(i => !i.used).length;

        $("ig-size").textContent = formatSize(

            images.reduce((sum, i) => sum + i.size, 0)

        );

    }

    // 搜尋及排序

    function getFilteredImages() {

        const keyword = $("ig-search")
            .value.trim().toLowerCase();

        const filter = $("ig-filter").value;

        const sort = $("ig-sort").value;

        const result = images.filter(image => {

            const searchable = [

                image.path,

                ...image.related.map(p => p.name)

            ].join(" ").toLowerCase();

            return (

                (!keyword || searchable.includes(keyword))

                && (

                    filter === "all"

                    || (filter === "used" && image.used)

                    || (filter === "unused" && !image.used)

                )

            );

        });

        result.sort((a, b) => {

            if (sort === "large") {
                return b.size - a.size;
            }

            if (sort === "small") {
                return a.size - b.size;
            }

            if (sort === "old") {
                return new Date(a.created_at)
                    - new Date(b.created_at);
            }

            return new Date(b.created_at)
                - new Date(a.created_at);

        });

        return result;

    }

    // 建立圖片卡片

    // 安全刪除圖片
    async function deleteImage(image) {
        if (busy || image.used) return;
        if (!window.confirm("確定永久刪除圖片？\n\n檔案名稱：" + image.name
            + "\n圖片容量：" + formatSize(image.size) + "\n\n刪除後無法復原。")) return;
        setBusy(true);
        showMessage("正在檢查圖片刪除權限...");
        let deleted = false;
        try {
            if (!(await requireAdmin())) throw new Error("管理員驗證失敗。");
            const products = await readAllRows("products", "id,name,image_url,is_active");
            if (products.some(p => normalizeURL(p.image_url) === normalizeURL(image.url))) {
                throw new Error("圖片正在被商品使用，禁止刪除。");
            }
            const {data: isUsed, error: checkError} = await db.rpc(
                "is_product_image_used", {p_file_path: image.path});
            if (checkError) throw checkError;
            if (isUsed !== false) throw new Error("圖片仍被引用或無法確認使用狀態。");
            if (!(await listFiles()).some(f => f.path === image.path)) {
                throw new Error("圖片已不存在，請重新整理。");
            }
            const {error} = await db.storage.from(BUCKET).remove([image.path]);
            if (error) throw error;
            if ((await listFiles()).some(f => f.path === image.path)) {
                throw new Error("圖片仍存在，可能受到安全政策保護。");
            }
            deleted = true;
        } catch (error) {
            showMessage(error.message || "無法確認刪除結果，請重新整理。", true);
        } finally {
            setBusy(false);
        }
        if (deleted) {
            await loadGallery();
            if ($("ig-message").textContent === "圖片載入完成。") {
                showMessage("圖片已成功刪除！");
            }
        }
    }

    function renderGallery() {

        const list = $("ig-list");

        const result = getFilteredImages();

        list.replaceChildren();

        $("ig-count").textContent =
            "共 " + result.length + " 張圖片";

        if (!result.length) {

            list.textContent = "沒有符合條件的圖片。";

            return;

        }

        result.forEach(image => {

            const card = document.createElement("div");

            card.className = "ig-card";

            const preview = document.createElement("img");

            preview.src = image.url;

            preview.alt = image.name;

            preview.loading = "lazy";

            card.appendChild(preview);

            const content = document.createElement("div");

            content.className = "ig-content";

            const name = document.createElement("p");

            name.className = "ig-name";

            name.textContent = image.name;

            content.appendChild(name);

            const meta = document.createElement("p");

            meta.className = "ig-meta";

            meta.textContent = [

                formatSize(image.size),

                image.type,

                image.created_at
                    ? new Date(image.created_at)
                        .toLocaleDateString("zh-TW")
                    : ""

            ].filter(Boolean).join(" ｜ ");

            content.appendChild(meta);

            const status = document.createElement("p");

            status.className = image.used
                ? "ig-used"
                : "ig-unused";

            status.textContent = image.used
                ? "使用中"
                : "未被商品引用";

            content.appendChild(status);

            const related = document.createElement("p");

            related.className = "ig-meta";

            related.textContent = image.used

                ? "關聯商品：" +
                    image.related.map(p => p.name).join("、")

                : "目前沒有關聯商品";

            content.appendChild(related);

            const actions = document.createElement("div");

            actions.className = "ig-actions";

            const open = document.createElement("button");

            open.textContent = "查看原始圖片";

            open.className = "ig-secondary";

            open.addEventListener("click", () => {

                window.open(
                    image.url,
                    "_blank",
                    "noopener,noreferrer"
                );

            });

            const copy = document.createElement("button");

            copy.textContent = "複製圖片網址";

            copy.addEventListener("click", async () => {

                try {

                    await navigator.clipboard.writeText(
                        image.url
                    );

                    showMessage("圖片網址已複製。");

                } catch {

                    window.prompt(
                        "請手動複製圖片網址",
                        image.url
                    );

                }

            });

            const remove = document.createElement("button");
            remove.dataset.igUsed = String(image.used);
            remove.textContent = image.used ? "使用中，禁止刪除" : "刪除圖片";
            remove.disabled = image.used || busy;
            remove.style.background = image.used ? "#94a3b8" : "#b93838";
            remove.addEventListener("click", () => deleteImage(image));
            actions.append(open, copy, remove);

            content.appendChild(actions);

            card.appendChild(content);

            list.appendChild(card);

        });

    }

    // 綁定操作事件

    function bindEvents() {

        $("ig-search").addEventListener(
            "input", renderGallery
        );

        $("ig-filter").addEventListener(
            "change", renderGallery
        );

        $("ig-sort").addEventListener(
            "change", renderGallery
        );

        $("ig-refresh").addEventListener(
            "click", loadGallery
        );

        const menu = document.querySelector(
            '.menu-button[data-page="images"]'
        );

        if (menu) {

            menu.addEventListener(
                "click", loadGallery
            );

        }

    }

    document.addEventListener(
        "DOMContentLoaded",
        buildGallery
    );

})();
