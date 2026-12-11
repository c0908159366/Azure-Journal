
/* =========================================
   Azure Journal - 商品圖片自動壓縮與上傳
   admin-images.js
========================================= */

(function () { 

    const BUCKET = "product-images";

    // 原始圖片最大 30 MB
    const MAX_ORIGINAL_SIZE = 30 * 1024 * 1024;

    // 上傳圖片最大 2 MB
    const MAX_SIZE = 2 * 1024 * 1024;

    // 目標容量 500 KB
    const TARGET_SIZE = 500 * 1024;

    // 圖片最長邊
    const MAX_DIMENSION = 1600;

    const ALLOWED_TYPES = {
        "image/jpeg": "jpg",
        "image/png": "png",
        "image/webp": "webp"
    };

    let selectedFile = null;
    let previewURL = null;
    let uploading = false;
    let compressing = false;
    let selectionVersion = 0;

    const $ = id => document.getElementById(id);


    // 格式化檔案大小

    function formatSize(bytes) {

        if (bytes >= 1024 * 1024) {

            return (
                bytes / (1024 * 1024)
            ).toFixed(2) + " MB";

        }

        return (
            bytes / 1024
        ).toFixed(1) + " KB";

    }


    // 建立圖片上傳介面

    function buildImageUploader() {

        const imageInput = $("pm-image-url");

        if (!imageInput) return;

        if ($("image-upload-area")) return;

        const area = document.createElement("div");

        area.id = "image-upload-area";

        area.innerHTML = `

            <style>

                .iu-area {
                    border: 2px dashed #a9cce5;
                    border-radius: 10px;
                    background: #f4f9fd;
                    padding: 24px;
                    margin: 15px 0;
                    text-align: center;
                }

                .iu-area h4 {
                    color: #2458a6;
                    margin-bottom: 10px;
                }

                .iu-area p {
                    color: #718096;
                    font-size: 13px;
                    line-height: 1.8;
                }

                .iu-area input[type="file"] {
                    display: block;
                    width: 100%;
                    margin: 15px auto;
                    background: white;
                    box-sizing: border-box;
                }

                .iu-preview {
                    width: 200px;
                    height: 200px;
                    object-fit: contain;
                    background: white;
                    border: 1px solid #dce7ef;
                    border-radius: 8px;
                    margin: 15px auto;
                }

                .iu-preview[hidden],
                .iu-stats[hidden] {
                    display: none;
                }

                .iu-stats {
                    display: grid;
                    grid-template-columns: 1fr 1fr;
                    gap: 12px;
                    margin: 15px 0;
                }

                .iu-stat {
                    background: white;
                    border: 1px solid #dce7ef;
                    padding: 15px;
                    border-radius: 8px;
                }

                .iu-stat span {
                    display: block;
                    font-size: 12px;
                    color: #718096;
                }

                .iu-stat strong {
                    display: block;
                    margin-top: 5px;
                    font-size: 20px;
                    color: #2458a6;
                }

                .iu-buttons {
                    display: flex;
                    justify-content: center;
                    flex-wrap: wrap;
                    gap: 10px;
                    margin-top: 15px;
                }

                .iu-button {
                    padding: 12px 20px;
                    border: none;
                    border-radius: 5px;
                    background: #2458a6;
                    color: white;
                    cursor: pointer;
                }

                .iu-secondary {
                    background: #eaf5fc;
                    color: #2458a6;
                }

                .iu-button:disabled {
                    opacity: .5;
                    cursor: not-allowed;
                }

                #iu-message {
                    margin-top: 12px;
                    overflow-wrap: anywhere;
                }

                #iu-saving {
                    color: #267448;
                    font-weight: bold;
                }

            </style>

            <div class="iu-area">

                <h4>商品圖片自動壓縮</h4>

                <p>
                    支援 JPG、PNG、WEBP<br>
                    原始圖片最大 30 MB<br>
                    系統將自動縮小圖片容量
                </p>

                <input
                    id="iu-file"
                    type="file"
                    accept="image/jpeg,image/png,image/webp">

                <img
                    id="iu-preview"
                    class="iu-preview"
                    alt="壓縮後圖片預覽"
                    hidden>

                <p id="iu-file-info"></p>

                <div
                    id="iu-stats"
                    class="iu-stats"
                    hidden>

                    <div class="iu-stat">

                        <span>原始圖片</span>

                        <strong id="iu-original-size">
                            —
                        </strong>

                    </div>

                    <div class="iu-stat">

                        <span>壓縮後圖片</span>

                        <strong id="iu-compressed-size">
                            —
                        </strong>

                    </div>

                </div>

                <p id="iu-saving"></p>

                <div class="iu-buttons">

                    <button
                        id="iu-upload"
                        type="button"
                        class="iu-button"
                        disabled>

                        上傳圖片

                    </button>

                    <button
                        id="iu-clear"
                        type="button"
                        class="iu-button iu-secondary">

                        清除選擇

                    </button>

                </div>

                <p id="iu-message" role="status"></p>

            </div>

        `;

        imageInput.insertAdjacentElement(
            "beforebegin",
            area
        );

        const oldHint = imageInput.parentElement
            .querySelector(".pm-hint");

        if (oldHint) {

            oldHint.textContent =
                "圖片會自動壓縮，上傳後自動填入網址，"
                + "最後請按儲存商品。";

        }

        bindEvents();

    }


    // 顯示操作訊息

    function showMessage(text, error = false) {

        const element = $("iu-message");

        element.textContent = text;

        element.style.color = error
            ? "#c0392b"
            : "#2458a6";

    }


    // 更新上傳按鈕

    function updateControls() {

        $("iu-upload").disabled =
            uploading ||
            compressing ||
            !selectedFile;

        $("iu-file").disabled = uploading;

        $("iu-clear").disabled = uploading;

        $("iu-upload").textContent = uploading

            ? "圖片上傳中..."

            : compressing

                ? "圖片壓縮中..."

                : "上傳圖片";

    }


    // 釋放圖片預覽

    function releasePreview() {

        if (previewURL) {

            URL.revokeObjectURL(previewURL);

            previewURL = null;

        }

        $("iu-preview").removeAttribute("src");

        $("iu-preview").hidden = true;

    }


    // 清除圖片選擇

    function clearSelection() {

        if (uploading) return;

        selectionVersion++;

        selectedFile = null;

        compressing = false;

        $("iu-file").value = "";

        $("iu-file-info").textContent = "";

        $("iu-saving").textContent = "";

        $("iu-stats").hidden = true;

        releasePreview();

        updateControls();

        showMessage("");

    }


    // 檢查原始圖片

    function validateOriginalFile(file) {

        if (!file) {

            return "請先選擇圖片。";

        }

        if (!ALLOWED_TYPES[file.type]) {

            return "僅支援 JPG、PNG、WEBP 格式。";

        }

        if (file.size === 0) {

            return "圖片檔案沒有內容。";

        }

        if (file.size > MAX_ORIGINAL_SIZE) {

            return "原始圖片超過 30 MB。";

        }

        return null;

    }


    // 將圖片載入瀏覽器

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
                    new Error("無法讀取圖片")
                );

            };

            image.src = url;

        });

    }


    // Canvas 轉換為圖片檔案

    function canvasToBlob(canvas, type, quality) {

        return new Promise((resolve, reject) => {

            canvas.toBlob(

                blob => {

                    if (blob) {

                        resolve(blob);

                    } else {

                        reject(
                            new Error("圖片轉換失敗")
                        );

                    }

                },

                type,

                quality

            );

        });

    }


    // 自動壓縮圖片

    async function compressImage(file) {

        const image = await loadImage(file);

        const originalWidth = image.naturalWidth;

        const originalHeight = image.naturalHeight;

        if (!originalWidth || !originalHeight) {

            throw new Error("圖片尺寸無效");

        }

        let scale = Math.min(

            1,

            MAX_DIMENSION /

            Math.max(originalWidth, originalHeight)

        );

        const canvas = document.createElement("canvas");

        const context = canvas.getContext("2d");

        if (!context) {

            throw new Error("瀏覽器不支援圖片壓縮");

        }

        let bestBlob = null;

        let bestWidth = 0;

        let bestHeight = 0;

        let outputType = "image/webp";

        try {

            // 逐步調整圖片尺寸及品質

            for (let round = 0; round < 8; round++) {

                canvas.width = Math.max(

                    1,

                    Math.round(originalWidth * scale)

                );

                canvas.height = Math.max(

                    1,

                    Math.round(originalHeight * scale)

                );

                context.imageSmoothingEnabled = true;

                context.imageSmoothingQuality = "high";

                context.clearRect(

                    0, 0,

                    canvas.width,

                    canvas.height

                );

                context.drawImage(

                    image,

                    0,

                    0,

                    canvas.width,

                    canvas.height

                );

                const qualities = [

                    0.88,

                    0.80,

                    0.72,

                    0.64,

                    0.55

                ];

                for (const quality of qualities) {

                    let blob = await canvasToBlob(

                        canvas,

                        outputType,

                        quality

                    );


                    // 舊版瀏覽器不支援 WebP 時，
                    // PNG 保留透明背景，
                    // 其他格式改用 JPEG。

                    if (

                        outputType === "image/webp" &&

                        blob.type !== "image/webp"

                    ) {

                        outputType =

                            file.type === "image/jpeg"

                                ? "image/jpeg"

                                : "image/png";

                        blob = await canvasToBlob(

                            canvas,

                            outputType,

                            quality

                        );

                    }

                    if (

                        !bestBlob ||

                        blob.size < bestBlob.size

                    ) {

                        bestBlob = blob;

                        bestWidth = canvas.width;

                        bestHeight = canvas.height;

                    }

                    if (blob.size <= TARGET_SIZE) {

                        return {

                            blob,

                            width: canvas.width,

                            height: canvas.height

                        };

                    }

                    // PNG 不使用有損品質參數

                    if (outputType === "image/png") {

                        break;

                    }

                }

                // 未達目標容量，再縮小尺寸

                scale *= 0.8;

            }

            if (

                !bestBlob ||

                bestBlob.size > MAX_SIZE

            ) {

                throw new Error(

                    "圖片無法壓縮至 2 MB 以下，"

                    + "請更換圖片。"

                );

            }

            return {

                blob: bestBlob,

                width: bestWidth,

                height: bestHeight

            };

        } finally {

            canvas.width = 1;

            canvas.height = 1;

        }

    }


    // 選擇圖片後自動壓縮

    async function handleFileChange() {

        if (uploading) return;

        const version = ++selectionVersion;

        const originalFile = $("iu-file").files[0];

        selectedFile = null;

        compressing = false;

        releasePreview();

        $("iu-stats").hidden = true;

        $("iu-saving").textContent = "";

        $("iu-file-info").textContent = "";

        updateControls();

        if (!originalFile) {

            showMessage("");

            return;

        }

        const validationError =

            validateOriginalFile(originalFile);

        if (validationError) {

            showMessage(validationError, true);

            $("iu-file").value = "";

            return;

        }

        compressing = true;

        updateControls();

        showMessage("正在自動壓縮圖片，請稍候...");

        try {

            const result = await compressImage(

                originalFile

            );

            // 避免切換商品後使用舊的壓縮結果

            if (version !== selectionVersion) return;

            const extension =

                ALLOWED_TYPES[result.blob.type];

            if (!extension) {

                throw new Error("不支援的輸出格式");

            }

            selectedFile = new File(

                [result.blob],

                "compressed." + extension,

                {

                    type: result.blob.type

                }

            );

            // 若原圖已經很小，而且尺寸符合，
            // 避免壓縮後反而增加容量。

            if (

                originalFile.size <= TARGET_SIZE &&

                originalFile.size < selectedFile.size

            ) {

                const originalImage =

                    await loadImage(originalFile);

                if (version !== selectionVersion) return;

                if (

                    Math.max(

                        originalImage.naturalWidth,

                        originalImage.naturalHeight

                    ) <= MAX_DIMENSION

                ) {

                    selectedFile = originalFile;

                    result.width =

                        originalImage.naturalWidth;

                    result.height =

                        originalImage.naturalHeight;

                }

            }

            if (selectedFile.size > MAX_SIZE) {

                throw new Error("壓縮後圖片超過 2 MB");

            }

            previewURL = URL.createObjectURL(

                selectedFile

            );

            $("iu-preview").src = previewURL;

            $("iu-preview").hidden = false;

            $("iu-original-size").textContent =

                formatSize(originalFile.size);

            $("iu-compressed-size").textContent =

                formatSize(selectedFile.size);

            $("iu-stats").hidden = false;

            const saving =

                (1 - selectedFile.size /

                    originalFile.size) * 100;

            $("iu-saving").textContent =

                saving >= 0

                    ? "節省 " + saving.toFixed(1)

                        + "% 儲存空間"

                    : "為保留畫質，容量略有增加";

            $("iu-file-info").textContent =

                result.width + " × " +

                result.height + " px ｜ " +

                selectedFile.type.replace(

                    "image/", ""

                ).toUpperCase();

            showMessage(

                selectedFile.size <= TARGET_SIZE

                    ? "圖片處理完成，可以開始上傳。"

                    : "圖片已壓縮至 2 MB 以下，可以上傳。"

            );

        } catch (error) {

            if (version !== selectionVersion) return;

            selectedFile = null;

            releasePreview();

            $("iu-file").value = "";

            showMessage(

                "圖片壓縮失敗：" + error.message,

                true

            );

        } finally {

            if (version === selectionVersion) {

                compressing = false;

                updateControls();

            }

        }

    }


    // 鎖定商品操作

    const lockedControls = new Map();

    function setUploading(value) {

        uploading = value;

        if (value) {

            const controls = document.querySelectorAll(

                "#page-products button, " +

                "#page-products input, " +

                "#page-products select, " +

                "#page-products textarea"

            );

            controls.forEach(element => {

                lockedControls.set(

                    element,

                    element.disabled

                );

                element.disabled = true;

            });

            $("iu-upload").textContent =

                "圖片上傳中...";

        } else {

            lockedControls.forEach(

                (wasDisabled, element) => {

                    element.disabled = wasDisabled;

                }

            );

            lockedControls.clear();

            updateControls();

        }

    }


    // 上傳壓縮後圖片

    async function uploadImage() {

        if (uploading || compressing) return;

        if (!selectedFile) {

            showMessage("請先選擇圖片。", true);

            return;

        }

        if (selectedFile.size > MAX_SIZE) {

            showMessage(

                "圖片超過 2 MB，無法上傳。",

                true

            );

            return;

        }

        const file = selectedFile;

        setUploading(true);

        showMessage("正在確認管理員權限...");

        try {

            if (!(await requireAdmin())) {

                throw new Error(

                    "管理員驗證失敗，請重新登入。"

                );

            }

            const extension =

                ALLOWED_TYPES[file.type];

            const filePath =

                "products/" +

                crypto.randomUUID() +

                "." + extension;

            showMessage("正在上傳壓縮後的圖片...");

            const { data, error } = await db

                .storage

                .from(BUCKET)

                .upload(filePath, file, {

                    contentType: file.type,

                    cacheControl: "3600",

                    upsert: false

                });

            if (error) throw error;

            const { data: urlData } = db

                .storage

                .from(BUCKET)

                .getPublicUrl(data.path);

            if (!urlData.publicUrl) {

                throw new Error("無法取得圖片網址");

            }

            const imageInput = $("pm-image-url");

            imageInput.value = urlData.publicUrl;

            imageInput.dispatchEvent(

                new Event("input", {

                    bubbles: true

                })

            );

            selectedFile = null;

            $("iu-file").value = "";

            releasePreview();

            showMessage(

                "圖片上傳成功！請按儲存商品完成更新。"

            );

        } catch (error) {

            console.error("圖片上傳失敗：", error);

            showMessage(

                "圖片上傳失敗：" + error.message,

                true

            );

        } finally {

            setUploading(false);

        }

    }


    // 綁定操作事件

    function bindEvents() {

        $("iu-file").addEventListener(

            "change",

            handleFileChange

        );

        $("iu-upload").addEventListener(

            "click",

            uploadImage

        );

        $("iu-clear").addEventListener(

            "click",

            clearSelection

        );

        $("pm-form").addEventListener(

            "submit",

            event => {

                if (

                    uploading ||

                    compressing ||

                    selectedFile

                ) {

                    event.preventDefault();

                    event.stopImmediatePropagation();

                    showMessage(

                        compressing

                            ? "請等待圖片壓縮完成。"

                            : uploading

                                ? "請等待圖片上傳完成。"

                                : "請先上傳圖片或清除選擇。",

                        true

                    );

                }

            },

            true

        );

        $("pm-form").addEventListener(

            "reset",

            clearSelection

        );

        const observer = new MutationObserver(

            () => {

                if ($("pm-editor").hidden) {

                    clearSelection();

                }

            }

        );

        observer.observe($("pm-editor"), {

            attributes: true,

            attributeFilter: ["hidden"]

        });

    }


    // 初始化

    document.addEventListener(

        "DOMContentLoaded",

        buildImageUploader

    );

})();
