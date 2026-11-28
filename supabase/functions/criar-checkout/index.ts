// Supabase Edge Function: criar-checkout
// Recebe { pedido, origem, lang } e devolve { url } da página de pagamento do Stripe.
// Os valores vêm do banco (order_items), nunca do navegador.
// Secrets necessários: STRIPE_SECRET_KEY   (opcional: STRIPE_CURRENCY, SITE_URLS)
import Stripe from "npm:stripe@17.4.0";
import { createClient } from "npm:@supabase/supabase-js@2.49.4";

function chaveServico(): string {
  const k = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (k) return k;
  try { const j = JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS") ?? "{}"); return j.default ?? Object.values(j)[0] as string; } catch { return ""; }
}
const db = createClient(Deno.env.get("SUPABASE_URL")!, chaveServico(), { auth: { persistSession: false } });
let _stripe: Stripe | null = null;
const getStripe = () => (_stripe ??= new Stripe(Deno.env.get("STRIPE_SECRET_KEY")!, { httpClient: Stripe.createFetchHttpClient() }));
const MOEDA = (Deno.env.get("STRIPE_CURRENCY") ?? "usd").toLowerCase();
const SITES = (Deno.env.get("SITE_URLS") ?? "https://3dbyfranz.vercel.app,http://localhost:5173").split(",").map((s) => s.trim().replace(/\/+$/, ""));

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const resposta = (corpo: unknown, status = 200) =>
  new Response(JSON.stringify(corpo), { status, headers: { ...cors, "Content-Type": "application/json" } });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return resposta({ erro: "Método não permitido" }, 405);
  if (!Deno.env.get("STRIPE_SECRET_KEY")) return resposta({ erro: "Stripe não configurado" }, 503);

  try {
    const { pedido, origem, lang } = await req.json();
    if (typeof pedido !== "string" || !/^[0-9a-f-]{36}$/i.test(pedido)) return resposta({ erro: "Pedido inválido" }, 400);

    // Só aceita voltar para sites conhecidos (evita redirecionar para outro domínio)
    const site = SITES.includes(String(origem ?? "").replace(/\/+$/, "")) ? String(origem).replace(/\/+$/, "") : SITES[0];

    const { data: o, error } = await db
      .from("orders")
      .select("id, number, status, customer_email, shipping, order_items(product_id, product_name, color, quantity, unit_price)")
      .eq("id", pedido)
      .single();
    if (error || !o) return resposta({ erro: "Pedido não encontrado" }, 404);
    if (o.status !== "pendente") return resposta({ erro: "Este pedido não está aguardando pagamento" }, 409);

    // Foto de capa de cada produto (aparece na página do Stripe)
    const ids = o.order_items.map((i: { product_id: string | null }) => i.product_id).filter(Boolean);
    const { data: imgs } = await db.from("product_images").select("product_id, path, position").in("product_id", ids).order("position");
    const capa = new Map<string, string>();
    for (const im of imgs ?? []) if (!capa.has(im.product_id)) capa.set(im.product_id, db.storage.from("product-images").getPublicUrl(im.path).data.publicUrl);

    const line_items = o.order_items.map((i: { product_id: string | null; product_name: string; color: string | null; quantity: number; unit_price: number }) => ({
      quantity: i.quantity,
      price_data: {
        currency: MOEDA,
        unit_amount: Math.round(Number(i.unit_price) * 100),
        product_data: {
          name: i.product_name + (i.color ? ` (${i.color})` : ""),
          ...(i.product_id && capa.get(i.product_id) ? { images: [capa.get(i.product_id)!] } : {}),
        },
      },
    }));
    if (Number(o.shipping) > 0) {
      line_items.push({ quantity: 1, price_data: { currency: MOEDA, unit_amount: Math.round(Number(o.shipping) * 100), product_data: { name: lang === "pt" ? "Frete" : "Shipping" } } });
    }

    const sessao = await getStripe().checkout.sessions.create({
      mode: "payment",
      line_items,
      customer_email: o.customer_email || undefined,
      client_reference_id: o.id,
      metadata: { order_id: o.id, order_number: String(o.number) },
      payment_intent_data: { metadata: { order_id: o.id, order_number: String(o.number) } },
      locale: lang === "pt" ? "pt-BR" : "en",
      expires_at: Math.floor(Date.now() / 1000) + 60 * 60, // 1 hora
      success_url: `${site}/?pagamento=ok&pedido=${o.number}#obrigado`,
      cancel_url: `${site}/?pagamento=cancelado#carrinho`,
    });

    await db.from("orders").update({ stripe_session_id: sessao.id }).eq("id", o.id);
    return resposta({ url: sessao.url });
  } catch (e) {
    console.error(e);
    return resposta({ erro: "Não foi possível iniciar o pagamento" }, 500);
  }
});
