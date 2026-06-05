import { useState } from "react";
import { useListUsers, useBanUser, useUnbanUser, useUpdateUser, useAdjustUserWallet, getListUsersQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/lib/auth";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { Search, Ban, CheckCircle, Wallet, Edit } from "lucide-react";

export default function AdminUsers() {
  const { user: me } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [adjustDialog, setAdjustDialog] = useState<{ userId: number; name: string } | null>(null);
  const [adjustAmount, setAdjustAmount] = useState("");
  const [adjustReason, setAdjustReason] = useState("");
  const [roleDialog, setRoleDialog] = useState<{ userId: number; name: string; currentRole: string } | null>(null);
  const [newRole, setNewRole] = useState("");

  const { data: usersData, isLoading } = useListUsers(
    { search: search || undefined, page, limit: 20 },
    { query: { queryKey: getListUsersQueryKey({ search: search || undefined, page, limit: 20 }) } }
  );

  const invalidate = () => queryClient.invalidateQueries({ queryKey: getListUsersQueryKey() });

  const ban = useBanUser({ mutation: { onSuccess: () => { invalidate(); toast({ title: "تم الحظر" }); } } });
  const unban = useUnbanUser({ mutation: { onSuccess: () => { invalidate(); toast({ title: "تم رفع الحظر" }); } } });
  const updateUser = useUpdateUser({ mutation: { onSuccess: () => { invalidate(); setRoleDialog(null); toast({ title: "تم التحديث" }); } } });
  const adjustWallet = useAdjustUserWallet({
    mutation: {
      onSuccess: () => {
        invalidate();
        setAdjustDialog(null);
        setAdjustAmount("");
        setAdjustReason("");
        toast({ title: "تم تعديل الرصيد" });
      },
    },
  });

  const users = (usersData as any)?.users ?? [];
  const meta = (usersData as any)?.meta;

  return (
    <div className="container mx-auto px-4 py-6 max-w-5xl" dir="rtl">
      <h1 className="text-2xl font-bold mb-6">إدارة المستخدمين</h1>

      <div className="relative mb-4">
        <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input placeholder="بحث بالاسم أو الهاتف..." value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} className="pr-10" data-testid="input-search" />
      </div>

      {isLoading ? (
        <div className="space-y-3">{Array(5).fill(0).map((_, i) => <Skeleton key={i} className="h-16" />)}</div>
      ) : (
        <Card>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-secondary/50 border-b border-border">
                  <tr>
                    <th className="text-right p-3 font-medium text-muted-foreground">المستخدم</th>
                    <th className="text-right p-3 font-medium text-muted-foreground hidden md:table-cell">الرصيد</th>
                    <th className="text-right p-3 font-medium text-muted-foreground">الدور</th>
                    <th className="text-right p-3 font-medium text-muted-foreground">الحالة</th>
                    <th className="text-right p-3 font-medium text-muted-foreground">إجراءات</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {users.map((u: any) => (
                    <tr key={u.id} className="hover:bg-secondary/30 transition-colors" data-testid={`row-user-${u.id}`}>
                      <td className="p-3">
                        <div className="font-medium text-foreground">{u.name}</div>
                        <div className="text-xs text-muted-foreground" dir="ltr">{u.phone}</div>
                      </td>
                      <td className="p-3 hidden md:table-cell">
                        <span className="font-medium">{Number(u.walletBalance ?? 0).toFixed(2)} ر.س</span>
                      </td>
                      <td className="p-3">
                        <Badge variant={u.role === "super_admin" ? "default" : u.role === "admin" ? "secondary" : "outline"} className="text-xs">
                          {u.role === "super_admin" ? "مدير عام" : u.role === "admin" ? "مدير" : "مستخدم"}
                        </Badge>
                      </td>
                      <td className="p-3">
                        <Badge variant={u.banned ? "destructive" : "default"} className="text-xs">
                          {u.banned ? "محظور" : "نشط"}
                        </Badge>
                      </td>
                      <td className="p-3">
                        <div className="flex gap-1 flex-wrap">
                          <Button
                            variant="ghost" size="icon" className="h-7 w-7"
                            onClick={() => { u.banned ? unban.mutate({ id: u.id }) : ban.mutate({ id: u.id }); }}
                            title={u.banned ? "رفع الحظر" : "حظر"}
                            data-testid={`btn-ban-${u.id}`}
                          >
                            {u.banned ? <CheckCircle className="h-4 w-4 text-green-600" /> : <Ban className="h-4 w-4 text-red-500" />}
                          </Button>
                          <Button
                            variant="ghost" size="icon" className="h-7 w-7"
                            onClick={() => { setAdjustDialog({ userId: u.id, name: u.name }); }}
                            title="تعديل الرصيد"
                            data-testid={`btn-wallet-${u.id}`}
                          >
                            <Wallet className="h-4 w-4 text-blue-500" />
                          </Button>
                          {me?.role === "super_admin" && (
                            <Button
                              variant="ghost" size="icon" className="h-7 w-7"
                              onClick={() => { setRoleDialog({ userId: u.id, name: u.name, currentRole: u.role }); setNewRole(u.role); }}
                              title="تغيير الدور"
                              data-testid={`btn-role-${u.id}`}
                            >
                              <Edit className="h-4 w-4 text-purple-500" />
                            </Button>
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

      {/* Adjust wallet dialog */}
      <Dialog open={!!adjustDialog} onOpenChange={() => setAdjustDialog(null)}>
        <DialogContent dir="rtl">
          <DialogHeader>
            <DialogTitle>تعديل رصيد {adjustDialog?.name}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 mt-2">
            <div className="space-y-2">
              <Label>المبلغ (سالب للخصم)</Label>
              <Input type="number" placeholder="مثال: 50 أو -20" value={adjustAmount} onChange={(e) => setAdjustAmount(e.target.value)} data-testid="input-adjust-amount" />
            </div>
            <div className="space-y-2">
              <Label>السبب</Label>
              <Input placeholder="سبب التعديل" value={adjustReason} onChange={(e) => setAdjustReason(e.target.value)} data-testid="input-adjust-reason" />
            </div>
            <Button className="w-full" disabled={adjustWallet.isPending} onClick={() => {
              if (!adjustDialog || !adjustAmount) return;
              adjustWallet.mutate({ id: adjustDialog.userId, data: { amount: parseFloat(adjustAmount), reason: adjustReason || "Admin adjustment" } });
            }} data-testid="btn-confirm-adjust">
              تأكيد التعديل
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Role dialog */}
      <Dialog open={!!roleDialog} onOpenChange={() => setRoleDialog(null)}>
        <DialogContent dir="rtl">
          <DialogHeader>
            <DialogTitle>تغيير دور {roleDialog?.name}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 mt-2">
            <Select value={newRole} onValueChange={setNewRole}>
              <SelectTrigger data-testid="select-role">
                <SelectValue placeholder="اختر الدور" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="user">مستخدم</SelectItem>
                <SelectItem value="admin">مدير</SelectItem>
                <SelectItem value="super_admin">مدير عام</SelectItem>
              </SelectContent>
            </Select>
            <Button className="w-full" disabled={updateUser.isPending} onClick={() => {
              if (!roleDialog) return;
              updateUser.mutate({ id: roleDialog.userId, data: { role: newRole as any } });
            }} data-testid="btn-confirm-role">
              حفظ
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
