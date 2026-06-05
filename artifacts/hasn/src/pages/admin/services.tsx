import { useState } from "react";
import { useListServices, useCreateService, useUpdateService, useDeleteService, useListCategories, useListProviders, getListServicesQueryKey, getListCategoriesQueryKey, getListProvidersQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/lib/auth";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { Plus, Pencil, Trash2, Loader2, Upload } from "lucide-react";

interface ServiceForm {
  name: string; description: string; price: string; categoryId: string;
  providerId: string; imageUrl: string; active: boolean; featured: boolean;
}

const emptyForm: ServiceForm = { name: "", description: "", price: "", categoryId: "", providerId: "", imageUrl: "", active: true, featured: false };

export default function AdminServices() {
  const { user: me } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [dialog, setDialog] = useState<{ mode: "create" | "edit"; id?: number } | null>(null);
  const [form, setForm] = useState<ServiceForm>(emptyForm);
  const [uploading, setUploading] = useState(false);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);

  const { data: svcData, isLoading } = useListServices(
    { search: search || undefined, page, limit: 20 },
    { query: { queryKey: getListServicesQueryKey({ search: search || undefined, page, limit: 20 }) } }
  );
  const { data: cats } = useListCategories({}, { query: { queryKey: getListCategoriesQueryKey() } });
  const { data: provs } = useListProviders({ query: { queryKey: getListProvidersQueryKey() } });

  const invalidate = () => queryClient.invalidateQueries({ queryKey: getListServicesQueryKey() });

  const create = useCreateService({ mutation: { onSuccess: () => { invalidate(); setDialog(null); toast({ title: "تم إنشاء الخدمة" }); } } });
  const update = useUpdateService({ mutation: { onSuccess: () => { invalidate(); setDialog(null); toast({ title: "تم التحديث" }); } } });
  const del = useDeleteService({ mutation: { onSuccess: () => { invalidate(); toast({ title: "تم الحذف" }); } } });

  const services = (svcData as any)?.services ?? [];
  const meta = (svcData as any)?.meta;
  const categories = Array.isArray(cats) ? cats : [];
  const providers = Array.isArray(provs) ? provs : [];

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("folder", "services");
      const tok = localStorage.getItem("hasn_token");
      const res = await fetch("/api/uploads/image", { method: "POST", headers: tok ? { Authorization: `Bearer ${tok}` } : {}, body: fd });
      if (!res.ok) throw new Error();
      const data = await res.json();
      setForm(f => ({ ...f, imageUrl: data.url }));
      toast({ title: "تم رفع الصورة" });
    } catch {
      toast({ title: "فشل رفع الصورة", variant: "destructive" });
    } finally { setUploading(false); }
  };

  const openCreate = () => { setForm(emptyForm); setDialog({ mode: "create" }); };
  const openEdit = (s: any) => {
    setForm({ name: s.name, description: s.description ?? "", price: String(s.price), categoryId: s.categoryId ? String(s.categoryId) : "", providerId: s.providerId ? String(s.providerId) : "", imageUrl: s.imageUrl ?? "", active: s.active, featured: s.featured });
    setDialog({ mode: "edit", id: s.id });
  };

  const handleSubmit = () => {
    const payload = { name: form.name, description: form.description || undefined, price: parseFloat(form.price), categoryId: form.categoryId ? parseInt(form.categoryId) : undefined, providerId: form.providerId ? parseInt(form.providerId) : undefined, imageUrl: form.imageUrl || undefined, active: form.active, featured: form.featured };
    if (dialog?.mode === "create") create.mutate({ data: payload });
    else if (dialog?.id) update.mutate({ id: dialog.id, data: payload });
  };

  const isPending = create.isPending || update.isPending;

  return (
    <div className="container mx-auto px-4 py-6 max-w-5xl" dir="rtl">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold">إدارة الخدمات</h1>
        <Button onClick={openCreate} data-testid="btn-create-service">
          <Plus className="h-4 w-4 ml-2" />
          إضافة خدمة
        </Button>
      </div>

      <Input placeholder="بحث..." value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} className="mb-4" />

      {isLoading ? (
        <div className="grid grid-cols-2 md:grid-cols-3 gap-4">{Array(6).fill(0).map((_, i) => <Skeleton key={i} className="h-40" />)}</div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {services.map((s: any) => (
            <Card key={s.id} className="overflow-hidden" data-testid={`card-service-${s.id}`}>
              <div className="h-32 bg-secondary overflow-hidden">
                {s.imageUrl ? <img src={s.imageUrl} alt={s.name} className="w-full h-full object-cover" /> :
                  <div className="w-full h-full flex items-center justify-center text-muted-foreground text-xs">لا توجد صورة</div>}
              </div>
              <CardContent className="p-3">
                <div className="flex justify-between items-start gap-2 mb-2">
                  <p className="font-semibold text-sm line-clamp-2">{s.name}</p>
                  <span className="text-primary font-bold text-sm shrink-0">{s.price?.toFixed(2)} ر.س</span>
                </div>
                <div className="flex gap-1 flex-wrap mb-3">
                  <Badge variant={s.active ? "default" : "secondary"} className="text-xs">{s.active ? "نشط" : "غير نشط"}</Badge>
                  {s.featured && <Badge variant="outline" className="text-xs text-yellow-600 border-yellow-300">مميز</Badge>}
                </div>
                <div className="flex gap-2">
                  <Button variant="outline" size="sm" className="flex-1" onClick={() => openEdit(s)} data-testid={`btn-edit-${s.id}`}>
                    <Pencil className="h-3 w-3 ml-1" />تعديل
                  </Button>
                  <Button variant="ghost" size="sm" className="text-destructive hover:text-destructive" onClick={() => del.mutate({ id: s.id })} data-testid={`btn-del-${s.id}`}>
                    <Trash2 className="h-3 w-3" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {meta && meta.totalPages > 1 && (
        <div className="flex justify-center gap-2 mt-4">
          <Button variant="outline" size="sm" disabled={page === 1} onClick={() => setPage(p => p - 1)}>السابق</Button>
          <span className="flex items-center text-sm px-3">{page} / {meta.totalPages}</span>
          <Button variant="outline" size="sm" disabled={page === meta.totalPages} onClick={() => setPage(p => p + 1)}>التالي</Button>
        </div>
      )}

      <Dialog open={!!dialog} onOpenChange={() => setDialog(null)}>
        <DialogContent dir="rtl" className="max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{dialog?.mode === "create" ? "إضافة خدمة جديدة" : "تعديل الخدمة"}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 mt-2">
            <div className="space-y-2">
              <Label>اسم الخدمة</Label>
              <Input value={form.name} onChange={(e) => setForm(f => ({ ...f, name: e.target.value }))} data-testid="input-name" />
            </div>
            <div className="space-y-2">
              <Label>الوصف</Label>
              <Textarea value={form.description} onChange={(e) => setForm(f => ({ ...f, description: e.target.value }))} rows={3} />
            </div>
            {(dialog?.mode === "create" || me?.role === "super_admin") && (
              <div className="space-y-2">
                <Label>السعر (ر.س)</Label>
                <Input type="number" min="0" step="0.01" value={form.price} onChange={(e) => setForm(f => ({ ...f, price: e.target.value }))} data-testid="input-price" />
              </div>
            )}
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label>التصنيف</Label>
                <Select value={form.categoryId || "none"} onValueChange={(v) => setForm(f => ({ ...f, categoryId: v === "none" ? "" : v }))}>
                  <SelectTrigger><SelectValue placeholder="اختر..." /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">بدون تصنيف</SelectItem>
                    {categories.map((c: any) => <SelectItem key={c.id} value={String(c.id)}>{c.name}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>المزود</Label>
                <Select value={form.providerId || "none"} onValueChange={(v) => setForm(f => ({ ...f, providerId: v === "none" ? "" : v }))}>
                  <SelectTrigger><SelectValue placeholder="اختر..." /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">بدون مزود</SelectItem>
                    {providers.map((p: any) => <SelectItem key={p.id} value={String(p.id)}>{p.name}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="space-y-2">
              <Label>صورة الخدمة</Label>
              <div className="flex items-center gap-3">
                <label className="cursor-pointer flex items-center gap-2 px-3 py-2 border border-dashed rounded-lg text-sm text-muted-foreground hover:border-primary/40">
                  {uploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
                  {uploading ? "جاري الرفع..." : "رفع صورة"}
                  <input type="file" accept="image/*" className="hidden" onChange={handleImageUpload} />
                </label>
                {form.imageUrl && <img src={form.imageUrl} alt="preview" className="h-12 w-12 object-cover rounded-lg border" />}
              </div>
            </div>
            <div className="flex gap-6">
              <div className="flex items-center gap-2">
                <Switch id="active" checked={form.active} onCheckedChange={(v) => setForm(f => ({ ...f, active: v }))} />
                <Label htmlFor="active">نشط</Label>
              </div>
              <div className="flex items-center gap-2">
                <Switch id="featured" checked={form.featured} onCheckedChange={(v) => setForm(f => ({ ...f, featured: v }))} />
                <Label htmlFor="featured">مميز</Label>
              </div>
            </div>
            <Button className="w-full" onClick={handleSubmit} disabled={isPending || !form.name || !form.price} data-testid="btn-save">
              {isPending ? <Loader2 className="h-4 w-4 animate-spin ml-2" /> : null}
              حفظ
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
