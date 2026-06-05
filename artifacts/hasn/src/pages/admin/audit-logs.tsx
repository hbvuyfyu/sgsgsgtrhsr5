import { useState } from "react";
import { useListAuditLogs, getListAuditLogsQueryKey } from "@workspace/api-client-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";

export default function AdminAuditLogs() {
  const [page, setPage] = useState(1);

  const { data: logsData, isLoading } = useListAuditLogs(
    { page, limit: 50 },
    { query: { queryKey: getListAuditLogsQueryKey({ page, limit: 50 }) } }
  );

  const logs = (logsData as any)?.logs ?? [];
  const meta = (logsData as any)?.meta;

  const actionColor: Record<string, string> = {
    update_user: "bg-blue-50 text-blue-700",
    ban_user: "bg-red-50 text-red-700",
    delete_user: "bg-red-100 text-red-800",
    adjust_wallet: "bg-green-50 text-green-700",
    create_provider: "bg-purple-50 text-purple-700",
  };

  return (
    <div className="container mx-auto px-4 py-6 max-w-5xl" dir="rtl">
      <h1 className="text-2xl font-bold mb-6">سجل التدقيق</h1>

      {isLoading ? (
        <div className="space-y-2">{Array(10).fill(0).map((_, i) => <Skeleton key={i} className="h-12" />)}</div>
      ) : logs.length === 0 ? (
        <div className="text-center py-12 text-muted-foreground">لا يوجد سجل بعد</div>
      ) : (
        <Card>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead className="bg-secondary/50 border-b border-border">
                  <tr>
                    <th className="text-right p-3 font-medium text-muted-foreground">الإجراء</th>
                    <th className="text-right p-3 font-medium text-muted-foreground hidden md:table-cell">الكيان</th>
                    <th className="text-right p-3 font-medium text-muted-foreground hidden lg:table-cell">التفاصيل</th>
                    <th className="text-right p-3 font-medium text-muted-foreground">المستخدم</th>
                    <th className="text-right p-3 font-medium text-muted-foreground">التوقيت</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {logs.map((log: any) => (
                    <tr key={log.id} className="hover:bg-secondary/20" data-testid={`row-log-${log.id}`}>
                      <td className="p-3">
                        <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${actionColor[log.action] ?? "bg-secondary text-foreground"}`}>
                          {log.action}
                        </span>
                      </td>
                      <td className="p-3 hidden md:table-cell text-muted-foreground">{log.entity} {log.entityId ? `#${log.entityId}` : ""}</td>
                      <td className="p-3 hidden lg:table-cell text-muted-foreground max-w-xs truncate">{log.details}</td>
                      <td className="p-3 text-muted-foreground">{log.userId ? `#${log.userId}` : "-"}</td>
                      <td className="p-3 text-muted-foreground whitespace-nowrap">{new Date(log.createdAt).toLocaleDateString("ar-SA", { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" })}</td>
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
    </div>
  );
}
