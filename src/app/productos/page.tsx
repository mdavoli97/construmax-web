import { Metadata } from "next";
import { productService, categoryService } from "@/lib/services";
import AllProductsClient from "./AllProductsClient";
import StructuredData from "@/components/StructuredData";
import Breadcrumbs from "@/components/Breadcrumbs";
import { productListSchema, breadcrumbSchema } from "@/lib/schemas";

// Forzar revalidación en cada request
export const revalidate = 0;

export const metadata: Metadata = {
  title: "Catálogo de materiales",
  description:
    "Cemento, hierros, herramientas y materiales de construcción en Uruguay. Mirá precios y hacé tu pedido en ConstruMax.",
  keywords: [
    "catálogo construcción Uruguay",
    "productos construcción completo",
    "materiales construcción variedad",
    "portland hierros herramientas",
    "electricidad plomería construcción",
    "materiales obra completos",
  ],
  openGraph: {
    title: "Catálogo de materiales | ConstruMax",
    description:
      "Cemento, hierros, herramientas y materiales de construcción en Uruguay. Precios y pedidos online.",
    url: "https://www.construmax.com.uy/productos",
    images: [
      {
        url: "/og-productos.jpg",
        width: 1200,
        height: 630,
        alt: "Catálogo de Productos - ConstruMax",
      },
    ],
  },
  twitter: {
    title: "Catálogo de materiales",
    description:
      "Cemento, hierros, herramientas y materiales de construcción en Uruguay.",
  },
  alternates: {
    canonical: "https://www.construmax.com.uy/productos",
  },
};

export default async function ProductosPage() {
  const [products, categories] = await Promise.all([
    productService.getAll(),
    categoryService.getAll(),
  ]);

  const breadcrumbs = [
    { name: "Inicio", url: "https://www.construmax.com.uy" },
    { name: "Productos", url: "https://www.construmax.com.uy/productos" },
  ];

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Structured Data */}
      <StructuredData
        data={[productListSchema(products), breadcrumbSchema(breadcrumbs)]}
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
        {/* Breadcrumbs */}
        <Breadcrumbs
          items={[
            { name: "Inicio", href: "/" },
            { name: "Productos", href: "/productos", current: true },
          ]}
        />

        {/* Header */}
        <div className="mb-6 sm:mb-8">
          <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 mb-2">
            Catálogo de materiales
          </h1>
          <p className="text-gray-600 text-sm sm:text-base">
            Encuentra todo lo que necesitas para tu proyecto de construcción
          </p>
        </div>

        {/* All Subcategories */}
        <AllProductsClient products={products} categories={categories} />
      </div>
    </div>
  );
}
