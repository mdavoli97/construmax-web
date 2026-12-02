import { Metadata } from "next";
import Link from "next/link";
import type { ComponentType, SVGProps } from "react";
import {
  ArrowLeftIcon,
  ArrowTrendingUpIcon,
  BuildingStorefrontIcon,
  ClipboardDocumentListIcon,
  CreditCardIcon,
  EnvelopeIcon,
  PhoneIcon,
  QueueListIcon,
  ShoppingBagIcon,
  ShoppingCartIcon,
} from "@heroicons/react/24/outline";

export const metadata: Metadata = {
  title: "Desarrollo comercial para empresas",
  description:
    "Catálogo, compras, pagos y pedidos para empresas que quieren vender más, profesionalizar su presencia y ordenar su operación.",
  alternates: {
    canonical: "https://www.construmax.com.uy/about",
  },
  openGraph: {
    title: "Desarrollo comercial para empresas | ConstruMax",
    description:
      "Catálogo, compras, pagos y pedidos para empresas que quieren vender más, profesionalizar su presencia y ordenar su operación.",
    url: "https://www.construmax.com.uy/about",
  },
};

type Icon = ComponentType<SVGProps<SVGSVGElement>>;

const solutions: { icon: Icon; title: string; description: string }[] = [
  {
    icon: ShoppingBagIcon,
    title: "Catálogo y gestión de productos",
    description:
      "La empresa publica su oferta, actualiza precios y ordena categorías. El cliente ve un catálogo vigente, sin tener que pedirlo por mensaje.",
  },
  {
    icon: ShoppingCartIcon,
    title: "Carrito y proceso de compra",
    description:
      "El cliente elige, confirma sus datos y deja el pedido armado. La venta no depende de coordinar todo por chat.",
  },
  {
    icon: CreditCardIcon,
    title: "Integración de medios de pago",
    description:
      "El cobro forma parte de la compra. Menos idas y vueltas para cerrar una venta que ya estaba decidida.",
  },
  {
    icon: ClipboardDocumentListIcon,
    title: "Administración de pedidos y ventas",
    description:
      "Cada pedido queda registrado. El negocio sigue el estado, atiende al cliente y tiene un control de lo vendido.",
  },
];

const benefits: { icon: Icon; title: string; description: string }[] = [
  {
    icon: ArrowTrendingUpIcon,
    title: "Vender más",
    description:
      "La tienda sigue abierta cuando el local cierra. Quien busca un producto puede verlo, elegirlo y encargarlo en el momento.",
  },
  {
    icon: BuildingStorefrontIcon,
    title: "Una presencia digital profesional",
    description:
      "La empresa se muestra con catálogo, precios y un camino de compra claro, lista para recibir al cliente.",
  },
  {
    icon: QueueListIcon,
    title: "Una operación más ordenada",
    description:
      "Pedidos, pagos y consultas dejan de repartirse en chats. Hay un circuito: entra la venta, se gestiona y queda el registro.",
  },
];

const whatsappHref = `https://wa.me/59898583191?text=${encodeURIComponent(
  "Hola Mauro, vi la tienda de ConstruMax y quiero consultar por un desarrollo similar para mi empresa."
)}`;

function WhatsAppIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <path
        fill="currentColor"
        d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.435 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"
      />
    </svg>
  );
}

