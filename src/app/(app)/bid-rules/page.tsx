"use client";

import {
  BID_RULES,
  BID_RULES_UPDATED_AT,
  type BidRuleStep,
} from "@/lib/mock/bid-rules";
import { PageHeader } from "@/components/ui/page-header";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { CheckCircle2, Lightbulb } from "lucide-react";

function BidRuleStepList({ steps }: { steps: BidRuleStep[] }) {
  return (
    <ol className="space-y-6">
      {steps.map((step, index) => (
        <li key={step.title} className="flex gap-4">
          <span
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary text-sm font-bold text-white"
            aria-hidden
          >
            {index + 1}
          </span>
          <div className="min-w-0 flex-1">
            <h4 className="font-medium text-content">{step.title}</h4>
            <p className="mt-1 text-sm leading-relaxed text-content-secondary">
              {step.body}
            </p>
            {step.substeps?.length ? (
              <ul className="mt-3 space-y-2 border-l-2 border-border pl-4">
                {step.substeps.map((substep) => (
                  <li
                    key={substep}
                    className="text-sm leading-relaxed text-content-muted"
                  >
                    {substep}
                  </li>
                ))}
              </ul>
            ) : null}
            {step.tip ? (
              <p className="mt-3 flex gap-2 rounded-lg border border-primary/25 bg-primary-muted/25 px-3 py-2 text-sm text-content-secondary">
                <Lightbulb className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                <span>
                  <strong className="text-content">Tip:</strong> {step.tip}
                </span>
              </p>
            ) : null}
          </div>
        </li>
      ))}
    </ol>
  );
}

const QUICK_NAV = [
  { href: "#extension-setup", label: "Extension setup" },
  { href: "#single-job-apply", label: "Single job apply" },
  { href: "#resume-generator", label: "Resume generator" },
  { href: "#multiple-jobs", label: "Multiple jobs" },
  { href: "#screenshots", label: "Screenshots" },
];

export default function BidRulesPage() {
  return (
    <>
      <PageHeader
        title="Bid Rules"
        description="Step-by-step guides for applying with the extension, resume generator, and job pool."
        action={
          <div className="flex flex-wrap gap-2">
            <Link href="/generate-resume">
              <Button variant="secondary">Resume generator</Button>
            </Link>
            <Link href="/jobs">
              <Button>Open applications pool</Button>
            </Link>
          </div>
        }
      />

      <div className="alert-info mb-6 rounded-lg px-4 py-3 text-sm">
        Last updated <strong>{BID_RULES_UPDATED_AT}</strong>. Questions? Ask your
        manager before applying outside these rules.
      </div>

      <Card className="mb-6">
        <CardHeader>
          <h3 className="font-semibold text-content">Jump to a guide</h3>
          <p className="text-sm text-content-muted">
            Detailed workflows for the tools you use every day.
          </p>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-2">
          {QUICK_NAV.map((item) => (
            <a
              key={item.href}
              href={item.href}
              className="rounded-lg border border-border bg-surface-muted/50 px-3 py-1.5 text-sm font-medium text-content-secondary transition-colors hover:border-primary/40 hover:text-primary"
            >
              {item.label}
            </a>
          ))}
        </CardContent>
      </Card>

      <div className="space-y-6">
        {BID_RULES.map((section, index) => (
          <div key={section.id} id={section.id}>
          <Card>
            <CardHeader>
              <div className="flex items-start gap-3">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary-muted text-sm font-bold text-primary">
                  {index + 1}
                </span>
                <div>
                  <h3 className="font-semibold text-content">{section.title}</h3>
                  <p className="mt-1 text-sm text-content-muted">{section.summary}</p>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              {section.steps?.length ? (
                <BidRuleStepList steps={section.steps} />
              ) : null}
              {section.rules?.length ? (
                <ul
                  className={
                    section.steps?.length
                      ? "mt-6 space-y-3 border-t border-border pt-6"
                      : "space-y-3"
                  }
                >
                  {section.rules.map((rule) => (
                    <li
                      key={rule}
                      className="flex gap-3 text-sm text-content-secondary"
                    >
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                      <span>{rule}</span>
                    </li>
                  ))}
                </ul>
              ) : null}
            </CardContent>
          </Card>
          </div>
        ))}
      </div>

      <Card className="mt-6">
        <CardHeader>
          <h3 className="font-semibold text-content">Quick reference</h3>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-2">
          <Badge tone="green">Remote → eligible</Badge>
          <Badge tone="red">On-site → skip</Badge>
          <Badge tone="red">Hybrid → skip</Badge>
          <Badge tone="yellow">Expired → skip</Badge>
          <Badge tone="blue">Applied → mark on apply page</Badge>
          <Badge tone="default">Screenshot → extension capture</Badge>
          <Badge tone="purple">Resume → generate per job</Badge>
        </CardContent>
      </Card>
    </>
  );
}
