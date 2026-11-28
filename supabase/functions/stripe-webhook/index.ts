// Supabase Edge Function: stripe-webhook
// O Stripe chama este endereço quando um pagamento muda de situação.
// A assinatura é conferida com STRIPE_WEBHOOK_SECRET — avisos falsos são recusados.
// Secrets necessários: STRIPE_SECRET_KEY, STRIPE_WEBHOOK_SECRET
import Stripe from "npm:stripe@17.4.0";
import { createClient } from "npm:@supabase/supabase-js@2.49.4";

const cripto = Stripe.createSubtleCryptoProvider();
function chaveServico(): string {
  const k = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (k) return k;
  try { const j = JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS") ?? "{}"); return j.default ?? Object.values(j)[0] as string; } catch { return ""; }
}
const db = createClient(Deno.env.get("SUPABASE_URL")!, chaveServico(), { auth: { persistSession: false } });
let _stripe: Stripe | null = null;
const getStripe = () => (_stripe ??= new Stripe(Deno.env.get("STRIPE_SECRET_KEY")!, { httpClient: Stripe.createFetchHttpClient() }));

Deno.serve(async (req) => {
  const assinatura = req.headers.get("stripe-signature");
  const segredo = Deno.env.get("STRIPE_WEBHOOK_SECRET");
  if (!assinatura || !segredo) return new Response("Sem assinatura", { status: 400 });

  let evento: Stripe.Event;
  try {
    const corpo = await req.text();
    evento = await getStripe().webhooks.constructEventAsync(corpo, assinatura, segredo, undefined, cripto);
  } catch (e) {
    console.error("Assinatura inválida", e);
    return new Response("Assinatura inválida", { status: 400 });
  }

  const sessao = evento.data.object as Stripe.Checkout.Session;
  const pedido = sessao?.metadata?.order_id;

  try {
    if (pedido && (evento.type === "checkout.session.completed" || evento.type === "checkout.session.async_payment_succeeded")) {
      if (sessao.payment_status === "paid") {
        // Só muda se ainda estiver pendente; o gatilho do banco baixa o estoque
        const { error } = await db.from("orders")
          .update({ status: "pago", paid_at: new Date().toISOString(), stripe_session_id: sessao.id })
          .eq("id", pedido).eq("status", "pendente");
        if (error) throw error;
      }
    } else if (pedido && (evento.type === "checkout.session.expired" || evento.type === "checkout.session.async_payment_failed")) {
      // Pagamento abandonado ou recusado: cancela o pedido que ficou pendente
      const { error } = await db.from("orders").update({ status: "cancelado" })
        .eq("id", pedido).eq("status", "pendente").eq("stripe_session_id", sessao.id);
      if (error) throw error;
    }
  } catch (e) {
    console.error(e);
    return new Response("Erro ao atualizar pedido", { status: 500 }); // o Stripe tenta de novo
  }

  return new Response(JSON.stringify({ recebido: true }), { headers: { "Content-Type": "application/json" } });
});
