import { useState, useEffect } from "react";
import { Link } from "wouter";
import { useListBanners, useListCategories, useListFeaturedServices, getListBannersQueryKey, getListCategoriesQueryKey, getListFeaturedServicesQueryKey } from "@workspace/api-client-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { ShoppingCart, Star, ChevronLeft, ChevronRight } from "lucide-react";

function BannerSlider() {
  const { data: bannersData } = useListBanners(
    { active: true },
    { query: { queryKey: getListBannersQueryKey({ active: true }) } }
  );
  const banners = Array.isArray(bannersData) ? bannersData : [];
  const [current, setCurrent] = useState(0);

  useEffect(() => {
    if (banners.length === 0) return;
    const timer = setInterval(() => {
      setCurrent((c) => (c + 1) % banners.length);
    }, (banners[current]?.durationMs ?? 4000));
    return () => clearInterval(timer);
  }, [banners, current]);

  if (banners.length === 0) {
    return (
      <div className="relative w-full h-48 sm:h-64 md:h-80 bg-gradient-to-br from-primary/10 to-primary/5 rounded-2xl flex items-center justify-center overflow-hidden">
        <div className="text-center">
          <h2 className="text-2xl md:text-4xl font-black text-primary mb-2">HASN</h2>
          <p className="text-muted-foreground text-sm md:text-base">منصة الخدمات الرقمية الموثوقة</p>
          <Link href="/services">
            <Button className="mt-4" data-testid="btn-hero-cta">تصفح الخدمات</Button>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="relative w-full h-48 sm:h-64 md:h-80 rounded-2xl overflow-hidden shadow-lg">
      {banners.map((banner, i) => (
        <div
          key={banner.id}
          className={`absolute inset-0 transition-opacity duration-700 ${i === current ? "opacity-100" : "opacity-0"}`}
          data-testid={`banner-slide-${banner.id}`}
        >
          {banner.imageUrl ? (
            <img src={banner.imageUrl} alt={banner.title} className="w-full h-full object-cover" />
          ) : (
            <div className="w-full h-full bg-gradient-to-br from-primary/20 to-primary/5 flex items-center justify-center">
              <span className="text-3xl font-black text-primary">{banner.title}</span>
            </div>
          )}
          {banner.linkUrl && (
            <a href={banner.linkUrl} className="absolute inset-0" aria-label={banner.title} />
          )}
        </div>
      ))}
      {banners.length > 1 && (
        <>
          <button
            onClick={() => setCurrent((c) => (c - 1 + banners.length) % banners.length)}
            className="absolute right-3 top-1/2 -translate-y-1/2 w-8 h-8 bg-white/80 rounded-full flex items-center justify-center shadow hover:bg-white transition-colors"
            data-testid="btn-banner-prev"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
          <button
            onClick={() => setCurrent((c) => (c + 1) % banners.length)}
            className="absolute left-3 top-1/2 -translate-y-1/2 w-8 h-8 bg-white/80 rounded-full flex items-center justify-center shadow hover:bg-white transition-colors"
            data-testid="btn-banner-next"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex gap-1.5">
            {banners.map((_, i) => (
              <button
                key={i}
                onClick={() => setCurrent(i)}
                className={`w-2 h-2 rounded-full transition-colors ${i === current ? "bg-white" : "bg-white/50"}`}
              />
            ))}
          </div>
        </>
      )}
    </div>
  );
}

function CategoriesSection() {
  const { data: cats, isLoading } = useListCategories(
    { active: true },
    { query: { queryKey: getListCategoriesQueryKey({ active: true }) } }
  );
  const categories = Array.isArray(cats) ? cats.filter((c: any) => !c.parentId) : [];

  if (isLoading) {
    return (
      <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-3">
        {Array(6).fill(0).map((_, i) => <Skeleton key={i} className="h-20 rounded-xl" />)}
      </div>
    );
  }

  if (categories.length === 0) return null;

  return (
    <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-3">
      {categories.map((cat: any) => (
        <Link key={cat.id} href={`/services?categoryId=${cat.id}`} data-testid={`card-category-${cat.id}`}>
          <Card className="cursor-pointer hover:shadow-md hover:border-primary/30 transition-all group">
            <CardContent className="p-3 text-center">
              {cat.imageUrl ? (
                <img src={cat.imageUrl} alt={cat.name} className="w-10 h-10 object-cover rounded-lg mx-auto mb-2" />
              ) : (
                <div className="w-10 h-10 bg-primary/10 rounded-lg mx-auto mb-2 flex items-center justify-center">
                  <span className="text-primary text-xs font-bold">{cat.name.slice(0, 2)}</span>
                </div>
              )}
              <span className="text-xs font-medium text-foreground line-clamp-2">{cat.name}</span>
            </CardContent>
          </Card>
        </Link>
      ))}
    </div>
  );
}

function FeaturedServices() {
  const { data: services, isLoading } = useListFeaturedServices({
    query: { queryKey: getListFeaturedServicesQueryKey() },
  });
  const serviceList = Array.isArray(services) ? services : [];

  if (isLoading) {
    return (
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
        {Array(8).fill(0).map((_, i) => <Skeleton key={i} className="h-52 rounded-xl" />)}
      </div>
    );
  }

  if (serviceList.length === 0) {
    return (
      <div className="text-center py-8 text-muted-foreground">
        <p>لا توجد خدمات مميزة حالياً</p>
        <Link href="/services">
          <Button variant="outline" className="mt-3">تصفح جميع الخدمات</Button>
        </Link>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
      {serviceList.map((service: any) => (
        <Link key={service.id} href={`/services/${service.id}`} data-testid={`card-service-${service.id}`}>
          <Card className="cursor-pointer hover:shadow-md hover:border-primary/30 transition-all h-full group">
            <div className="aspect-square overflow-hidden rounded-t-lg">
              {service.imageUrl ? (
                <img src={service.imageUrl} alt={service.name} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
              ) : (
                <div className="w-full h-full bg-gradient-to-br from-primary/10 to-primary/5 flex items-center justify-center">
                  <ShoppingCart className="h-8 w-8 text-primary/40" />
                </div>
              )}
            </div>
            <CardContent className="p-3">
              <h3 className="font-semibold text-sm text-foreground line-clamp-2 mb-1">{service.name}</h3>
              {service.categoryName && (
                <Badge variant="secondary" className="text-xs mb-2">{service.categoryName}</Badge>
              )}
              <div className="flex items-center justify-between mt-auto">
                <span className="text-primary font-bold text-sm">{service.price?.toFixed(2)} ر.س</span>
                <Star className="h-3 w-3 text-yellow-500 fill-yellow-500" />
              </div>
            </CardContent>
          </Card>
        </Link>
      ))}
    </div>
  );
}

export default function HomePage() {
  return (
    <div className="container mx-auto px-4 py-6 space-y-10 max-w-6xl" dir="rtl">
      <BannerSlider />

      <section>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-bold text-foreground">التصنيفات</h2>
          <Link href="/services" className="text-sm text-primary hover:underline">
            عرض الكل
          </Link>
        </div>
        <CategoriesSection />
      </section>

      <section>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-bold text-foreground">الخدمات المميزة</h2>
          <Link href="/services" className="text-sm text-primary hover:underline" data-testid="link-all-services">
            عرض الكل
          </Link>
        </div>
        <FeaturedServices />
      </section>

      <section className="bg-gradient-to-r from-primary/5 to-primary/10 rounded-2xl p-8 text-center">
        <h2 className="text-2xl font-bold text-foreground mb-2">هل تحتاج مساعدة؟</h2>
        <p className="text-muted-foreground mb-4">فريق الدعم متاح على مدار الساعة</p>
        <a href="https://wa.me/0997821765" target="_blank" rel="noopener noreferrer">
          <Button className="bg-green-500 hover:bg-green-600 text-white" data-testid="btn-whatsapp-support">
            تواصل عبر واتساب
          </Button>
        </a>
      </section>
    </div>
  );
}
