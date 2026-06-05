import { useState } from "react";
import { useLocation } from "wouter";
import { useGetService, useCreateOrder, getGetServiceQueryKey, getListOrdersQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/lib/auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { ShoppingCart, Loader2, ArrowRight, Wallet } from "lucide-react";

interface ServiceDetailProps {
  params: { id: string };
}

export default function ServiceDetailPage({ params }: ServiceDetailProps) {
  const id = parseInt(params.id, 10);
  const { user } = useAuth();
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [targetId, setTargetId] = useState("");
  const [quantity, setQuantity] = useState(1);

  const { data: service, isLoading } = useGetService(id, {
    query: { enabled: !!id, queryKey: getGetServiceQueryKey(id) },
  });

  const createOrder = useCreateOrder({
    mutation: {
      onSuccess: (order: any) => {
        queryClient.invalidateQueries({ queryKey: getListOrdersQueryKey() });
        toast({ title: "تم إنشاء الطلب", description: `طلبك #${order.id} قيد المعالجة` });
        setLocation(`/orders/${order.id}`);
      },
      onError: (err: any) => {
        const msg = err?.data?.error || "حدث خطأ أثناء إنشاء الطلب";
        toast({ title: "فشل الطلب", description: msg, variant: "destructive" });
      },
    },
  });

  const handleOrder = () => {
    if (!user) {
      setLocation("/login");
      return;
    }
    if (!targetId.trim()) {
      toast({ title: "خطأ", description: "يرجى إدخال معرف الحساب", variant: "destructive" });
      return;
    }
    createOrder.mutate({ data: { serviceId: id, quantity, targetId } });
  };

  if (isLoading) {
    return (
      <div className="container mx-auto px-4 py-6 max-w-2xl" dir="rtl">
        <Skeleton className="h-64 rounded-xl mb-6" />
        <Skeleton className="h-8 w-48 mb-3" />
        <Skeleton className="h-20 mb-6" />
        <Skeleton className="h-48 rounded-xl" />
      </div>
    );
  }

  if (!service) {
    return (
      <div className="container mx-auto px-4 py-16 text-center" dir="rtl">
        <h2 className="text-xl font-bold mb-2">الخدمة غير موجودة</h2>
        <Button variant="outline" onClick={() => setLocation("/services")}>
          <ArrowRight className="h-4 w-4 ml-2" />
          العودة للخدمات
        </Button>
      </div>
    );
  }

  const svc = service as any;
  const total = (svc.price * quantity).toFixed(2);

  return (
    <div className="container mx-auto px-4 py-6 max-w-2xl" dir="rtl">
      <button onClick={() => setLocation("/services")} className="flex items-center gap-2 text-muted-foreground hover:text-foreground mb-6 text-sm">
        <ArrowRight className="h-4 w-4" />
        العودة للخدمات
      </button>

      <div className="grid md:grid-cols-2 gap-6">
        {/* Service info */}
        <div>
          <div className="aspect-square rounded-xl overflow-hidden bg-gradient-to-br from-primary/10 to-primary/5 mb-4">
            {svc.imageUrl ? (
              <img src={svc.imageUrl} alt={svc.name} className="w-full h-full object-cover" />
            ) : (
              <div className="w-full h-full flex items-center justify-center">
                <ShoppingCart className="h-16 w-16 text-primary/30" />
              </div>
            )}
          </div>

          <h1 className="text-xl font-bold text-foreground mb-2">{svc.name}</h1>
          {svc.categoryName && <Badge variant="secondary" className="mb-3">{svc.categoryName}</Badge>}
          {svc.description && <p className="text-sm text-muted-foreground leading-relaxed">{svc.description}</p>}

          <div className="mt-4 p-4 bg-secondary rounded-xl">
            <div className="flex justify-between items-center">
              <span className="text-sm text-muted-foreground">سعر الوحدة</span>
              <span className="font-bold text-primary text-lg">{svc.price?.toFixed(2)} ر.س</span>
            </div>
          </div>
        </div>

        {/* Order form */}
        <div>
          <Card className="shadow-sm">
            <CardHeader>
              <CardTitle className="text-base">تفاصيل الطلب</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="targetId">معرف الحساب / رابط</Label>
                <Input
                  id="targetId"
                  placeholder="أدخل معرف حسابك في اللعبة"
                  value={targetId}
                  onChange={(e) => setTargetId(e.target.value)}
                  data-testid="input-target-id"
                />
                <p className="text-xs text-muted-foreground">مثال: Player ID أو اسم المستخدم</p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="quantity">الكمية</Label>
                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    className="h-9 w-9"
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    data-testid="btn-qty-minus"
                  >-</Button>
                  <Input
                    id="quantity"
                    type="number"
                    min={1}
                    value={quantity}
                    onChange={(e) => setQuantity(Math.max(1, parseInt(e.target.value) || 1))}
                    className="text-center w-20"
                    data-testid="input-quantity"
                  />
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    className="h-9 w-9"
                    onClick={() => setQuantity((q) => q + 1)}
                    data-testid="btn-qty-plus"
                  >+</Button>
                </div>
              </div>

              <div className="p-3 bg-primary/5 rounded-lg flex justify-between items-center">
                <span className="text-sm font-medium text-foreground">المجموع</span>
                <span className="text-primary font-bold text-lg">{total} ر.س</span>
              </div>

              {user && (
                <div className="flex justify-between items-center text-sm text-muted-foreground">
                  <span className="flex items-center gap-1"><Wallet className="h-4 w-4" /> رصيدك</span>
                  <span className="font-medium text-foreground">{user.walletBalance?.toFixed(2)} ر.س</span>
                </div>
              )}

              <Button
                className="w-full"
                onClick={handleOrder}
                disabled={createOrder.isPending}
                data-testid="btn-place-order"
              >
                {createOrder.isPending ? (
                  <><Loader2 className="h-4 w-4 animate-spin ml-2" />جاري الطلب...</>
                ) : user ? (
                  <><ShoppingCart className="h-4 w-4 ml-2" />اطلب الآن</>
                ) : (
                  "سجل دخولك للطلب"
                )}
              </Button>

              {!user && (
                <p className="text-xs text-center text-muted-foreground">
                  يجب تسجيل الدخول لإتمام الطلب
                </p>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
