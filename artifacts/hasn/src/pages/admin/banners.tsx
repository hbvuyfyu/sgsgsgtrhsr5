import { useState } from "react";
import { useListBanners, useCreateBanner, useUpdateBanner, useDeleteBanner, getListBannersQueryKey } from "@workspace/api-client-react";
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
import { Plus, Pencil, Trash2, Loader2, Upload } from "lucide-react";

interface BannerForm { title: string; imageUrl: string; linkUrl: string; active: boolean; sortOrder: string; durationMs: string; }
const emptyForm: BannerForm = { title: "", imageUrl: "", linkUrl: "", active: true, sortOrder: "0", durationMs: "4000" };

export default function AdminBanners() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [dialog, setDialog] = useState<{ mode: "create" | "edit"; id?: number } | null>(null);
  const [form, setForm] = useState<BannerForm>(emptyForm);
  const [uploading, setUploading] = useState(false);

  const { data: bannersData, isLoading } = useListBanners({}, { query: { queryKey: getListBannersQueryKey() } });
  const banners = Array.isArray(bannersData) ? bannersData : [];

  const invalidate = () => queryClient.invalidateQueries({ queryKey: getListBannersQueryKey() });
  const create = useCreateBanner({ mutation: { onSuccess: () => { invalidate(); setDialog(null); toast({ title: "تم الإنشاء" }); } } });
  const update = useUpdateBanner({ mutation: { onSuccess: () => { invalidate(); setDialog(null); toast({ title: "تم التحديث" }); } } });
  const del = useDeleteBanner({ mutation: { onSuccess: () => { invalidate(); toast({ title: "تم الحذف" }); } } });

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("folder", "banners");
      const tok = localStorage.getItem("hasn_token");
      const res = await fetch("/api/uploads/image", { method: "POST", headers: tok ? { Authorization: `Bearer ${tok}` } : {}, body: fd });
      if (!res.ok) throw new Error();
      const data = await res.json();
      setForm(f => ({ ...f, imageUrl: data.url }));
      toast({ title: "تم رفع الصورة" });
    } catch { toast({ title: "فشل رفع الصورة", variant: "destructive" }); }
    finally { setUploading(false); }
  };

  const openCreate = () => { setForm(emptyForm); setDialog({ mode: "create" }); };
  const openEdit = (b: any) => { setForm({ title: b.title, imageUrl: b.imageUrl ?? "", linkUrl: b.linkUrl ?? "", active: b.active, sortOrder: String(b.sortOrder), durationMs: String(b.durationMs) }); setDialog({ mode: "edit", id: b.id }); };

  const handleSubmit = () => {
    const payload = { title: form.title, imageUrl: form.imageUrl, linkUrl: form.linkUrl || undefined, active: form.active, sortOrder: parseInt(form.sortOrder) || 0, durationMs: parseInt(form.durationMs) || 4000 };
    if (dialog?.mode === "create") create.mutate({ data: payload });
    else if (dialog?.id) update.mutate({ id: dialog.id, data: payload });
  };

  return (
    <div className="container mx-auto px-4 py-6 max-w-4xl" dir="rtl">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold">إدارة البانرات</h1>
        <Button onClick={openCreate}><Plus className="h-4 w-4 ml-2" />إضافة بانر</Button>
      </div>

      {isLoading ? (
        <div className="space-y-3">{Array(3).fill(0).map((_, i) => <Skeleton key={i} className="h-32" />)}</div>
      ) : banners.length === 0 ? (
        <div className="text-center py-12 text-muted-foreground"><p>لا توجد بانرات</p><Button onClick={openCreate} className="mt-3" variant="outline">إضافة أول بانر</Button></div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {banners.map((b: any) => (
            <Card key={b.id} className="overflow-hidden">
              <div className="h-36 overflow-hidden bg-secondary">
                {b.imageUrl ? <img src={b.imageUrl} alt={b.title} className="w-full h-full object-cover" /> : <div className="w-full h-full flex items-center justify-center text-muted-foreground text-sm">{b.title}</div>}
              </div>
              <CardContent className="p-3">
                <div className="flex items-center justify-between mb-2">
                  <h3 className="font-semibold text-sm">{b.title}</h3>
                  <Badge variant={b.active ? "default" : "secondary"} className="text-xs">{b.active ? "نشط" : "غير نشط"}</Badge>
                </div>
                <div className="flex gap-2">
                  <Button variant="outline" size="sm" className="flex-1" onClick={() => openEdit(b)}><Pencil className="h-3 w-3 ml-1" />تعديل</Button>
                  <Button variant="ghost" size="sm" className="text-destructive" onClick={() => del.mutate({ id: b.id })}><Trash2 className="h-3 w-3" /></Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <Dialog open={!!dialog} onOpenChange={() => setDialog(null)}>
        <DialogContent dir="rtl" className="max-w-md">
          <DialogHeader><DialogTitle>{dialog?.mode === "create" ? "إضافة بانر" : "تعديل البانر"}</DialogTitle></DialogHeader>
          <div className="space-y-4 mt-2">
            <div className="space-y-2"><Label>العنوان</Label><Input value={form.title} onChange={(e) => setForm(f => ({ ...f, title: e.target.value }))} data-testid="input-title" /></div>
            <div className="space-y-2">
              <Label>صورة البانر</Label>
              <div className="flex items-center gap-3">
                <label className="cursor-pointer flex items-center gap-2 px-3 py-2 border border-dashed rounded-lg text-sm text-muted-foreground hover:border-primary/40">
                  {uploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
                  {uploading ? "جاري الرفع..." : "رفع صورة"}
                  <input type="file" accept="image/*" className="hidden" onChange={handleImageUpload} />
                </label>
                {form.imageUrl && <img src={form.imageUrl} alt="" className="h-12 w-12 object-cover rounded border" />}
              </div>
            </div>
            <div className="space-y-2"><Label>رابط (اختياري)</Label><Input dir="ltr" value={form.linkUrl} onChange={(e) => setForm(f => ({ ...f, linkUrl: e.target.value }))} placeholder="https://..." /></div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2"><Label>الترتيب</Label><Input type="number" value={form.sortOrder} onChange={(e) => setForm(f => ({ ...f, sortOrder: e.target.value }))} /></div>
              <div className="space-y-2"><Label>المدة (مللي ثانية)</Label><Input type="number" value={form.durationMs} onChange={(e) => setForm(f => ({ ...f, durationMs: e.target.value }))} /></div>
            </div>
            <div className="flex items-center gap-2"><Switch checked={form.active} onCheckedChange={(v) => setForm(f => ({ ...f, active: v }))} /><Label>نشط</Label></div>
            <Button className="w-full" onClick={handleSubmit} disabled={create.isPending || update.isPending || !form.title || !form.imageUrl} data-testid="btn-save">حفظ</Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
