
(() => {
    "use strict";

    const $ = id => document.getElementById(id);

    const money = n =>
        "NT$ " + Number(n || 0).toLocaleString("zh-TW", {
            maximumFractionDigits: 2
        });

    let orders = [];
    let benefits = [];
    let loading = false;

    function installStyle() {
        const style = document.createElement("style");

        style.textContent = `
            .finance-panel {
                background: #fff;
                border: 1px solid #C7D9E8;
                border-radius: 14px;
                padding: 22px;
                margin-bottom: 22px;
                color: #102A45;
            }

            .finance-grid {
                display: grid;
                grid-template-columns:
                    repeat(auto-fit,minmax(150px,1fr));
                gap: 12px;
                margin: 16px 0;
            }

            .finance-card {
                background: #E8F0F7;
                padding: 16px;
                border-radius: 10px;
                font-size: 13px;
            }

            .finance-card strong {
                display: block;
                font-size: 23px;
                margin-top: 8px;
            }

            .finance-row {
                display: flex;
                justify-content: space-between;
                gap: 12px;
                padding: 10px 0;
                border-bottom: 1px solid #E2ECF4;
            }

            .finance-panel small {
                color: #52606D;
                display: block;
                line-height: 1.7;
            }

            .finance-panel button {
                border: 1px solid #C7D9E8;
                background: #F2F6FA;
                color: #102A45;
                padding: 8px 14px;
                border-radius: 8px;
                cursor: pointer;
                margin-top: 12px;
            }
        `;

        document.head.appendChild(style);
    }

    function buildPanel(page, id) {
        const panel = document.createElement("div");

        panel.className = "finance-panel";
        panel.id = id;

        panel.innerHTML = `
            <h3>優惠及訂單金額統計</h3>

            <small>
                全期間統計，不包含已取消訂單。
                此區不受下方 ABC 分析篩選條件影響。
            </small>

            <div class="finance-grid">
                <div class="finance-card">
                    商品原始金額
                    <strong data-value="subtotal">—</strong>
                </div>

                <div class="finance-card">
                    商品折扣
                    <strong data-value="discount">—</strong>
                </div>

                <div class="finance-card">
                    免運折抵
                    <strong data-value="free">—</strong>
                </div>

                <div class="finance-card">
                    折扣後商品金額
                    <strong data-value="net">—</strong>
                </div>

                <div class="finance-card">
                    實際應收運費
                    <strong data-value="shipping">—</strong>
                </div>

                <div class="finance-card">
                    訂單應收總額
                    <strong data-value="total">—</strong>
                </div>
            </div>

            <small>
                訂單應收金額不代表實際收款。
                ABC 商品排名仍以商品原始銷售金額計算。
            </small>

            <button type="button">更新財務統計</button>

            <p data-finance-message role="status"></p>
        `;

        page.prepend(panel);

        panel.querySelector("button").onclick = load;
    }

    function subtotalOf(order) {
        return Number(
            order.subtotal ?? order.total_amount ?? 0
        );
    }

    function render() {
        const valid = orders.filter(
            o => o.status !== "已取消"
        );

        const sums = valid.reduce((s, o) => {
            s.subtotal += subtotalOf(o);
            s.discount += Number(o.discount_amount || 0);
            s.free += Number(o.shipping_discount || 0);

            s.shipping +=
                Number(o.shipping_fee || 0) -
                Number(o.shipping_discount || 0);

            s.total += Number(o.total_amount || 0);

            return s;
        }, {
            subtotal: 0,
            discount: 0,
            free: 0,
            shipping: 0,
            total: 0
        });

        sums.net = sums.subtotal - sums.discount;

        document.querySelectorAll(
            ".finance-panel [data-value]"
        ).forEach(el => {
            el.textContent = money(
                sums[el.dataset.value]
            );
        });
    }

    function renderDetail() {
        const detail = $("od-detail");
        const title = $("od-detail-title");
        const total = $("od-detail-total");

        if (!detail || !title || !total) return;

        $("finance-order-detail")?.remove();

        if (detail.hidden) return;

        const match = title.textContent.match(/\d+/);

        if (!match) return;

        const order = orders.find(
            o => String(o.id) === match[0]
        );

        if (!order) return;

        const panel = document.createElement("div");

        panel.id = "finance-order-detail";
        panel.className = "finance-panel";

        function row(label, value) {
            const line = document.createElement("div");
            line.className = "finance-row";

            const left = document.createElement("span");
            left.textContent = label;

            const right = document.createElement("strong");
            right.textContent = value;

            line.append(left, right);
            panel.appendChild(line);
        }

        row("商品小計", money(subtotalOf(order)));

        row(
            "商品折扣",
            "− " + money(order.discount_amount)
        );

        row("原始運費", money(order.shipping_fee));

        row(
            "免運折抵",
            "− " + money(order.shipping_discount)
        );

        row("應付總額", money(order.total_amount));

        if (order.coupon_code) {
            row("使用優惠碼", order.coupon_code);
        }

        benefits.filter(
            b => String(b.order_id) === String(order.id)
        ).forEach(b => {
            row(
                b.promotion_name,
                "折抵 " + money(b.discount_amount)
            );
        });

        total.before(panel);
    }

    async function load() {
        if (loading) return;

        loading = true;

        try {
            if (!await requireAdmin()) return;

            [orders, benefits] = await Promise.all([
                readAllRows(
                    "orders",
                    "id,status,subtotal,discount_amount," +
                    "shipping_fee,shipping_discount," +
                    "coupon_code,total_amount"
                ),

                readAllRows(
                    "order_promotions",
                    "id,order_id,promotion_name," +
                    "benefit_type,discount_amount"
                )
            ]);

            render();
            renderDetail();

            document.querySelectorAll(
                "[data-finance-message]"
            ).forEach(el => {
                el.textContent = "";
            });

        } catch (error) {
            document.querySelectorAll(
                "[data-finance-message]"
            ).forEach(el => {
                el.textContent =
                    error.message || "統計載入失敗";
            });

        } finally {
            loading = false;
        }
    }

    document.addEventListener("DOMContentLoaded", () => {
        installStyle();

        ["orders", "analytics"].forEach(name => {
            const page = $("page-" + name);

            if (!page) return;

            buildPanel(page, "finance-" + name);

            document.querySelector(
                `.menu-button[data-page="${name}"]`
            )?.addEventListener("click", load);
        });

        const title = $("od-detail-title");

        if (title) {
            new MutationObserver(renderDetail).observe(
                title,
                {
                    childList: true,
                    characterData: true,
                    subtree: true
                }
            );
        }

        const detail = $("od-detail");

        if (detail) {
            new MutationObserver(renderDetail).observe(
                detail,
                {
                    attributes: true,
                    attributeFilter: ["hidden"]
                }
            );
        }

        ["od-refresh", "an-refresh", "od-save-status"]
            .forEach(id => {
                $(id)?.addEventListener("click", () => {
                    setTimeout(load, 1200);
                });
            });
    });

})();