export default function AboutPage() {
  return (
    <div className="min-h-screen bg-gray-50 py-8 sm:py-12">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="mb-8">
          <Link
            href="/"
            className="inline-flex items-center text-sm font-medium text-orange-600 hover:text-orange-700 transition-colors"
          >
            <ArrowLeftIcon className="h-4 w-4 mr-2" />
            Volver a la tienda
          </Link>
        </div>

        <header className="max-w-3xl">
          <p className="text-sm font-semibold uppercase tracking-wide text-orange-600">
            En uso en esta barraca
          </p>
          <h1 className="mt-2 text-3xl sm:text-4xl font-bold text-gray-900 leading-tight">
            Una plataforma comercial que ya está vendiendo
          </h1>
          <p className="mt-4 text-lg text-gray-600 leading-relaxed">
            El catálogo está publicado, el cliente compra y el negocio
            administra los pedidos. Esa misma base sirve a una empresa que
            quiera vender más, verse más profesional y ordenar su operación.
          </p>
        </header>

        <section className="mt-10" aria-labelledby="soluciones">
          <h2
            id="soluciones"
            className="text-xl sm:text-2xl font-bold text-gray-900"
          >
            Lo que esta tienda ya resuelve
          </h2>
          <ul className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-4">
            {solutions.map(({ icon: Icon, title, description }) => (
              <li
                key={title}
                className="bg-white rounded-xl border border-gray-100 p-5 sm:p-6 shadow-sm"
              >
                <span className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-orange-600 text-white">
                  <Icon className="h-5 w-5" />
                </span>
                <h3 className="mt-4 text-base font-semibold text-gray-900">
                  {title}
                </h3>
                <p className="mt-1.5 text-sm text-gray-600 leading-relaxed">
                  {description}
                </p>
              </li>
            ))}
          </ul>
        </section>

        <section className="mt-12" aria-labelledby="empresa">
          <h2
            id="empresa"
            className="text-xl sm:text-2xl font-bold text-gray-900"
          >
            Qué gana la empresa
          </h2>
          <ul className="mt-5 grid grid-cols-1 md:grid-cols-3 gap-4">
            {benefits.map(({ icon: Icon, title, description }) => (
              <li
                key={title}
                className="bg-white rounded-xl border border-gray-100 p-5 shadow-sm"
              >
                <Icon className="h-6 w-6 text-orange-600" />
                <h3 className="mt-3 text-base font-semibold text-gray-900">
                  {title}
                </h3>
                <p className="mt-1.5 text-sm text-gray-600 leading-relaxed">
                  {description}
                </p>
              </li>
            ))}
          </ul>
        </section>

        <p className="mt-10 text-sm text-gray-500">
          <span className="font-semibold text-gray-800">Mauro Davoli.</span>{" "}
          Plataformas comerciales para empresas que quieren vender online y
          ordenar su operación.
        </p>

        <section
          className="mt-6 rounded-2xl bg-gray-900 text-white px-6 py-8 sm:px-10 sm:py-10"
          aria-labelledby="cta"
        >
          <p className="text-sm font-semibold uppercase tracking-wide text-orange-400">
            El siguiente paso
          </p>
          <h2
            id="cta"
            className="mt-2 text-2xl sm:text-3xl font-bold leading-tight"
          >
            ¿Necesitás un desarrollo similar?
          </h2>
          <p className="mt-3 max-w-2xl text-gray-300 leading-relaxed">
            La prueba está en esta barraca. Si tu empresa necesita una tienda,
            un catálogo con pedidos o un circuito de venta a medida,
            conversemos sobre tu operación.
          </p>
          <div className="mt-6 flex flex-col sm:flex-row sm:flex-wrap gap-3">
            <a
              href={whatsappHref}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 bg-[#25D366] hover:bg-[#20bd5a] text-white px-5 py-3 rounded-xl font-semibold transition-colors"
            >
              <WhatsAppIcon className="h-5 w-5" />
              Consultar por WhatsApp
            </a>
            <a
              href="mailto:mdavoli97@gmail.com?subject=Consulta%20por%20un%20desarrollo%20comercial"
              className="inline-flex items-center justify-center gap-2 bg-orange-600 hover:bg-orange-700 text-white px-5 py-3 rounded-xl font-semibold transition-colors"
            >
              <EnvelopeIcon className="h-5 w-5" />
              Escribir por email
            </a>
            <a
              href="tel:+59898583191"
              className="inline-flex items-center justify-center gap-2 bg-white/10 hover:bg-white/15 text-white px-5 py-3 rounded-xl font-semibold transition-colors"
            >
              <PhoneIcon className="h-5 w-5" />
              Llamar
            </a>
            <a
              href="https://linkedin.com/in/mauro-davoli/"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 border border-white/20 hover:border-white/40 text-white px-5 py-3 rounded-xl font-semibold transition-colors"
            >
              LinkedIn
            </a>
          </div>
        </section>
      </div>
    </div>
  );
}
