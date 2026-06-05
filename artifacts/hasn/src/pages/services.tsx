import { useState } from "react";
import { Link, useSearch } from "wouter";
import { useListServices, useListCategories, getListServicesQueryKey, getListCategoriesQueryKey } from "@workspace/api-client-react";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { Search, ShoppingCart } from "lucide-react";

export default function ServicesPage() {
  const search = useSearch();
  const params = new URLSearchParams(search);
  const initCat = params.get("categoryId") ? Number(params.get("categoryId")) : undefined;

  const [searchTerm, setSearchTerm] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<number | undefined>(initCat);
  const [page, setPage] = useState(1);

  const { data: servicesData, isLoading: servicesLoading } = useListServices(
    { active: true, categoryId: selectedCategory, search: searchTerm || undefined, page, limit: 24 },
    { query: { queryKey: getListServicesQueryKey({ active: true, categoryId: selectedCategory, search: searchTerm || undefined, page, limit: 24 }) } }
  );

  const { data: catsData } = useListCategories(
    { active: true },
    { query: { queryKey: getListCategoriesQueryKey({ active: true }) } }
  );

  const services = (servicesData as any)?.services ?? [];
  const meta = (servicesData as any)?.meta;
  const categories = Array.isArray(catsData) ? catsData.filter((c: any) => !c.parentId) : [];

  return (
    <div className="container mx-auto px-4 py-6 max-w-6xl" dir="rtl">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-foreground mb-4">الخدمات</h1>

        {/* Search */}
        <div className="relative mb-4">
          <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="ابحث عن خدمة..."
            value={searchTerm}
            onChange={(e) => { setSearchTerm(e.target.value); setPage(1); }}
            className="pr-10"
            data-testid="input-search"
          />
        </div>

        {/* Category filter */}
        <div className="flex flex-wrap gap-2">
          <Badge
            variant={selectedCategory === undefined ? "default" : "secondary"}
            className="cursor-pointer px-3 py-1.5 text-sm"
            onClick={() => { setSelectedCategory(undefined); setPage(1); }}
            data-testid="badge-category-all"
          >
            الكل
          </Badge>
          {categories.map((cat: any) => (
            <Badge
              key={cat.id}
              variant={selectedCategory === cat.id ? "default" : "secondary"}
              className="cursor-pointer px-3 py-1.5 text-sm"
              onClick={() => { setSelectedCategory(cat.id); setPage(1); }}
              data-testid={`badge-category-${cat.id}`}
            >
              {cat.name}
            </Badge>
          ))}
        </div>
      </div>

      {servicesLoading ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
          {Array(12).fill(0).map((_, i) => <Skeleton key={i} className="h-52 rounded-xl" />)}
        </div>
      ) : services.length === 0 ? (
        <div className="text-center py-16">
          <ShoppingCart className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
          <h3 className="text-lg font-semibold text-foreground mb-2">لا توجد خدمات</h3>
          <p className="text-muted-foreground text-sm">جرب تغيير التصنيف أو كلمة البحث</p>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
            {services.map((service: any) => (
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
                    <div className="flex items-center justify-between mt-auto pt-1">
                      <span className="text-primary font-bold text-sm">{service.price?.toFixed(2)} ر.س</span>
                      <div className="w-6 h-6 bg-primary/10 rounded-full flex items-center justify-center">
                        <ShoppingCart className="h-3 w-3 text-primary" />
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </Link>
            ))}
          </div>

          {meta && meta.totalPages > 1 && (
            <div className="flex justify-center gap-2 mt-8">
              <Button variant="outline" size="sm" disabled={page === 1} onClick={() => setPage((p) => p - 1)} data-testid="btn-prev-page">
                السابق
              </Button>
              <span className="flex items-center text-sm text-muted-foreground px-3">
                {page} / {meta.totalPages}
              </span>
              <Button variant="outline" size="sm" disabled={page === meta.totalPages} onClick={() => setPage((p) => p + 1)} data-testid="btn-next-page">
                التالي
              </Button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
