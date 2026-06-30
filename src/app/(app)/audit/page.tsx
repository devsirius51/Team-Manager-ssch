"use client";

import { mockAuditEvents } from "@/lib/mock/data";
import { PageHeader } from "@/components/ui/page-header";
import { DataTable, Table, Td, Th } from "@/components/ui/data-table";
import { formatDateTime } from "@/lib/utils";

export default function AuditPage() {
  return (
    <>
      <PageHeader
        title="Audit Log"
        description="Record of sensitive actions across the platform."
      />

      <DataTable>
        <Table>
          <thead>
            <tr>
              <Th>Time</Th>
              <Th>Actor</Th>
              <Th>Action</Th>
              <Th>Entity</Th>
            </tr>
          </thead>
          <tbody>
            {mockAuditEvents.map((event) => (
              <tr key={event.id} className="hover:bg-surface-muted">
                <Td className="text-content-muted">
                  {formatDateTime(event.createdAt)}
                </Td>
                <Td>{event.actorName}</Td>
                <Td className="capitalize">{event.action.replace(/_/g, " ")}</Td>
                <Td>
                  {event.entityType}{" "}
                  <span className="text-content-subtle">#{event.entityId}</span>
                </Td>
              </tr>
            ))}
          </tbody>
        </Table>
      </DataTable>
    </>
  );
}
