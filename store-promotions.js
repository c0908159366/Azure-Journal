
(() => {
    "use strict";

    const $ = id => document.getElementById(id);

    const page = location.pathname.split("/").pop();

    const isCart = page === "cart.html";
    const isCheckout = page === "checkout.html";

    const couponKey = "azure_coupon";
    const deliveryKey = "azure_delivery";

    let quote = null;
    let sequence = 0;
    let promotions = [];
    let submitting = false;

    const money = n =>
        "NT$ " + Number(n || 0).toLocaleString("zh-TW", {
            maximumFractionDigits: 2
        });

    function stored(key, fallback = "") {
        try {
            return sessionStorage.getItem(key) || fallback;
        } catch {
            return fallback;
        }
    }

    function save(key, value) {
        try {
            sessionStorage.setItem(key, value);
        } catch {}
    }

    function currentItems() {
        const items = isCheckout
            ? checkoutItems
            : cartItems;

        return items.map(item => ({
            variant_id: item.variant_id,
            quantity: item.quantity
        }));
    }

    function currentDelivery() {
        if (isCheckout) {
            return document.querySelector(
                'input[name="delivery-method"]:checked'
            )?.value || "超商取貨";
        }

        return $("aj-delivery")?.value || "超商取貨";
    }

    function currentCoupon() {
        return $("aj-coupon")?.value
            .trim().toUpperCase() || "";
    }

    function installStyle() {
        const style = document.createElement("style");

        style.textContent = `
            .aj-promotions {
                padding: 36px 0;
                color: #102A45;
            }

            .aj-promo-grid {
                display: grid;
                grid-template-columns:
                    repeat(auto-fit,minmax(220px,1fr));
                gap: 18px;
                margin-top: 22px;
            }

            .aj-promo-card {
                padding: 24px;
                border-radius: 16px;
                border: 1px solid #C7D9E8;
                background: linear-gradient(
                    145deg,#F2F6FA,#E2ECF4
                );
            }

            .aj-promo-card img {
                width: 100%;
                aspect-ratio: 16/9;
                object-fit: cover;
                border-radius: 10px;
                margin-bottom: 14px;
            }

            .aj-promo-card strong {
                display: block;
                font-size: 28px;
                margin: 12px 0;
            }

            .aj-promo-card small {
                color: #52606D;
            }

            .aj-promo-card a {
                display: inline-block;
                margin-top: 14px;
                color: #2C4D63;
            }

            .aj-discount-box {
                background: #F2F6FA;
                border: 1px solid #C7D9E8;
                border-radius: 12px;
                padding: 16px;
                margin: 18px 0;
                color: #102A45;
                font-size: 14px;
            }

            .aj-discount-box input,
            .aj-discount-box select {
                box-sizing: border-box;
                width: 100%;
                padding: 10px;
                border: 1px solid #C7D9E8;
                border-radius: 7px;
                background: white;
                margin: 8px 0;
            }

            .aj-discount-box button {
                padding: 9px 12px;
                border: 1px solid #C7D9E8;
                border-radius: 7px;
                background: white;
                color: #102A45;
                cursor: pointer;
            }

            .aj-coupon-actions {
                display: flex;
                gap: 8px;
            }

            .aj-progress {
                height: 7px;
                background: #DCE7EF;
                border-radius: 20px;
                overflow: hidden;
                margin: 10px 0;
            }

            #aj-progress-fill {
                height: 100%;
                background: #5B86A6;
                width: 0;
                transition: width .3s;
            }

            #aj-quote-message {
                margin-top: 10px;
                font-size: 13px;
                overflow-wrap: anywhere;
            }

            .aj-saving {
                color: #3A6F94;
            }
        `;

        document.head.appendChild(style);
    }

    async function loadPromotions() {
        const { data, error } = await db.rpc(
            "get_public_promotions"
        );

        if (error) throw error;

        promotions = data || [];
    }

    function promotionOffer(p) {
        if (p.discount_type === "free_shipping")
            return "FREE SHIPPING";

        if (p.discount_type === "percentage")
            return p.discount_value + "% OFF";

        return money(p.discount_value) + " OFF";
    }

    function showHomePromotions() {
        if (!promotions.length) return;

        const anchor =
            $("collection") ||
            $("categories") ||
            $("featured");

        if (!anchor) return;

        const section = document.createElement("section");

        section.className =
            "section container aj-promotions";

        section.id = "aj-home-promotions";

        const eyebrow = document.createElement("p");
        eyebrow.className = "eyebrow";
        eyebrow.textContent = "EXCLUSIVE OFFERS";

        const title = document.createElement("h2");
        title.textContent = "期間限定優惠";

        const grid = document.createElement("div");
        grid.className = "aj-promo-grid";

        promotions.forEach(p => {
            const card = document.createElement("article");
            card.className = "aj-promo-card";

            if (
                p.banner_image_url &&
                /^https:\/\//i.test(p.banner_image_url)
            ) {
                const img = document.createElement("img");
                img.src = p.banner_image_url;
                img.alt = p.name;
                img.loading = "lazy";
                img.onerror = () => img.remove();
                card.appendChild(img);
            }

            const en = document.createElement("small");
            en.textContent = p.banner_title || "AZURE JOURNAL";

            const offer = document.createElement("strong");
            offer.textContent = promotionOffer(p);

            const name = document.createElement("h3");
            name.textContent = p.name;

            const desc = document.createElement("p");
            desc.textContent =
                p.banner_description ||
                p.description ||
                "探索限定優惠";

            const link = document.createElement("a");
            link.href = "shop.html";
            link.textContent = "立即選購 ↗";

            card.append(en, offer, name, desc);

            if (p.ends_at) {
                const date = document.createElement("small");

                date.textContent = "活動截止：" +
                    new Date(p.ends_at).toLocaleString(
                        "zh-TW",
                        { timeZone: "Asia/Taipei" }
                    );

                card.appendChild(date);
            }

            card.appendChild(link);
            grid.appendChild(card);
        });

        section.append(eyebrow, title, grid);
        anchor.before(section);
    }

    function buildQuoteBox() {
        const total = $("summary-total");

        if (!total) return;

        const totalRow = total.closest(".summary-row");

        const summary = total.closest(".order-summary")
            || totalRow.parentElement;

        const shippingRow = Array.from(
            summary.querySelectorAll(".summary-row")
        ).find(row =>
            row.firstElementChild?.textContent.trim() === "運費"
        );

        if (shippingRow) shippingRow.hidden = true;

        const box = document.createElement("div");
        box.className = "aj-discount-box";

        box.innerHTML = `
            ${isCart ? `
                <label for="aj-delivery">配送方式</label>
                <select id="aj-delivery">
                    <option value="超商取貨">超商取貨</option>
                    <option value="宅配">宅配到府</option>
                </select>
            ` : ""}

            <div id="aj-progress-area" hidden>
                <span id="aj-progress-text"></span>
                <div class="aj-progress">
                    <div id="aj-progress-fill"></div>
                </div>
            </div>

            <label for="aj-coupon">優惠代碼</label>

            <input id="aj-coupon"
                   maxlength="40"
                   autocomplete="off"
                   placeholder="輸入優惠碼">

            <div class="aj-coupon-actions">
                <button type="button" id="aj-apply">
                    套用優惠
                </button>

                <button type="button" id="aj-remove">
                    移除
                </button>
            </div>

            <div id="aj-quote-message" role="status"></div>
        `;

        const breakdown = document.createElement("div");

        breakdown.innerHTML = `
            <div class="summary-row">
                <span>商品折扣</span>
                <span class="aj-saving" id="aj-discount">—</span>
            </div>

            <div class="summary-row">
                <span>原始運費</span>
                <span id="aj-shipping">—</span>
            </div>

            <div class="summary-row">
                <span>免運折抵</span>
                <span class="aj-saving" id="aj-free">—</span>
            </div>
        `;

        totalRow.before(box, breakdown);

        $("aj-coupon").value = stored(couponKey);

        if (isCart) {
            $("aj-delivery").value = stored(
                deliveryKey,
                "超商取貨"
            );

            $("aj-delivery").onchange = refreshQuote;
        }

        $("aj-apply").onclick = refreshQuote;

        $("aj-remove").onclick = () => {
            $("aj-coupon").value = "";
            save(couponKey, "");
            refreshQuote();
        };

        $("aj-coupon").addEventListener("input", () => {
            invalidate();
            $("aj-quote-message").textContent =
                "請按套用優惠重新計算。";
        });

        $("aj-coupon").addEventListener("keydown", e => {
            if (e.key === "Enter") {
                e.preventDefault();
                refreshQuote();
            }
        });
    }

    function invalidate() {
        quote = null;
        sequence++;

        if (isCheckout && $("submit-order")) {
            $("submit-order").disabled = true;
        }

        if (isCart && $("checkout-button")) {
            $("checkout-button").disabled = true;
        }

        if ($("summary-total"))
            $("summary-total").textContent = "待確認";

        ["aj-discount", "aj-shipping", "aj-free"]
            .forEach(id => {
                if ($(id)) $(id).textContent = "—";
            });
    }

    function updateProgress(q) {
        const free = promotions.filter(p =>
            p.discount_type === "free_shipping" &&
            p.min_quantity <= 1
        );

        const area = $("aj-progress-area");

        if (!area) return;

        area.hidden = !free.length;

        if (!free.length) return;

        const threshold = Math.min(
            ...free.map(p => Number(p.min_amount))
        );

        const subtotal = Number(q.subtotal);

        $("aj-progress-text").textContent =
            Number(q.shipping_discount) > 0
                ? "恭喜！本次已享免運"
                : subtotal < threshold
                    ? "再消費 " +
                        money(threshold - subtotal) +
                        " 即可享免運"
                    : "已達免運金額門檻";

        $("aj-progress-fill").style.width =
            Math.min(
                100,
                threshold > 0
                    ? subtotal / threshold * 100
                    : 100
            ) + "%";
    }

    async function refreshQuote() {
        if (!$("aj-coupon") || submitting) return;

        invalidate();

        const token = sequence;
        const items = currentItems();

        if (!items.length) return;

        const delivery = currentDelivery();
        const coupon = currentCoupon();

        $("aj-quote-message").textContent =
            "正在計算最新優惠…";

        try {
            const { data, error } = await db.rpc(
                "quote_order",
                {
                    p_items: items,
                    p_delivery_method: delivery,
                    p_coupon_code: coupon || null
                }
            );

            if (token !== sequence) return;

            if (error) throw error;

            quote = data;

            save(couponKey, coupon);
            save(deliveryKey, delivery);

            $("summary-subtotal").textContent =
                money(data.subtotal);

            $("aj-discount").textContent =
                "− " + money(data.discount_amount);

            $("aj-shipping").textContent =
                money(data.shipping_fee);

            $("aj-free").textContent =
                "− " + money(data.shipping_discount);

            $("summary-total").textContent =
                money(data.total_amount);

            const messages = [];

            if (data.product_promotion_name)
                messages.push(data.product_promotion_name);

            if (data.shipping_promotion_name)
                messages.push(data.shipping_promotion_name);

            if (coupon && !data.coupon_applied)
                messages.push(
                    "已採用同等或更優惠的方案，優惠碼未消耗。"
                );

            $("aj-quote-message").textContent =
                messages.join(" ／ ") ||
                "目前無適用優惠";

            updateProgress(data);

            if (isCheckout) {
                $("submit-order").disabled =
                    !checkoutReady ||
                    orderCompleted ||
                    submissionUncertain ||
                    isSubmitting;
            }

            if (isCart) {
                $("checkout-button").disabled =
                    verificationFailed ||
                    isLoading ||
                    cartItems.some(item =>
                        item.unavailable ||
                        item.quantity > item.stock
                    );
            }

        } catch (error) {
            if (token !== sequence) return;

            $("aj-quote-message").textContent =
                error.message || "優惠試算失敗";
        }
    }

    function setupCart() {
        buildQuoteBox();

        const originalRender = renderCart;

        renderCart = function (...args) {
            const result = originalRender.apply(this, args);

            refreshQuote();

            return result;
        };

        if (cartItems.length) refreshQuote();
    }

    function setupCheckout() {
        buildQuoteBox();

        const originalRender = renderCheckout;

        renderCheckout = function (...args) {
            const result = originalRender.apply(this, args);

            refreshQuote();

            return result;
        };

        const savedDelivery = stored(deliveryKey);

        document.querySelectorAll(
            'input[name="delivery-method"]'
        ).forEach(radio => {
            if (radio.value === savedDelivery)
                radio.checked = true;

            radio.addEventListener(
                "change",
                refreshQuote
            );
        });

        updateDeliveryFields();

        // 攔截舊結帳表單，使用新版後端函式。

        $("checkout-form").addEventListener(
            "submit",
            async event => {
                event.preventDefault();
                event.stopImmediatePropagation();

                if (
                    submitting ||
                    orderCompleted ||
                    submissionUncertain ||
                    !checkoutReady
                ) return;

                if (!quote) {
                    showCheckoutError("請先確認優惠及訂單金額。");
                    return;
                }

                if (!$("confirm-order").checked) {
                    showCheckoutError("請先確認訂購資料。");
                    return;
                }
const confirmedQuote = quote;
const confirmedCoupon = currentCoupon();
                submitting = true;
                isSubmitting = true;

                $("submit-order").disabled = true;
                $("submit-order").textContent = "正在建立訂單…";

                let sent = false;

                try {
                    const customer = getCustomerData();

                    validateCustomer(customer);

                    const latest = await fetchLatestCart();

                    if (
                        cartSignature(latest) !==
                        cartSignature(checkoutItems)
                    ) {
                        checkoutItems = latest;
                        saveCart(latest);
                        quote = null;
                        renderCheckout();

                        throw new Error(
                            "購物車資料已更新，請重新確認金額。"
                        );
                    }

                    if (
    currentCoupon() !== confirmedCoupon ||
    currentDelivery() !== customer.delivery
) {
    throw new Error("優惠碼或配送方式已變更，請重新確認。");
}

const expected = Number(confirmedQuote.total_amount);

                    sent = true;

                    const { data, error } = await db.rpc(
                        "create_order_with_promotions",
                        {
                            p_customer_name: customer.name,
                            p_phone: customer.phone,
                            p_delivery_method: customer.delivery,
                            p_address: customer.address,
                            p_store_brand: customer.storeBrand,
                            p_store_name: customer.storeName,
                            p_email: customer.email,
                            p_note: customer.note,
                            p_items: currentItems(),
                            p_expected_total: expected,
                            p_coupon_code: currentCoupon() || null
                        }
                    );

                    if (error) {
                        if (
                            error.code &&
                            /^[0-9A-Z]{5}$/.test(error.code)
                        ) {
                            sent = false;
                        }

                        throw error;
                    }

                    orderCompleted = true;
                    checkoutReady = false;

                    saveCart([]);
                    save(couponKey, "");
                    updateCartCount();

                    $("success-order-id").textContent = data;
                    $("success-name").textContent = customer.name;
                    $("success-delivery").textContent =
                        customer.delivery;

                    $("checkout-form").hidden = true;
                    $("order-success").hidden = false;

                    $("order-success").scrollIntoView({
                        behavior: "smooth"
                    });

                } catch (error) {
                    if (sent && !orderCompleted) {
                        submissionUncertain = true;

                        showCheckoutError(
                            "無法確認訂單是否成立，請勿重複下單，請聯絡管理員。"
                        );
                    } else {
                        showCheckoutError(
                            error.message || "結帳失敗"
                        );
                    }

                } finally {
                    submitting = false;
                    isSubmitting = false;

                    $("submit-order").textContent =
                        "確認送出訂單 ↗";

                    if (!orderCompleted && !submissionUncertain)
                        refreshQuote();
                }
            },
            true
        );

        if (checkoutItems.length) refreshQuote();
    }

    document.addEventListener("DOMContentLoaded", () => {
        installStyle();

        if (isCart) setupCart();

        else if (isCheckout) setupCheckout();

        loadPromotions()
            .then(() => {
                if (isCart || isCheckout) {
                    if (quote) updateProgress(quote);
                } else {
                    showHomePromotions();
                }
            })
            .catch(error => console.error(error));
    });

})();
