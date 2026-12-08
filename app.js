
// =================================
// Azure Journal 全站共用功能
// =================================

// 金額格式化

function formatPrice(price) {
    return "NT$ " + Number(price).toLocaleString("zh-TW");
}


// 防止 HTML 特殊字元造成安全問題

function escapeHTML(value) {
    return String(value ?? "").replace(
        /[&<>"']/g,
        char => ({
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#39;"
        })[char]
    );
}


// 檢查圖片網址

function safeImageURL(value) {
    try {
        const url = new URL(value);

        if (url.protocol === "https:") {
            return url.href;
        }
    } catch (error) {
        return "";
    }

    return "";
}


// =================================
// 購物車共用功能
// =================================

// 取得購物車

function getCart() {
    try {
        const cart = JSON.parse(
            localStorage.getItem("azure_cart") || "[]"
        );

        return Array.isArray(cart) ? cart : [];
    } catch (error) {
        return [];
    }
}


// 儲存購物車

function saveCart(cart) {
    localStorage.setItem(
        "azure_cart",
        JSON.stringify(cart)
    );

    updateCartCount();
}


// 更新購物車數量

function updateCartCount() {
    const cart = getCart();

    const total = cart.reduce(
        (sum, item) =>
            sum + Math.max(0, Number(item.quantity) || 0),
        0
    );

    const countElement =
        document.getElementById("cart-count");

    if (countElement) {
        countElement.textContent = total;
    }
}


// =================================
// 商品分類
// =================================

async function loadCategories() {

    const container =
        document.getElementById("category-list");

    if (!container) return;

    try {

        const { data, error } = await db
            .from("categories")
            .select("id, name")
            .order("id", { ascending: true });

        if (error) throw error;

        if (!data || data.length === 0) {
            container.textContent = "目前沒有商品分類";
            return;
        }

        container.innerHTML = data.map(category => `

            <a
                href="shop.html?category=${encodeURIComponent(category.id)}"
                class="category-card"
            >
                <h3>${escapeHTML(category.name)}</h3>
                <p>Explore Collection ↗</p>
            </a>

        `).join("");

    } catch (error) {

        console.error("商品分類讀取失敗：", error);

        container.textContent =
            "商品分類載入失敗，請稍後再試。";

    }
}


// =================================
// 商品卡片
// =================================

function createProductCard(product) {

    const imageURL = safeImageURL(product.image_url);

    const image = imageURL
        ? `<img
            src="${escapeHTML(imageURL)}"
            alt="${escapeHTML(product.name)}"
            loading="lazy"
        >`
        : `<div style="
            aspect-ratio: 1;
            background: #eaf5fc;
            display: grid;
            place-items: center;
        ">暫無商品圖片</div>`;

    return `

        <a
            href="product.html?id=${encodeURIComponent(product.id)}"
            class="product-card"
        >

            ${image}

            <div class="product-info">

                <h3 class="product-name">
                    ${escapeHTML(product.name)}
                </h3>

                <p class="product-price">
                    ${formatPrice(product.price)}
                </p>

            </div>

        </a>

    `;
}


// =================================
// 首頁精選商品
// =================================

async function loadFeaturedProducts() {

    const container =
        document.getElementById("product-list");

    if (!container) return;

    try {

        const { data, error } = await db
            .from("products")
            .select("id, name, price, image_url")
            .eq("is_active", true)
            .order("created_at", { ascending: false })
            .limit(8);

        if (error) throw error;

        if (!data || data.length === 0) {

            container.textContent =
                "目前沒有上架商品";

            return;
        }

        container.innerHTML = data
            .map(createProductCard)
            .join("");

    } catch (error) {

        console.error("商品讀取失敗：", error);

        container.textContent =
            "商品載入失敗，請稍後再試。";

    }
}


// =================================
// 網頁載入完成後執行
// =================================

document.addEventListener(
    "DOMContentLoaded",
    async function () {

        updateCartCount();

        await Promise.all([
            loadCategories(),
            loadFeaturedProducts()
        ]);

    }
);
