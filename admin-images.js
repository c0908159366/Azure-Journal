
/* =========================================
   Azure Journal - 商品圖片上傳系統
   admin-images.js
========================================= */

(function () {
 
    const BUCKET = "product-images";

    const MAX_SIZE = 2 * 1024 * 1024;

    const ALLOWED_TYPES = {
        "image/jpeg": "jpg",
        "image/png": "png",
        "image/webp": "webp"
    };

    let selectedFile = null;
    let previewURL = null;
    let uploading = false;

    const $ = id => document.getElementById(id);


    // 建立圖片上傳介面

    function buildImageUploader() {

        const imageInput = $("pm-image-url");

        if (!imageInput) {

            console.error("找不到商品圖片網址欄位");

            return;

        }

        if ($("image-upload-area")) return;

        const area = document.createElement("div");

        area.id = "image-upload-area";

        area.innerHTML = `

            <style>

                .iu-area {
                    border: 2px dashed #a9cce5;
                    border-radius: 8px;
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
                    width: 180px;
                    height: 180px;
                    object-fit: contain;
                    background: white;
                    border: 1px solid #dce7ef;
                    border-radius: 8px;
                    margin: 15px auto;
                }

                .iu-preview[hidden] {
                    display: none;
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

            </style>

            <div class="iu-area">

                <h4>上傳商品圖片</h4>

                <p>
                    支援 JPG、PNG、WEBP<br>
                    單張圖片最大 2 MB
                </p>

                <input
                    id="iu-file"
                    type="file"
                    accept="image/jpeg,image/png,image/webp">

                <img
                    id="iu-preview"
                    class="iu-preview"
                    alt="待上傳圖片預覽"
                    hidden>

                <p id="iu-file-info"></p>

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
                "上傳成功後會自動填入圖片網址，"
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


    // 釋放暫存預覽網址

    function releasePreview() {

        if (previewURL) {

            URL.revokeObjectURL(previewURL);

            previewURL = null;

        }

        $("iu-preview").removeAttribute("src");

        $("iu-preview").hidden = true;

    }


    // 清除尚未上傳的圖片

    function clearSelection() {

        if (uploading) return;

        selectedFile = null;

        $("iu-file").value = "";

        $("iu-file-info").textContent = "";

        $("iu-upload").disabled = true;

        releasePreview();

        showMessage("");

    }


    // 檢查圖片格式與大小

    function validateFile(file) {

        if (!file) {

            return "請先選擇圖片。";

        }

        if (!ALLOWED_TYPES[file.type]) {

            return "僅支援 JPG、PNG、WEBP 格式。";

        }

        if (file.size === 0) {

            return "圖片檔案沒有內容。";

        }

        if (file.size > MAX_SIZE) {

            return "圖片超過 2 MB，請先縮小圖片。";

        }

        return null;

    }


    // 選擇圖片及預覽

    function handleFileChange() {

        if (uploading) return;

        const file = $("iu-file").files[0];

        releasePreview();

        selectedFile = null;

        $("iu-upload").disabled = true;

        $("iu-file-info").textContent = "";

        if (!file) {

            showMessage("");

            return;

        }

        const error = validateFile(file);

        if (error) {

            showMessage(error, true);

            $("iu-file").value = "";

            return;

        }

        selectedFile = file;

        previewURL = URL.createObjectURL(file);

        const preview = $("iu-preview");

        preview.src = previewURL;

        preview.hidden = false;

        $("iu-file-info").textContent =

            file.name + " ｜ " +

            (file.size / 1024).toFixed(1) + " KB";

        $("iu-upload").disabled = false;

        showMessage("圖片已選擇，可以開始上傳。");

    }


    // 鎖定操作，避免上傳期間切換商品

    function setUploading(value) {

        uploading = value;

        $("iu-file").disabled = value;

        $("iu-clear").disabled = value;

        $("iu-upload").disabled =
            value || !selectedFile;

        const controls = document.querySelectorAll(

            "#page-products button, " +
            "#page-products input, " +
            "#page-products select, " +
            "#page-products textarea"

        );

        if (value) {

            controls.forEach(element => {

                element.dataset.iuWasDisabled =
                    String(element.disabled);

                element.disabled = true;

            });

        } else {

            controls.forEach(element => {

                if (
                    element.dataset.iuWasDisabled
                    !== undefined
                ) {

                    element.disabled =
                        element.dataset.iuWasDisabled
                        === "true";

                    delete element.dataset.iuWasDisabled;

                }

            });

            $("iu-file").disabled = false;

            $("iu-clear").disabled = false;

            $("iu-upload").disabled = !selectedFile;

        }

        $("iu-upload").textContent = value

            ? "圖片上傳中..."

            : "上傳圖片";

    }


    // 上傳圖片至 Supabase Storage

    async function uploadImage() {

        if (uploading) return;

        const file = selectedFile;

        const validationError = validateFile(file);

        if (validationError) {

            showMessage(validationError, true);

            return;

        }

        setUploading(true);

        showMessage("正在確認管理員權限...");

        try {

            if (!(await requireAdmin())) {

                showMessage(
                    "管理員驗證失敗，請重新登入。",
                    true
                );

                return;

            }

            const extension =
                ALLOWED_TYPES[file.type];

            const uniqueName =
                crypto.randomUUID();

            const filePath =

                "products/" +

                uniqueName +

                "." + extension;


            showMessage("正在上傳圖片，請稍候...");


            const { data, error } = await db

                .storage

                .from(BUCKET)

                .upload(filePath, file, {

                    contentType: file.type,

                    cacheControl: "3600",

                    upsert: false

                });


            if (error) throw error;


            // 取得圖片公開網址

            const { data: urlData } = db

                .storage

                .from(BUCKET)

                .getPublicUrl(data.path);


            const publicURL = urlData.publicUrl;

            if (!publicURL) {

                throw new Error("無法取得圖片網址");

            }


            // 自動填入原本的商品圖片欄位

            const imageInput = $("pm-image-url");

            imageInput.value = publicURL;

            imageInput.dispatchEvent(

                new Event("input", {

                    bubbles: true

                })

            );


            // 清除本機暫存圖片

            selectedFile = null;

            $("iu-file").value = "";

            $("iu-file-info").textContent = "";

            releasePreview();


            showMessage(

                "圖片上傳成功！網址已自動填入，"

                + "請按下儲存商品完成更新。"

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

        $("iu-preview").addEventListener(

            "error",

            () => {

                clearSelection();

                showMessage(
                    "無法讀取圖片，請選擇其他檔案。",
                    true
                );

            }

        );


        // 避免尚未上傳的圖片被誤認為已儲存

        $("pm-form").addEventListener(

            "submit",

            event => {

                if (uploading || selectedFile) {

                    event.preventDefault();

                    event.stopImmediatePropagation();

                    showMessage(

                        uploading

                            ? "請等待圖片上傳完成。"

                            : "請先上傳圖片，或清除選擇。",

                        true

                    );

                }

            },

            true

        );


        // 新增或編輯其他商品時清除暫存

        $("pm-form").addEventListener(

            "reset",

            clearSelection

        );


        // 清除關閉表單後的暫存圖片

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


    // 初始化圖片上傳功能

    document.addEventListener(

        "DOMContentLoaded",

        buildImageUploader

    );

})();
