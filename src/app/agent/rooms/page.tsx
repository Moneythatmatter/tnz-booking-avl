"use client";

import { AgentGuard } from "@/components/agent/agent-guard";
import { AgentShell } from "@/components/agent/agent-shell";
import { AgentAvailabilityPortal } from "@/components/agent/agent-availability-portal";

export default function AgentRoomsPage() {
  return (
    <AgentShell>
      <AgentGuard>
        <AgentAvailabilityPortal />
      </AgentGuard>
    </AgentShell>
  );
}