"use client";

import Link from "next/link";
import {
  ChevronDown,
  MapPin,
  Phone,
  Mail,
  Clock,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { whatsappService } from "@/lib/whatsapp";
import { useSiteSettings } from "@/lib/use-site-settings";

export default function ContactanosMenu() {
  const settings = useSiteSettings();
  const whatsappUrl = whatsappService.generateWhatsAppURL(
    settings.whatsapp,
    encodeURIComponent("Hola ConstruMax, quisiera más información.")
  );

  return (
    <div className="relative flex h-full items-center group/contact">
      <Link
        href="/contacto"
        className={cn(
          "inline-flex h-full items-center gap-0.5 px-1.5 sm:px-3 text-sm font-medium leading-none text-gray-800",
          "hover:text-orange-600 transition-colors rounded-md"
        )}
      >
        Contáctanos
        <ChevronDown className="h-3.5 w-3.5 shrink-0 text-gray-400 group-hover/contact:text-orange-600 transition-colors" />
      </Link>

      <div
        className={cn(
          "fixed inset-x-4 top-16 z-50 pt-2 sm:absolute sm:inset-x-auto sm:right-0 sm:top-full sm:w-[340px]",
          "opacity-0 invisible translate-y-1 pointer-events-none",
          "group-hover/contact:opacity-100 group-hover/contact:visible group-hover/contact:translate-y-0 group-hover/contact:pointer-events-auto",
          "transition-all duration-200 ease-out"
        )}
      >
        <div className="w-full bg-white border border-gray-200 shadow-xl rounded-xl overflow-hidden">
          <div className="p-5 space-y-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-orange-600 mb-2">
                Sucursal
              </p>
              <div className="flex gap-3 text-sm text-gray-700">
                <MapPin className="h-4 w-4 text-orange-500 mt-0.5 shrink-0" />
                <div>
                  <p className="font-medium text-gray-900">ConstruMax</p>
                  <p>{settings.address}</p>
                </div>
              </div>
            </div>

            <div className="flex gap-3 text-sm text-gray-700">
              <Phone className="h-4 w-4 text-orange-500 mt-0.5 shrink-0" />
              <div className="space-y-0.5">
                <a
                  href={`tel:+${settings.whatsapp}`}
                  className="block font-medium hover:text-orange-600"
                >
                  {settings.phoneDisplay}
                </a>
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="block text-green-600 hover:text-green-700"
                >
                  WhatsApp
                </a>
              </div>
            </div>

            <div className="flex gap-3 text-sm text-gray-700">
              <Mail className="h-4 w-4 text-orange-500 mt-0.5 shrink-0" />
              <a
                href={`mailto:${settings.email}`}
                className="hover:text-orange-600 break-all"
              >
                {settings.email}
              </a>
            </div>

            <div className="flex gap-3 text-sm text-gray-700">
              <Clock className="h-4 w-4 text-orange-500 mt-0.5 shrink-0" />
              <div>
                <p>{settings.hoursWeekday}</p>
                <p>{settings.hoursSaturday}</p>
              </div>
            </div>
          </div>

          <div className="border-t border-gray-100 px-5 py-3 bg-gray-50">
            <Link
              href="/contacto"
              className="block text-center text-sm font-semibold text-[#9a3412] hover:text-orange-800"
            >
              Ver la página de contacto
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
