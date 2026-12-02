import { unstable_cache } from "next/cache";
import { getBanners } from "@/lib/banners";
import { getFeaturedProductIds } from "@/lib/featured-products";
import { productService } from "@/lib/services";
import { getSiteSettings } from "@/lib/site-settings";

export const getCachedSiteSettings = unstable_cache(
  () => getSiteSettings(),
  ["site-settings"],
  { revalidate: 60, tags: ["site-settings"] }
);

export const getHomeData = unstable_cache(
  async () => {
    const [settings, banners, featuredIds] = await Promise.all([
      getSiteSettings(),
      getBanners(),
      getFeaturedProductIds(),
    ]);
    const featuredProducts = await productService.getByIds(featuredIds);
    return { settings, banners, featuredProducts };
  },
  ["home-page"],
  { revalidate: 60, tags: ["home-page"] }
);
