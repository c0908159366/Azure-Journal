(() => {
  if (document.getElementById('azure-member-link')) return;
  const link = document.createElement('a');
  link.id = 'azure-member-link';
  link.href = 'member.html';
  link.style.cssText = 'position:fixed;right:16px;bottom:calc(20px + env(safe-area-inset-bottom));z-index:900;padding:12px 18px;border:1px solid #c7d9e8;border-radius:40px;background:#102a45;color:white;font:14px system-ui;text-decoration:none;box-shadow:0 4px 14px #102a4522';
  link.textContent = '♡ 會員登入';
  document.body.append(link);
  if (typeof db !== 'undefined') {
    db.auth.onAuthStateChange((event, session) => {
      link.textContent = session?.user ? '♡ 會員中心' : '♡ 會員登入';
    });
  }
})();
