import { Link, useLocation } from "wouter";
import { useGetOrder, getGetOrderQueryKey } from "@workspace/api-client-react";
import { useAuth } from "@/lib/auth";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { ArrowRight, ShoppingCart, Package } from "lucide-react";

const statusMap: Record<string, { label: string; color: string }> = {
  pending: { label: "قيد الانتظار", color: "text-yellow-600 bg-yellow-50" },
  processing: { label: "قيد المعالجة", color: "text-blue-600 bg-blue-50" },
  completed: { label: "مكتمل", color: "text-green-600 bg-green-50" },
  failed: { label: "فشل", color: "text-red-600 bg-red-50" },
  cancelled: { label: "ملغي", color: "text-gray-600 bg-gray-50" },
};

interface OrderDetailProps {
  params: { id: string };
}

export default function OrderDetailPage({ params }: OrderDetailProps) {
  const id = parseInt(params.id, 10);
  const { user } = useAuth();
  const [, setLocation] = useLocation();

  if (!user) {
    setLocation("/login");
    return null;
  }

  const { data: order, isLoading } = useGetOrder(id, {
    query: { enabled: !!id, queryKey: getGetOrderQueryKey(id) },
  });

  if (isLoading) {
    return (
      <div className="container mx-auto px-4 py-6 max-w-xl" dir="rtl">
        <Skeleton className="h-8 w-32 mb-4" />
        <Skeleton className="h-48 rounded-xl mb-4" />
        <Skeleton className="h-32 rounded-xl" />
      </div>
    );
  }

  if (!order) {
    return (
      <div className="container mx-auto px-4 py-16 text-center" dir="rtl">
        <h2 className="text-xl font-bold mb-2">الطلب غير موجود</h2>
        <Link href="/orders">
          <Button variant="outline" className="mt-2">العودة للطلبات</Button>
        </Link>
      </div>
    );
  }

  const o = order as any;
  const status = statusMap[o.status] ?? { label: o.status, color: "text-gray-600 bg-gray-50" };

  return (
    <div className="container mx-auto px-4 py-6 max-w-xl" dir="rtl">
      <Link href="/orders">
        <button className="flex items-center gap-1 text-muted-foreground hover:text-foreground mb-6 text-sm">
          <ArrowRight className="h-4 w-4" />
          طلباتي
        </button>
      </Link>

      <h1 className="text-xl font-bold text-foreground mb-6 flex items-center gap-2">
        <Package className="h-5 w-5 text-primary" />
        طلب #{o.id}
      </h1>

      {/* Status banner */}
      <div className={`p-4 rounded-xl mb-4 ${status.color}`}>
        <div className="text-lg font-bold">{status.label}</div>
        <p className="text-sm opacity-80 mt-1">
          {o.status === "completed" ? "تم تنفيذ طلبك بنجاح" :
           o.status === "processing" ? "طلبك قيد المعالجة من المزود" :
           o.status === "failed" ? "حدث خطأ أثناء تنفيذ الطلب" :
           "طلبك في انتظار المعالجة"}
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">تفاصيل الطلب</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {o.serviceName && (
            <div className="flex items-center gap-3">
              {o.serviceImageUrl ? (
                <img src={o.serviceImageUrl} alt="" className="w-12 h-12 rounded-lg object-cover" />
              ) : (
                <div className="w-12 h-12 bg-secondary rounded-lg flex items-center justify-center">
                  <ShoppingCart className="h-5 w-5 text-muted-foreground" />
                </div>
              )}
              <div>
                <p className="font-semibold text-foreground">{o.serviceName}</p>
                <p className="text-xs text-muted-foreground">الخدمة</p>
              </div>
            </div>
          )}

          <Separator />

          <div className="grid grid-cols-2 gap-3 text-sm">
            <div>
              <p className="text-muted-foreground text-xs mb-0.5">المعرف المستهدف</p>
              <p className="font-medium" dir="ltr">{o.targetId || "-"}</p>
            </div>
            <div>
              <p className="text-muted-foreground text-xs mb-0.5">الكمية</p>
              <p className="font-medium">{o.quantity}</p>
            </div>
            <div>
              <p className="text-muted-foreground text-xs mb-0.5">سعر الوحدة</p>
              <p className="font-medium text-primary">{o.unitPrice?.toFixed(2)} ر.س</p>
            </div>
            <div>
              <p className="text-muted-foreground text-xs mb-0.5">المجموع</p>
              <p className="font-bold text-lg text-primary">{o.totalPrice?.toFixed(2)} ر.س</p>
            </div>
          </div>

          <Separator />

          <div className="grid grid-cols-2 gap-3 text-sm">
            {o.providerOrderId && (
              <div>
                <p className="text-muted-foreground text-xs mb-0.5">رقم الطلب لدى المزود</p>
                <p className="font-mono text-xs">{o.providerOrderId}</p>
              </div>
            )}
            <div>
              <p className="text-muted-foreground text-xs mb-0.5">تاريخ الطلب</p>
              <p>{new Date(o.createdAt).toLocaleDateString("ar-SA", { year: "numeric", month: "long", day: "numeric", hour: "2-digit", minute: "2-digit" })}</p>
            </div>
          </div>

          {o.notes && (
            <div>
              <p className="text-muted-foreground text-xs mb-0.5">ملاحظات</p>
              <p className="text-sm">{o.notes}</p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
