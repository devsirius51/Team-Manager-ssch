"use client";

import { mockOrganizations } from "@/lib/mock/data";
import { PageHeader } from "@/components/ui/page-header";
import { Button } from "@/components/ui/button";
import { DataTable, Table, Td, Th } from "@/components/ui/data-table";

export default function OrganizationsPage() {
  return (
    <>
      <PageHeader
        title="Organizations"
        description="Multi-tenant agency management (super admin)."
        action={<Button>Create organization</Button>}
      />

      <DataTable>
        <Table>
          <thead>
            <tr>
              <Th>Name</Th>
              <Th>Slug</Th>
              <Th>Users</Th>
              <Th></Th>
            </tr>
          </thead>
          <tbody>
            {mockOrganizations.map((org) => (
              <tr key={org.id} className="hover:bg-surface-muted">
                <Td className="font-medium text-content">{org.name}</Td>
                <Td>{org.slug}</Td>
                <Td>{org.userCount}</Td>
                <Td>
                  <Button variant="ghost" size="sm">
                    Manage
                  </Button>
                </Td>
              </tr>
            ))}
          </tbody>
        </Table>
      </DataTable>
    </>
  );
}
