"use client";

import { mockJobSources } from "@/lib/mock/data";
import { PageHeader } from "@/components/ui/page-header";
import { Button } from "@/components/ui/button";
import { DataTable, Table, Td, Th } from "@/components/ui/data-table";
import { Badge } from "@/components/ui/badge";
import { formatDateTime } from "@/lib/utils";

export default function JobSourcesPage() {
  return (
    <>
      <PageHeader
        title="Job Sources"
        description="Scraper configuration for LinkedIn, Joblight, and other feeds."
        action={<Button>Run all scrapers</Button>}
      />

      <DataTable>
        <Table>
          <thead>
            <tr>
              <Th>Name</Th>
              <Th>Type</Th>
              <Th>Status</Th>
              <Th>Last run</Th>
              <Th>Jobs found</Th>
              <Th></Th>
            </tr>
          </thead>
          <tbody>
            {mockJobSources.map((source) => (
              <tr key={source.id} className="hover:bg-surface-muted">
                <Td className="font-medium text-content">{source.name}</Td>
                <Td className="capitalize">{source.type}</Td>
                <Td>
                  <Badge tone={source.enabled ? "green" : "default"}>
                    {source.enabled ? "Enabled" : "Disabled"}
                  </Badge>
                </Td>
                <Td className="text-content-muted">
                  {source.lastRunAt ? formatDateTime(source.lastRunAt) : "—"}
                </Td>
                <Td>{source.jobsFound}</Td>
                <Td>
                  <Button variant="ghost" size="sm">
                    Configure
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
