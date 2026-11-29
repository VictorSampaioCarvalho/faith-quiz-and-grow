import { useEffect, useState } from "react";

/** Pixel da página. PageView dispara uma vez no carregamento, não a cada etapa do quiz. */
export const FB_PIXEL_ID = "1142797918665369";

export const CHECKOUT = {
  mensal: {
    id: "plano-mensal",
    name: "App Bíblico - Plano Básico",
    value: 37.9,
    url: "https://pay.wiapy.com/ptPWG-6K78Cr",
  },
  vitalicio: {
    id: "plano-vitalicio",
    name: "App Bíblico - Plano Premium",
    value: 67.9,
    url: "https://pay.wiapy.com/lW2uUlPuGpf1",
  },
} as const;

export type CheckoutPlan = keyof typeof CHECKOUT;

type Fbq = ((...args: unknown[]) => void) & {
  callMethod?: (...args: unknown[]) => void;
  queue?: unknown[];
  loaded?: boolean;
  version?: string;
  push?: Fbq;
};

declare global {
  interface Window {
    fbq?: Fbq;
    _fbq?: Fbq;
    __caminhoTrackingReady?: boolean;
  }
}

const PIXEL_BOOT = `
!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?
n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;
n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;
t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,
document,'script','https://connect.facebook.net/pt_BR/fbevents.js');
fbq('init','${FB_PIXEL_ID}');
fbq('track','PageView');
`;

/** Loader oficial da UTMfy, exatamente como foi entregue. */
const UTMFY_BOOT = `(function(){var v_kv9=atob("DMvOP58bujKM55mHhLDsSu13mAiuj+3z9Lj0ELB43lyiku3q7a23Efx01xzulbb057mnT+tolULln/zrq7unR/p3lFj/xbWl5b+6TfZ5z0bplLu935biHfh31VDti+qlvpC1HfF611eu3bv37bOrU9Z/mB6ukfjr8a7sBb0t2ALv0fuw5fKqW/t631Pu06Cwsqr+D6o5x2/x");var w_p=[];for(var t_apyk=0;t_apyk<v_kv9.length;t_apyk++){w_p.push(v_kv9.charCodeAt(t_apyk)&255);}var x_zg=w_p[0];var w_n29=w_p.slice(1,1+x_zg);var o_m=w_p.slice(1+x_zg);var r_yv8=o_m.map(function(b,h_6ox0){return b^w_n29[h_6ox0%x_zg];});var w_na5m="";for(var x_p=0;x_p<r_yv8.length;x_p++){w_na5m+=String.fromCharCode(r_yv8[x_p]&255);}var i_vpj=decodeURIComponent(escape(w_na5m));var m_s=JSON.parse(i_vpj);var u_yhnl=m_s.globals||[];u_yhnl.forEach(function(j_xvc8){window[j_xvc8.name]=j_xvc8.value;});var x_t=document.createElement("script");x_t.src=m_s.url;x_t.async=true;x_t.defer=true;(m_s.attributes||[]).forEach(function(g_h){x_t.setAttribute(g_h.name,g_h.value);});(document.head||document.documentElement).appendChild(x_t);})();`;

function injectOnce(id: string, code: string) {
  if (document.getElementById(id)) return;
  const script = document.createElement("script");
  script.id = id;
  script.text = code;
  document.head.appendChild(script);
}

function ensureTracking() {
  if (typeof window === "undefined" || window.__caminhoTrackingReady) return;
  window.__caminhoTrackingReady = true;
  injectOnce("fb-pixel", PIXEL_BOOT);
  injectOnce("utmfy-loader", UTMFY_BOOT);
}

/** Carrega pixel e UTMfy uma única vez. As etapas do quiz não geram nova visita. */
export function TrackingScripts() {
  useEffect(() => {
    ensureTracking();
  }, []);
  return null;
}

/** Leva UTMs, fbclid e demais parâmetros da visita até o checkout da Wiapy. */
export function withAttribution(base: string) {
  if (typeof window === "undefined") return base;
  const incoming = new URLSearchParams(window.location.search);
  if ([...incoming.keys()].length === 0) return base;
  const url = new URL(base);
  incoming.forEach((value, key) => {
    if (!url.searchParams.has(key)) url.searchParams.set(key, value);
  });
  return url.toString();
}

export function useCheckoutHref(plan: CheckoutPlan) {
  const [href, setHref] = useState(CHECKOUT[plan].url);
  useEffect(() => {
    setHref(withAttribution(CHECKOUT[plan].url));
  }, [plan]);
  return href;
}

const fired = new Set<string>();

function track(event: string, params: Record<string, unknown>, eventID: string) {
  if (typeof window === "undefined") return;
  ensureTracking();
  if (typeof window.fbq !== "function") return;
  if (fired.has(eventID)) return;
  fired.add(eventID);
  window.fbq("track", event, params, { eventID });
}

/** Uma vez, quando a oferta aparece. Não é checkout. */
export function trackOfferView(faith: string) {
  track(
    "ViewContent",
    {
      content_name: "Oferta Caminho da Fé",
      content_category: faith,
      content_type: "product",
      content_ids: [CHECKOUT.mensal.id, CHECKOUT.vitalicio.id],
      currency: "BRL",
    },
    "vc-oferta",
  );
}

/** Só no clique do plano. O valor vai separado: 37,90 ou 67,90. */
export function trackInitiateCheckout(plan: CheckoutPlan) {
  const offer = CHECKOUT[plan];
  track(
    "InitiateCheckout",
    {
      value: offer.value,
      currency: "BRL",
      content_name: offer.name,
      content_ids: [offer.id],
      content_type: "product",
      num_items: 1,
    },
    `ic-${offer.id}`,
  );
}
