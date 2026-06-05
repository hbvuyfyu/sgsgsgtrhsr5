import { useState } from "react";
import { useListProviders, useCreateProvider, useUpdateProvider, useDeleteProvider, useSyncProvider, getListProvidersQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { Plus, Pencil, Trash2, RefreshCw, Loader2 } from "lucide-react";

interface ProviderForm { name: string; apiUrl: string; apiKey: string; description: string; active: boolean; }
const emptyForm: ProviderForm = { name: "", apiUrl: "", apiKey: "", description: "", active: true };

export default function AdminProviders() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [dialog, setDialog] = useState<{ mode: "create" | "edit"; id?: number } | null>(null);
  const [form, setForm] = useState<ProviderForm>(emptyForm);
  const [syncingId, setSyncingId] = useState<number | null>(null);

  const { data: providersData, isLoading } = useListProviders({ query: { queryKey: getListProvidersQueryKey() } });
  const providers = Array.isArray(providersData) ? providersData : [];

  const invalidate = () => queryClient.invalidateQueries({ queryKey: getListProvidersQueryKey() });
  const create = useCreateProvider({ mutation: { onSuccess: () => { invalidate(); setDialog(null); toast({ title: "تم إنشاء المزود" }); } } });
  const update = useUpdateProvider({ mutation: { onSuccess: () => { invalidate(); setDialog(null); toast({ title: "تم التحديث" }); } } });
  const del = useDeleteProvider({ mutation: { onSuccess: () => { invalidate(); toast({ title: "تم الحذف" }); } } });
  const sync = useSyncProvider({
    mutation: {
      onSuccess: (res: any) => {
        setSyncingId(null);
        toast({ title: "تمت المزامنة", description: `تمت مزامنة ${res.synced} خدمة` });
      },
      onError: () => setSyncingId(null),
    },
  });

  const openCreate = () => { setForm(emptyForm); setDialog({ mode: "create" }); };
  const openEdit = (p: any) => { setForm({ name: p.name, apiUrl: p.apiUrl, apiKey: "", description: p.description ?? "", active: p.active }); setDialog({ mode: "edit", id: p.id }); };

  const handleSubmit = () => {
    if (dialog?.mode === "create") create.mutate({ data: form });
    else if (dialog?.id) update.mutate({ id: dialog.id, data: { name: form.name, description: form.description, active: form.active, ...(form.apiKey ? { apiKey: form.apiKey } : {}) } });
  };

  const handleSync = (id: number) => { setSyncingId(id); sync.mutate({ id }); };

  return (
    <div className="container mx-auto px-4 py-6 max-w-4xl" dir="rtl">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold">إدارة المزودين</h1>
        <Button onClick={openCreate} data-testid="btn-create-provider">
          <Plus className="h-4 w-4 ml-2" />إضافة مزود
        </Button>
      </div>

      {isLoading ? (
        <div className="space-y-3">{Array(3).fill(0).map((_, i) => <Skeleton key={i} className="h-24" />)}</div>
      ) : providers.length === 0 ? (
        <div className="text-center py-12 text-muted-foreground">
          <p>لا يوجد مزودون بعد</p>
          <Button onClick={openCreate} className="mt-3" variant="outline">إضافة أول مزود</Button>
        </div>
      ) : (
        <div className="space-y-3">
          {providers.map((p: any) => (
            <Card key={p.id} data-testid={`card-provider-${p.id}`}>
              <CardContent className="p-4">
                <div className="flex items-center justify-between gap-4">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <h3 className="font-semibold text-foreground">{p.name}</h3>
                      <Badge variant={p.active ? "default" : "secondary"} className="text-xs">{p.active ? "نشط" : "غير نشط"}</Badge>
                    </div>
                    <p className="text-xs text-muted-foreground" dir="ltr">{p.apiUrl}</p>
                    <p className="text-xs text-muted-foreground mt-0.5">{p.servicesCount ?? 0} خدمة</p>
                  </div>
                  <div className="flex gap-2 shrink-0">
                    <Button variant="outline" size="sm" onClick={() => handleSync(p.id)} disabled={syncingId === p.id} data-testid={`btn-sync-${p.id}`}>
                      {syncingId === p.id ? <Loader2 className="h-3 w-3 animate-spin" /> : <RefreshCw className="h-3 w-3" />}
                      <span className="mr-1 hidden sm:inline">مزامنة</span>
                    </Button>
                    <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => openEdit(p)}><Pencil className="h-4 w-4" /></Button>
                    <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" onClick={() => del.mutate({ id: p.id })}><Trash2 className="h-4 w-4" /></Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <Dialog open={!!dialog} onOpenChange={() => setDialog(null)}>
        <DialogContent dir="rtl" className="max-w-md">
          <DialogHeader>
            <DialogTitle>{dialog?.mode === "create" ? "إضافة مزود" : "تعديل المزود"}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 mt-2">
            {[
              { label: "الاسم", key: "name" as const, type: "text" },
              { label: "رابط API", key: "apiUrl" as const, type: "url" },
              { label: "مفتاح API", key: "apiKey" as const, type: "password" },
              { label: "الوصف", key: "description" as const, type: "text" },
            ].map(f => (
              <div key={f.key} className="space-y-2">
                <Label>{f.label}{dialog?.mode === "edit" && f.key === "apiKey" ? " (اتركه فارغاً إذا لا تريد التغيير)" : ""}</Label>
                <Input type={f.type} dir={f.key === "apiUrl" || f.key === "apiKey" ? "ltr" : "rtl"} value={form[f.key]} onChange={(e) => setForm(prev => ({ ...prev, [f.key]: e.target.value }))} />
              </div>
            ))}
            <div className="flex items-center gap-2">
              <Switch checked={form.active} onCheckedChange={(v) => setForm(f => ({ ...f, active: v }))} />
              <Label>نشط</Label>
            </div>
            <Button className="w-full" onClick={handleSubmit} disabled={create.isPending || update.isPending || !form.name || !form.apiUrl} data-testid="btn-save">
              {(create.isPending || update.isPending) ? <Loader2 className="h-4 w-4 animate-spin ml-2" /> : null}
              حفظ
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
