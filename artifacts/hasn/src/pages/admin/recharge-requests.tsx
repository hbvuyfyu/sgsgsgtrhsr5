import { useState } from "react";
import { useListRechargeRequests, useUpdateRechargeRequest, getListRechargeRequestsQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { CheckCircle, XCircle, Eye } from "lucide-react";

export default function AdminRechargeRequests() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [statusFilter, setStatusFilter] = useState<string | undefined>("pending");
  const [page, setPage] = useState(1);
  const [viewDialog, setViewDialog] = useState<any | null>(null);
  const [finalAmount, setFinalAmount] = useState("");
  const [adminNote, setAdminNote] = useState("");

  const { data: reqData, isLoading } = useListRechargeRequests(
    { status: statusFilter, page, limit: 20 },
    { query: { queryKey: getListRechargeRequestsQueryKey({ status: statusFilter, page, limit: 20 }) } }
  );

  const invalidate = () => queryClient.invalidateQueries({ queryKey: getListRechargeRequestsQueryKey() });

  const update = useUpdateRechargeRequest({
    mutation: {
      onSuccess: () => {
        invalidate();
        setViewDialog(null);
        toast({ title: "تم التحديث" });
      },
    },
  });

  const requests = (reqData as any)?.requests ?? [];
  const meta = (reqData as any)?.meta;

  const handleAction = (id: number, status: "approved" | "rejected") => {
    update.mutate({
      id,
      data: {
        status,
        finalAmount: status === "approved" && finalAmount ? parseFloat(finalAmount) : undefined,
        adminNote: adminNote || undefined,
      },
    });
  };

  return (
    <div className="container mx-auto px-4 py-6 max-w-5xl" dir="rtl">
      <h1 className="text-2xl font-bold mb-6">طلبات الشحن</h1>

      <div className="flex gap-2 mb-4 flex-wrap">
        {[{ value: "pending", label: "معلق" }, { value: "approved", label: "موافق" }, { value: "rejected", label: "مرفوض" }, { value: undefined, label: "الكل" }].map(opt => (
          <Button key={String(opt.value)} variant={statusFilter === opt.value ? "default" : "outline"} size="sm" onClick={() => { setStatusFilter(opt.value); setPage(1); }}>
            {opt.label}
          </Button>
        ))}
      </div>

      {isLoading ? (
        <div className="space-y-3">{Array(5).fill(0).map((_, i) => <Skeleton key={i} className="h-20" />)}</div>
      ) : requests.length === 0 ? (
        <div className="text-center py-12 text-muted-foreground">لا توجد طلبات</div>
      ) : (
        <Card>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-secondary/50 border-b border-border">
                  <tr>
                    <th className="text-right p-3 font-medium text-muted-foreground">#</th>
                    <th className="text-right p-3 font-medium text-muted-foreground">المستخدم</th>
                    <th className="text-right p-3 font-medium text-muted-foreground">المبلغ</th>
                    <th className="text-right p-3 font-medium text-muted-foreground hidden md:table-cell">طريقة الدفع</th>
                    <th className="text-right p-3 font-medium text-muted-foreground">الحالة</th>
                    <th className="text-right p-3 font-medium text-muted-foreground">إجراءات</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {requests.map((r: any) => (
                    <tr key={r.id} data-testid={`row-recharge-${r.id}`}>
                      <td className="p-3 text-xs text-muted-foreground font-mono">{r.id}</td>
                      <td className="p-3">
                        <div className="font-medium text-sm">{r.userName ?? `User #${r.userId}`}</div>
                        <div className="text-xs text-muted-foreground" dir="ltr">{r.userPhone}</div>
                      </td>
                      <td className="p-3 font-bold text-primary">{r.amount?.toFixed(2)} ر.س</td>
                      <td className="p-3 hidden md:table-cell text-xs text-muted-foreground">{r.paymentMethodName}</td>
                      <td className="p-3">
                        <Badge variant={r.status === "approved" ? "default" : r.status === "rejected" ? "destructive" : "secondary"} className="text-xs">
                          {r.status === "approved" ? "موافق" : r.status === "rejected" ? "مرفوض" : "معلق"}
                        </Badge>
                      </td>
                      <td className="p-3">
                        <div className="flex gap-1">
                          <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => { setViewDialog(r); setFinalAmount(String(r.amount)); setAdminNote(""); }} data-testid={`btn-view-${r.id}`}>
                            <Eye className="h-4 w-4" />
                          </Button>
                          {r.status === "pending" && (
                            <>
                              <Button variant="ghost" size="icon" className="h-7 w-7 text-green-600" onClick={() => { setViewDialog(r); setFinalAmount(String(r.amount)); setAdminNote(""); }} data-testid={`btn-approve-${r.id}`}>
                                <CheckCircle className="h-4 w-4" />
                              </Button>
                              <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive" onClick={() => { update.mutate({ id: r.id, data: { status: "rejected" } }); }} data-testid={`btn-reject-${r.id}`}>
                                <XCircle className="h-4 w-4" />
                              </Button>
                            </>
                          )}
                        </div>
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

      <Dialog open={!!viewDialog} onOpenChange={() => setViewDialog(null)}>
        <DialogContent dir="rtl" className="max-w-md">
          <DialogHeader>
            <DialogTitle>طلب شحن #{viewDialog?.id}</DialogTitle>
          </DialogHeader>
          {viewDialog && (
            <div className="space-y-4 mt-2">
              <div className="grid grid-cols-2 gap-3 text-sm">
                <div><p className="text-xs text-muted-foreground">المستخدم</p><p className="font-medium">{viewDialog.userName}</p></div>
                <div><p className="text-xs text-muted-foreground">الهاتف</p><p dir="ltr">{viewDialog.userPhone}</p></div>
                <div><p className="text-xs text-muted-foreground">المبلغ</p><p className="font-bold text-primary">{viewDialog.amount?.toFixed(2)} ر.س</p></div>
                <div><p className="text-xs text-muted-foreground">طريقة الدفع</p><p>{viewDialog.paymentMethodName}</p></div>
                {viewDialog.transactionRef && <div className="col-span-2"><p className="text-xs text-muted-foreground">رقم العملية</p><p dir="ltr" className="font-mono text-xs">{viewDialog.transactionRef}</p></div>}
              </div>
              {viewDialog.proofImageUrl && (
                <div>
                  <p className="text-xs text-muted-foreground mb-1">صورة الإثبات</p>
                  <img src={viewDialog.proofImageUrl} alt="proof" className="w-full rounded-lg max-h-48 object-contain border" />
                </div>
              )}
              {viewDialog.status === "pending" && (
                <>
                  <div className="space-y-2">
                    <Label>المبلغ النهائي (ر.س)</Label>
                    <Input type="number" value={finalAmount} onChange={(e) => setFinalAmount(e.target.value)} min="0" step="0.01" data-testid="input-final-amount" />
                  </div>
                  <div className="space-y-2">
                    <Label>ملاحظة للمستخدم (اختياري)</Label>
                    <Input value={adminNote} onChange={(e) => setAdminNote(e.target.value)} data-testid="input-admin-note" />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <Button className="bg-green-600 hover:bg-green-700" disabled={update.isPending} onClick={() => handleAction(viewDialog.id, "approved")} data-testid="btn-approve">
                      <CheckCircle className="h-4 w-4 ml-2" />موافقة
                    </Button>
                    <Button variant="destructive" disabled={update.isPending} onClick={() => handleAction(viewDialog.id, "rejected")} data-testid="btn-reject">
                      <XCircle className="h-4 w-4 ml-2" />رفض
                    </Button>
                  </div>
                </>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
