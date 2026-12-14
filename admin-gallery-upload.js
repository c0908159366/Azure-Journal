
/* =========================================
   Azure Journal - 獨立圖片上傳及自動壓縮
   admin-gallery-upload.js
========================================= */

(function () {

    const BUCKET = "product-images";

    const MAX_INPUT = 20 * 1024 * 1024;

    const MAX_OUTPUT = 2 * 1024 * 1024;

    const MAX_EDGE = 1600;

    const TYPES = [
        "image/jpeg",
        "image/png",
        "image/webp"
    ];

    let compressedFile = null;

    let previewURL = null;

    let busy = false;

    const $ = id => document.getElementById(id);


    // 格式化容量

    function formatSize(bytes) {

        if (bytes >= 1000000) {

            return (bytes / 1000000)
                .toFixed(2) + " MB";

        }

        return (bytes / 1000)
            .toFixed(2) + " KB";

    }


    // 顯示操作訊息

    function message(text, error = false) {

        $("gu-message").textContent = text;

        $("gu-message").style.color =
            error ? "#c0392b" : "#2458a6";

    }


    // 建立上傳介面

    function buildUploader() {

        const page = $("page-images");

        if (!page || $("gu-panel")) return;

        const panel = document.createElement("div");

        panel.id = "gu-panel";

        panel.className = "ig-panel";

        panel.innerHTML = `

            <h3>上傳新圖片</h3>

            <p style="color:#64748b;font-size:14px;">
                選擇圖片後，系統會自動壓縮。
            </p>

            <div style="
                border:2px dashed #b8d1e5;
                border-radius:10px;
                padding:24px;
                margin:16px 0;
                background:#f5faff;
            ">

                <input
                    type="file"
                    id="gu-file"
                    accept="image/jpeg,image/png,image/webp"
                    style="max-width:100%;"
                >

                <p style="font-size:13px;color:#64748b;">
                    JPG、PNG、WebP｜
                    原始圖片最大 20 MB
                </p>

            </div>

            <div id="gu-preview-area" hidden>

                <img
                    id="gu-preview"
                    alt="壓縮後圖片預覽"
                    style="
                        width:100%;
                        max-width:350px;
                        max-height:300px;
                        object-fit:contain;
                        border-radius:8px;
                        background:#edf5fc;
                    "
                >

                <p id="gu-info"
                    style="line-height:1.8;">
                </p>

            </div>

            <div style="
                display:flex;
                flex-wrap:wrap;
                gap:10px;
                margin-top:16px;
            ">

                <button id="gu-upload" disabled>
                    上傳圖片
                </button>

                <button id="gu-clear"
                    class="ig-secondary">
                    清除選擇
                </button>

            </div>

            <p id="gu-message" role="status"></p>

        `;

        page.prepend(panel);

        $("gu-file").addEventListener(
            "change", handleFile
        );

        $("gu-upload").addEventListener(
            "click", uploadImage
        );

        $("gu-clear").addEventListener(
            "click", clearSelection
        );

    }


    // 讀取圖片

    function loadImage(file) {

        return new Promise((resolve, reject) => {

            const url = URL.createObjectURL(file);

            const image = new Image();

            image.onload = () => {

                URL.revokeObjectURL(url);

                resolve(image);

            };

            image.onerror = () => {

                URL.revokeObjectURL(url);

                reject(
                    new Error("無法讀取此圖片。")
                );

            };

            image.src = url;

        });

    }


    // Canvas 轉換圖片

    function canvasToBlob(canvas, type, quality) {

        return new Promise((resolve, reject) => {

            canvas.toBlob(blob => {

                if (!blob) {

                    reject(
                        new Error("圖片轉換失敗。")
                    );

                    return;

                }

                resolve(blob);

            }, type, quality);

        });

    }


    // 自動壓縮

    async function compressImage(file) {

        if (!TYPES.includes(file.type)) {

            throw new Error(
                "只支援 JPG、PNG 及 WebP。"
            );

        }

        if (file.size === 0) {

            throw new Error("圖片檔案是空的。");

        }

        if (file.size > MAX_INPUT) {

            throw new Error(
                "原始圖片不能超過 20 MB。"
            );

        }

        const image = await loadImage(file);

        const originalWidth = image.naturalWidth;

        const originalHeight = image.naturalHeight;

        if (!originalWidth || !originalHeight) {

            throw new Error("圖片尺寸不正確。");

        }

        // 避免處理解析度過大的圖片

        if (originalWidth * originalHeight > 50000000) {

            throw new Error(
                "圖片解析度過大，請先縮小圖片。"
            );

        }

        const ratio = Math.min(
            1,
            MAX_EDGE / Math.max(
                originalWidth,
                originalHeight
            )
        );

        let width = Math.max(
            1,
            Math.round(originalWidth * ratio)
        );

        let height = Math.max(
            1,
            Math.round(originalHeight * ratio)
        );

        // 已符合限制的小圖片不強制轉檔

        if (
            file.size <= 500 * 1024
            && ratio === 1
        ) {

            return {
                blob: file,
                width: width,
                height: height
            };

        }

        const canvas =
            document.createElement("canvas");

        const context =
            canvas.getContext("2d");

        if (!context) {

            throw new Error(
                "瀏覽器不支援圖片壓縮。"
            );

        }

        try {

            for (let attempt = 0; attempt < 10; attempt++) {

                canvas.width = width;

                canvas.height = height;

                context.imageSmoothingEnabled = true;

                context.imageSmoothingQuality = "high";

                context.drawImage(
                    image,
                    0,
                    0,
                    width,
                    height
                );

                for (const quality of [
                    0.85,
                    0.75,
                    0.65,
                    0.55
                ]) {

                    let blob = await canvasToBlob(
                        canvas,
                        "image/webp",
                        quality
                    );

                    // Safari 若不支援 WebP 編碼，
                    // 保留 PNG 透明背景，
                    // JPEG 則使用 JPEG 編碼。

                    if (blob.type !== "image/webp") {

                        const fallbackType =
                            file.type === "image/jpeg"
                                ? "image/jpeg"
                                : "image/png";

                        blob = await canvasToBlob(
                            canvas,
                            fallbackType,
                            quality
                        );

                    }

                    if (
                        blob.size > 0
                        && blob.size <= MAX_OUTPUT
                        && TYPES.includes(blob.type)
                    ) {

                        // 若原圖更小且尺寸符合限制，
                        // 直接保留原始檔案。

                        if (
                            ratio === 1
                            && file.size <= blob.size
                            && file.size <= MAX_OUTPUT
                        ) {

                            return {
                                blob: file,
                                width: originalWidth,
                                height: originalHeight
                            };

                        }

                        return {
                            blob: blob,
                            width: width,
                            height: height
                        };

                    }

                }

                // 容量仍太大就繼續縮小尺寸

                width = Math.max(
                    1,
                    Math.round(width * 0.8)
                );

                height = Math.max(
                    1,
                    Math.round(height * 0.8)
                );

            }

            throw new Error(
                "無法將圖片壓縮至 2 MB 以下。"
            );

        } finally {

            canvas.width = 0;

            canvas.height = 0;

        }

    }


    // 釋放圖片預覽

    function releasePreview() {

        if (previewURL) {

            URL.revokeObjectURL(previewURL);

            previewURL = null;

        }

        $("gu-preview").removeAttribute("src");

        $("gu-preview-area").hidden = true;

    }


    // 清除選擇

    function clearSelection() {

        if (busy) return;

        compressedFile = null;

        releasePreview();

        $("gu-file").value = "";

        $("gu-info").textContent = "";

        $("gu-upload").disabled = true;

        message("");

    }


    // 控制操作狀態

    function setBusy(value) {

        busy = value;

        $("gu-file").disabled = value;

        $("gu-clear").disabled = value;

        $("gu-upload").disabled =
            value || !compressedFile;

    }


    // 選擇圖片後自動壓縮

    async function handleFile() {

        if (busy) return;

        const file = $("gu-file").files[0];

        compressedFile = null;

        releasePreview();

        $("gu-upload").disabled = true;

        if (!file) return;

        setBusy(true);

        message("正在處理圖片...");

        try {

            const result =
                await compressImage(file);

            compressedFile = result.blob;

            previewURL =
                URL.createObjectURL(compressedFile);

            $("gu-preview").src = previewURL;

            $("gu-preview-area").hidden = false;

            const saved = Math.max(
                0,
                100 * (
                    1 - compressedFile.size / file.size
                )
            );

            $("gu-info").textContent =

                "原始容量：" + formatSize(file.size)

                + " ｜ 處理後容量："

                + formatSize(compressedFile.size)

                + " ｜ 節省："

                + saved.toFixed(1) + "%"

                + " ｜ 尺寸："

                + result.width + " × " + result.height

                + " px ｜ 格式："

                + compressedFile.type;

            message(
                "圖片處理完成，可以上傳。"
            );

        } catch (error) {

            compressedFile = null;

            message(error.message, true);

        } finally {

            setBusy(false);

        }

    }


    // 上傳至 Supabase Storage

    async function uploadImage() {

        if (busy || !compressedFile) return;

        const file = compressedFile;

        if (
            !TYPES.includes(file.type)
            || file.size > MAX_OUTPUT
        ) {

            message("圖片格式或容量不符合限制。", true);

            return;

        }

        setBusy(true);

        message("正在上傳圖片...");

        let success = false;

        try {

            if (!(await requireAdmin())) {

                throw new Error("管理員驗證失敗。");

            }

            const extensions = {

                "image/jpeg": "jpg",

                "image/png": "png",

                "image/webp": "webp"

            };

            const path =

                "products/"

                + crypto.randomUUID()

                + "."

                + extensions[file.type];

            const { error } = await db.storage

                .from(BUCKET)

                .upload(path, file, {

                    contentType: file.type,

                    cacheControl: "3600",

                    upsert: false

                });

            if (error) throw error;

            success = true;

        } catch (error) {

            message(error.message, true);

        } finally {

            setBusy(false);

        }

        if (success) {

            clearSelection();

            message("圖片上傳成功！");

            $("ig-refresh")?.click();

        }

    }


    document.addEventListener(
        "DOMContentLoaded",
        buildUploader
    );

})();
