
// Azure Journal 資料庫連線設定

const SUPABASE_URL =
    "https://akgzqouxcjtbhseroymr.supabase.co";

const SUPABASE_KEY =
    "sb_publishable_mJ27iYFwTj0b5k2x0kxIgg_O3JPzahS";

// 建立 Supabase 連線

const db = window.supabase.createClient(
    SUPABASE_URL,
    SUPABASE_KEY
);
