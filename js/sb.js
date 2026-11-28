// Cliente Supabase compartilhado pela loja e pelo painel.
(function () {
  const s = window.CONFIG.supabase;
  window.sb = (window.supabase && s.url && s.anonKey)
    ? window.supabase.createClient(s.url, s.anonKey)
    : null;
  window.urlImagem = (path) => window.sb.storage.from(s.bucket).getPublicUrl(path).data.publicUrl;
})();
