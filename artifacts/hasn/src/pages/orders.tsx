import { useState } from "react";
import { Link, useLocation } from "wouter";
import { useListOrders, getListOrdersQueryKey } from "@workspace/api-client-react";
import { useAuth } from "@/lib/auth";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { ClipboardList, ShoppingCart, ChevronLeft } from "lucide-react";

const statusMap: Record<string, { label: string; variant: "default" | "secondary" | "destructive" | "outline" }> = {
  pending: { label: "قيد الانتظار", variant: "secondary" },
  processing: { label: "قيد المعالجة", variant: "default" },
  completed: { label: "مكتمل", variant: "default" },
  failed: { label: "فشل", variant: "destructive" },
  cancelled: { label: "ملغي", variant: "outline" },
};

export default function OrdersPage() {
  const { user } = useAuth();
  const [, setLocation] = useLocation();
  const [page, setPage] = useState(1);

  if (!user) {
    setLocation("/login");
    return null;
  }

  const { data: ordersData, isLoading } = useListOrders(
    { page, limit: 20 },
    { query: { queryKey: getListOrdersQueryKey({ page, limit: 20 }) } }
  );

  const orders = (ordersData as any)?.orders ?? [];
  const meta = (ordersData as any)?.meta;

  return (
    <div className="container mx-auto px-4 py-6 max-w-2xl" dir="rtl">
      <h1 className="text-2xl font-bold text-foreground mb-6 flex items-center gap-2">
        <ClipboardList className="h-6 w-6 text-primary" />
        طلباتي
      </h1>

      {isLoading ? (
        <div className="space-y-3">
          {Array(5).fill(0).map((_, i) => <Skeleton key={i} className="h-20 rounded-xl" />)}
        </div>
      ) : orders.length === 0 ? (
        <div className="text-center py-16">
          <ShoppingCart className="h-12 w-12 text-muted-foreground mx-auto mb-4 opacity-40" />
          <h3 className="text-lg font-semibold text-foreground mb-2">لا توجد طلبات</h3>
          <p className="text-muted-foreground text-sm mb-4">ابدأ بطلب خدمة من متجرنا</p>
          <Link href="/services">
            <Button>تصفح الخدمات</Button>
          </Link>
        </div>
      ) : (
        <>
          <div className="space-y-3">
            {orders.map((order: any) => {
              const status = statusMap[order.status] ?? { label: order.status, variant: "secondary" as const };
              return (
                <Link key={order.id} href={`/orders/${order.id}`} data-testid={`card-order-${order.id}`}>
                  <Card className="cursor-pointer hover:shadow-md hover:border-primary/30 transition-all">
                    <CardContent className="p-4">
                      <div className="flex items-center justify-between gap-4">
                        <div className="flex items-center gap-3 min-w-0">
                          {order.serviceImageUrl ? (
                            <img src={order.serviceImageUrl} alt="" className="w-12 h-12 rounded-lg object-cover shrink-0" />
                          ) : (
                            <div className="w-12 h-12 bg-secondary rounded-lg flex items-center justify-center shrink-0">
                              <ShoppingCart className="h-5 w-5 text-muted-foreground" />
                            </div>
                          )}
                          <div className="min-w-0">
                            <p className="font-semibold text-sm text-foreground truncate">{order.serviceName ?? `طلب #${order.id}`}</p>
                            <p className="text-xs text-muted-foreground">
                              {new Date(order.createdAt).toLocaleDateString("ar-SA")}
                            </p>
                            {order.targetId && (
                              <p className="text-xs text-muted-foreground truncate">ID: {order.targetId}</p>
                            )}
                          </div>
                        </div>
                        <div className="flex flex-col items-end gap-1.5 shrink-0">
                          <Badge variant={status.variant} className="text-xs">{status.label}</Badge>
                          <span className="text-primary font-bold text-sm">{order.totalPrice?.toFixed(2)} ر.س</span>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </Link>
              );
            })}
          </div>

          {meta && meta.totalPages > 1 && (
            <div className="flex justify-center gap-2 mt-6">
              <Button variant="outline" size="sm" disabled={page === 1} onClick={() => setPage((p) => p - 1)}>السابق</Button>
              <span className="flex items-center text-sm text-muted-foreground px-3">{page} / {meta.totalPages}</span>
              <Button variant="outline" size="sm" disabled={page === meta.totalPages} onClick={() => setPage((p) => p + 1)}>التالي</Button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
