import { useState } from "react";
import { useListOrders, useUpdateOrder, getListOrdersQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { ShoppingCart, Pencil } from "lucide-react";

const statusOptions = [
  { value: "pending", label: "قيد الانتظار" },
  { value: "processing", label: "قيد المعالجة" },
  { value: "completed", label: "مكتمل" },
  { value: "failed", label: "فشل" },
  { value: "cancelled", label: "ملغي" },
];

const statusVariant: Record<string, "default" | "secondary" | "destructive" | "outline"> = {
  pending: "secondary", processing: "default", completed: "default", failed: "destructive", cancelled: "outline"
};

export default function AdminOrders() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState<string | undefined>(undefined);
  const [updateDialog, setUpdateDialog] = useState<any | null>(null);
  const [newStatus, setNewStatus] = useState("");

  const { data: ordersData, isLoading } = useListOrders(
    { page, limit: 20, status: statusFilter },
    { query: { queryKey: getListOrdersQueryKey({ page, limit: 20, status: statusFilter }) } }
  );

  const update = useUpdateOrder({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListOrdersQueryKey() });
        setUpdateDialog(null);
        toast({ title: "تم تحديث الطلب" });
      },
    },
  });

  const orders = (ordersData as any)?.orders ?? [];
  const meta = (ordersData as any)?.meta;

  return (
    <div className="container mx-auto px-4 py-6 max-w-5xl" dir="rtl">
      <h1 className="text-2xl font-bold mb-6">إدارة الطلبات</h1>

      <div className="flex gap-3 mb-4 flex-wrap">
        <Button variant={statusFilter === undefined ? "default" : "outline"} size="sm" onClick={() => { setStatusFilter(undefined); setPage(1); }}>الكل</Button>
        {statusOptions.map(opt => (
          <Button key={opt.value} variant={statusFilter === opt.value ? "default" : "outline"} size="sm" onClick={() => { setStatusFilter(opt.value); setPage(1); }}>{opt.label}</Button>
        ))}
      </div>

      {isLoading ? (
        <div className="space-y-3">{Array(5).fill(0).map((_, i) => <Skeleton key={i} className="h-20" />)}</div>
      ) : orders.length === 0 ? (
        <div className="text-center py-12 text-muted-foreground"><ShoppingCart className="h-10 w-10 mx-auto mb-3 opacity-30" /><p>لا توجد طلبات</p></div>
      ) : (
        <Card>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-secondary/50 border-b border-border">
                  <tr>
                    <th className="text-right p-3 font-medium text-muted-foreground">#</th>
                    <th className="text-right p-3 font-medium text-muted-foreground">المستخدم</th>
                    <th className="text-right p-3 font-medium text-muted-foreground hidden md:table-cell">الخدمة</th>
                    <th className="text-right p-3 font-medium text-muted-foreground">المبلغ</th>
                    <th className="text-right p-3 font-medium text-muted-foreground">الحالة</th>
                    <th className="text-right p-3 font-medium text-muted-foreground">تعديل</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {orders.map((o: any) => (
                    <tr key={o.id} className="hover:bg-secondary/30" data-testid={`row-order-${o.id}`}>
                      <td className="p-3 font-mono text-xs text-muted-foreground">{o.id}</td>
                      <td className="p-3">
                        <div className="text-sm font-medium">{o.userName ?? `User #${o.userId}`}</div>
                        <div className="text-xs text-muted-foreground">{o.targetId}</div>
                      </td>
                      <td className="p-3 hidden md:table-cell text-xs text-muted-foreground max-w-32 truncate">{o.serviceName}</td>
                      <td className="p-3 font-bold text-primary">{o.totalPrice?.toFixed(2)} ر.س</td>
                      <td className="p-3"><Badge variant={statusVariant[o.status] ?? "secondary"} className="text-xs">{statusOptions.find(s => s.value === o.status)?.label ?? o.status}</Badge></td>
                      <td className="p-3">
                        <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => { setUpdateDialog(o); setNewStatus(o.status); }} data-testid={`btn-update-${o.id}`}>
                          <Pencil className="h-3 w-3" />
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      )}

      {meta && meta.totalPages > 1 && (
        <div className="flex justify-center gap-2 mt-4">
          <Button variant="outline" size="sm" disabled={page === 1} onClick={() => setPage(p => p - 1)}>السابق</Button>
          <span className="flex items-center text-sm px-3">{page} / {meta.totalPages}</span>
          <Button variant="outline" size="sm" disabled={page === meta.totalPages} onClick={() => setPage(p => p + 1)}>التالي</Button>
        </div>
      )}

      <Dialog open={!!updateDialog} onOpenChange={() => setUpdateDialog(null)}>
        <DialogContent dir="rtl">
          <DialogHeader><DialogTitle>تحديث حالة طلب #{updateDialog?.id}</DialogTitle></DialogHeader>
          <div className="space-y-4 mt-2">
            <Select value={newStatus} onValueChange={setNewStatus}>
              <SelectTrigger data-testid="select-status">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {statusOptions.map(opt => <SelectItem key={opt.value} value={opt.value}>{opt.label}</SelectItem>)}
              </SelectContent>
            </Select>
            <Button className="w-full" disabled={update.isPending} onClick={() => updateDialog && update.mutate({ id: updateDialog.id, data: { status: newStatus as any } })} data-testid="btn-confirm-update">
              تحديث
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
