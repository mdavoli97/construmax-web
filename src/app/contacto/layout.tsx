import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Contacto",
  description:
    "Teléfono, WhatsApp y dirección de ConstruMax en José Mármol 615, Montevideo. Consultas de stock y presupuestos.",
  alternates: {
    canonical: "https://www.construmax.com.uy/contacto",
  },
  openGraph: {
    title: "Contacto | ConstruMax",
    description:
      "Teléfono, WhatsApp y dirección de ConstruMax en José Mármol 615, Montevideo.",
    url: "https://www.construmax.com.uy/contacto",
  },
};

export default function ContactoLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
