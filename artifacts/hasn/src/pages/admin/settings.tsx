import { useState, useEffect } from "react";
import { useGetSettings, useUpdateSettings, useListPaymentMethods, useCreatePaymentMethod, useUpdatePaymentMethod, useDeletePaymentMethod, getGetSettingsQueryKey, getListPaymentMethodsQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/lib/auth";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/hooks/use-toast";
import { Loader2, Plus, Pencil, Trash2, Upload } from "lucide-react";

export default function AdminSettings() {
  const { user: me } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: settingsData } = useGetSettings({ query: { queryKey: getGetSettingsQueryKey() } });
  const settings = settingsData as any;

  const [siteForm, setSiteForm] = useState({ siteName: "", supportWhatsapp: "", instagramUrl: "", facebookUrl: "", telegramUrl: "", globalProfitMargin: "" });
  const [logoUrl, setLogoUrl] = useState("");
  const [uploadingLogo, setUploadingLogo] = useState(false);

  useEffect(() => {
    if (settings) {
      setSiteForm({
        siteName: settings.siteName ?? "",
        supportWhatsapp: settings.supportWhatsapp ?? "",
        instagramUrl: settings.instagramUrl ?? "",
        facebookUrl: settings.facebookUrl ?? "",
        telegramUrl: settings.telegramUrl ?? "",
        globalProfitMargin: String(settings.globalProfitMargin ?? "0"),
      });
      setLogoUrl(settings.logoUrl ?? "");
    }
  }, [settings?.id]);

  const updateSettings = useUpdateSettings({
    mutation: {
      onSuccess: () => { queryClient.invalidateQueries({ queryKey: getGetSettingsQueryKey() }); toast({ title: "تم الحفظ" }); },
    },
  });

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingLogo(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("folder", "branding");
      const tok = localStorage.getItem("hasn_token");
      const res = await fetch("/api/uploads/image", { method: "POST", headers: tok ? { Authorization: `Bearer ${tok}` } : {}, body: fd });
      if (!res.ok) throw new Error();
      const data = await res.json();
      setLogoUrl(data.url);
      toast({ title: "تم رفع الشعار" });
    } catch { toast({ title: "فشل الرفع", variant: "destructive" }); }
    finally { setUploadingLogo(false); }
  };

  const handleSaveSettings = () => {
    updateSettings.mutate({
      data: {
        ...siteForm,
        logoUrl: logoUrl || undefined,
        globalProfitMargin: parseFloat(siteForm.globalProfitMargin) || 0,
      },
    });
  };

  // Payment methods
  const { data: methodsData } = useListPaymentMethods({ query: { queryKey: getListPaymentMethodsQueryKey() } });
  const methods = Array.isArray(methodsData) ? methodsData : [];
  const [pmDialog, setPmDialog] = useState<{ mode: "create" | "edit"; id?: number } | null>(null);
  const [pmForm, setPmForm] = useState({ name: "", description: "", instructions: "", accountDetails: "", active: true });

  const invalidatePm = () => queryClient.invalidateQueries({ queryKey: getListPaymentMethodsQueryKey() });
  const createPm = useCreatePaymentMethod({ mutation: { onSuccess: () => { invalidatePm(); setPmDialog(null); toast({ title: "تم الإنشاء" }); } } });
  const updatePm = useUpdatePaymentMethod({ mutation: { onSuccess: () => { invalidatePm(); setPmDialog(null); toast({ title: "تم التحديث" }); } } });
  const delPm = useDeletePaymentMethod({ mutation: { onSuccess: () => { invalidatePm(); toast({ title: "تم الحذف" }); } } });

  return (
    <div className="container mx-auto px-4 py-6 max-w-3xl" dir="rtl">
      <h1 className="text-2xl font-bold mb-6">الإعدادات</h1>

      <Tabs defaultValue="site">
        <TabsList className="mb-6">
          <TabsTrigger value="site">الموقع</TabsTrigger>
          <TabsTrigger value="payments">طرق الدفع</TabsTrigger>
        </TabsList>

        <TabsContent value="site">
          <Card>
            <CardHeader><CardTitle className="text-base">إعدادات الموقع</CardTitle></CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label>اسم الموقع</Label>
                <Input value={siteForm.siteName} onChange={(e) => setSiteForm(f => ({ ...f, siteName: e.target.value }))} data-testid="input-site-name" />
              </div>
              <div className="space-y-2">
                <Label>شعار الموقع</Label>
                <div className="flex items-center gap-3">
                  <label className="cursor-pointer flex items-center gap-2 px-3 py-2 border border-dashed rounded-lg text-sm text-muted-foreground hover:border-primary/40">
                    {uploadingLogo ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
                    {uploadingLogo ? "جاري الرفع..." : "رفع شعار"}
                    <input type="file" accept="image/*" className="hidden" onChange={handleLogoUpload} />
                  </label>
                  {logoUrl && <img src={logoUrl} alt="logo" className="h-12 w-12 object-contain rounded-lg border" />}
                </div>
              </div>
              <div className="space-y-2">
                <Label>رقم واتساب الدعم</Label>
                <Input dir="ltr" value={siteForm.supportWhatsapp} onChange={(e) => setSiteForm(f => ({ ...f, supportWhatsapp: e.target.value }))} />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-2"><Label>إنستغرام</Label><Input dir="ltr" placeholder="https://instagram.com/..." value={siteForm.instagramUrl} onChange={(e) => setSiteForm(f => ({ ...f, instagramUrl: e.target.value }))} /></div>
                <div className="space-y-2"><Label>فيسبوك</Label><Input dir="ltr" placeholder="https://facebook.com/..." value={siteForm.facebookUrl} onChange={(e) => setSiteForm(f => ({ ...f, facebookUrl: e.target.value }))} /></div>
                <div className="space-y-2"><Label>تيليغرام</Label><Input dir="ltr" placeholder="https://t.me/..." value={siteForm.telegramUrl} onChange={(e) => setSiteForm(f => ({ ...f, telegramUrl: e.target.value }))} /></div>
                {me?.role === "super_admin" && (
                  <div className="space-y-2"><Label>هامش الربح العام (%)</Label><Input type="number" min="0" max="100" step="0.01" value={siteForm.globalProfitMargin} onChange={(e) => setSiteForm(f => ({ ...f, globalProfitMargin: e.target.value }))} data-testid="input-margin" /></div>
                )}
              </div>
              <Button onClick={handleSaveSettings} disabled={updateSettings.isPending} data-testid="btn-save-settings">
                {updateSettings.isPending ? <Loader2 className="h-4 w-4 animate-spin ml-2" /> : null}حفظ الإعدادات
              </Button>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="payments">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold">طرق الدفع</h2>
            <Button size="sm" onClick={() => { setPmForm({ name: "", description: "", instructions: "", accountDetails: "", active: true }); setPmDialog({ mode: "create" }); }}>
              <Plus className="h-4 w-4 ml-2" />إضافة
            </Button>
          </div>
          <div className="space-y-3">
            {methods.map((m: any) => (
              <Card key={m.id}>
                <CardContent className="p-4 flex items-center justify-between">
                  <div>
                    <p className="font-semibold text-sm">{m.name}</p>
                    <p className="text-xs text-muted-foreground">{m.description}</p>
                  </div>
                  <div className="flex gap-2">
                    <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => { setPmForm({ name: m.name, description: m.description ?? "", instructions: m.instructions ?? "", accountDetails: m.accountDetails ?? "", active: m.active }); setPmDialog({ mode: "edit", id: m.id }); }}>
                      <Pencil className="h-3 w-3" />
                    </Button>
                    <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive" onClick={() => delPm.mutate({ id: m.id })}>
                      <Trash2 className="h-3 w-3" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>
      </Tabs>

      <Dialog open={!!pmDialog} onOpenChange={() => setPmDialog(null)}>
        <DialogContent dir="rtl" className="max-w-md">
          <DialogHeader><DialogTitle>{pmDialog?.mode === "create" ? "إضافة طريقة دفع" : "تعديل طريقة الدفع"}</DialogTitle></DialogHeader>
          <div className="space-y-4 mt-2">
            <div className="space-y-2"><Label>الاسم</Label><Input value={pmForm.name} onChange={(e) => setPmForm(f => ({ ...f, name: e.target.value }))} /></div>
            <div className="space-y-2"><Label>الوصف</Label><Input value={pmForm.description} onChange={(e) => setPmForm(f => ({ ...f, description: e.target.value }))} /></div>
            <div className="space-y-2"><Label>التعليمات</Label><Textarea rows={3} value={pmForm.instructions} onChange={(e) => setPmForm(f => ({ ...f, instructions: e.target.value }))} /></div>
            <div className="space-y-2"><Label>بيانات الحساب</Label><Textarea rows={2} value={pmForm.accountDetails} onChange={(e) => setPmForm(f => ({ ...f, accountDetails: e.target.value }))} /></div>
            <div className="flex items-center gap-2"><Switch checked={pmForm.active} onCheckedChange={(v) => setPmForm(f => ({ ...f, active: v }))} /><Label>نشط</Label></div>
            <Button className="w-full" onClick={() => {
              const payload = { name: pmForm.name, description: pmForm.description || undefined, instructions: pmForm.instructions || undefined, accountDetails: pmForm.accountDetails || undefined, active: pmForm.active };
              if (pmDialog?.mode === "create") createPm.mutate({ data: payload });
              else if (pmDialog?.id) updatePm.mutate({ id: pmDialog.id, data: payload });
            }} disabled={createPm.isPending || updatePm.isPending || !pmForm.name} data-testid="btn-save-pm">حفظ</Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
