import { Link } from "wouter";
import { useGetAdminStats, getGetAdminStatsQueryKey } from "@workspace/api-client-react";
import { useAuth } from "@/lib/auth";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Users, ShoppingBag, Wallet, Package, Server, TrendingUp, ArrowLeft } from "lucide-react";

export default function AdminDashboard() {
  const { user } = useAuth();
  const { data: stats, isLoading } = useGetAdminStats({
    query: { queryKey: getGetAdminStatsQueryKey() },
  });

  const s = stats as any;

  const statCards = [
    { label: "إجمالي المستخدمين", value: s?.totalUsers, icon: Users, color: "text-blue-600", bg: "bg-blue-50" },
    { label: "إجمالي الطلبات", value: s?.totalOrders, icon: Package, color: "text-purple-600", bg: "bg-purple-50" },
    { label: "شحن معلق", value: s?.pendingRecharges, icon: Wallet, color: "text-yellow-600", bg: "bg-yellow-50" },
    { label: "الإيرادات", value: s?.totalRevenue?.toFixed(2) + " ر.س", icon: TrendingUp, color: "text-green-600", bg: "bg-green-50" },
    { label: "الخدمات النشطة", value: s?.activeServices, icon: ShoppingBag, color: "text-pink-600", bg: "bg-pink-50" },
    { label: "المزودون", value: s?.totalProviders, icon: Server, color: "text-indigo-600", bg: "bg-indigo-50" },
  ];

  const adminLinks = [
    { href: "/admin/users", label: "إدارة المستخدمين", icon: Users },
    { href: "/admin/services", label: "إدارة الخدمات", icon: ShoppingBag },
    { href: "/admin/providers", label: "إدارة المزودين", icon: Server },
    { href: "/admin/categories", label: "إدارة التصنيفات", icon: Package },
    { href: "/admin/orders", label: "إدارة الطلبات", icon: Package },
    { href: "/admin/recharge-requests", label: "طلبات الشحن", icon: Wallet, badge: s?.pendingRecharges },
    { href: "/admin/banners", label: "البانرات", icon: TrendingUp },
    { href: "/admin/payment-methods", label: "طرق الدفع", icon: Wallet },
    { href: "/admin/settings", label: "الإعدادات", icon: Server },
    ...(user?.role === "super_admin" ? [{ href: "/admin/audit-logs", label: "سجل التدقيق", icon: Users }] : []),
  ];

  return (
    <div className="container mx-auto px-4 py-6 max-w-5xl" dir="rtl">
      <h1 className="text-2xl font-bold text-foreground mb-6">لوحة الإدارة</h1>

      {/* Stats grid */}
      <div className="grid grid-cols-2 md:grid-cols-3 gap-4 mb-8">
        {statCards.map((stat, i) => {
          const Icon = stat.icon;
          return (
            <Card key={i} className="border-border">
              <CardContent className="p-4">
                {isLoading ? (
                  <Skeleton className="h-14" />
                ) : (
                  <div className="flex items-center gap-3">
                    <div className={`w-10 h-10 rounded-xl ${stat.bg} flex items-center justify-center shrink-0`}>
                      <Icon className={`h-5 w-5 ${stat.color}`} />
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground">{stat.label}</p>
                      <p className="text-xl font-bold text-foreground" data-testid={`stat-${i}`}>{stat.value ?? "-"}</p>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Admin links */}
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
        {adminLinks.map((link) => {
          const Icon = link.icon;
          return (
            <Link key={link.href} href={link.href}>
              <Card className="cursor-pointer hover:shadow-md hover:border-primary/30 transition-all">
                <CardContent className="p-4 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Icon className="h-5 w-5 text-primary shrink-0" />
                    <span className="text-sm font-medium text-foreground">{link.label}</span>
                  </div>
                  {link.badge ? <Badge variant="destructive" className="text-xs">{link.badge}</Badge> : <ArrowLeft className="h-4 w-4 text-muted-foreground" />}
                </CardContent>
              </Card>
            </Link>
          );
        })}
      </div>

      {/* Recent orders */}
      {!isLoading && s?.recentOrders?.length > 0 && (
        <div className="mt-8">
          <h2 className="text-lg font-semibold mb-4">آخر الطلبات</h2>
          <Card>
            <CardContent className="p-0">
              <div className="divide-y divide-border">
                {s.recentOrders.map((order: any) => (
                  <Link key={order.id} href={`/admin/orders`}>
                    <div className="flex items-center justify-between p-4 hover:bg-secondary/50 transition-colors cursor-pointer">
                      <div>
                        <p className="text-sm font-medium">طلب #{order.id}</p>
                        <p className="text-xs text-muted-foreground">{new Date(order.createdAt).toLocaleDateString("ar-SA")}</p>
                      </div>
                      <div className="flex items-center gap-2">
                        <Badge variant={order.status === "completed" ? "default" : order.status === "failed" ? "destructive" : "secondary"} className="text-xs">
                          {order.status}
                        </Badge>
                        <span className="text-primary font-bold text-sm">{order.totalPrice?.toFixed(2)} ر.س</span>
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
