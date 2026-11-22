import { cleanup, render, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Notices } from "@/components/hub/Notices";

const mocks = vi.hoisted(() => ({
  on: vi.fn(), subscribe: vi.fn(), removeChannel: vi.fn(), channel: vi.fn(), select: vi.fn(),
}));
vi.mock("@/integrations/supabase/client", () => ({ supabase: {
  channel: mocks.channel, removeChannel: mocks.removeChannel,
  from: () => ({ select: () => ({ eq: () => ({ order: () => ({ limit: mocks.select }) }) }) }),
} }));
vi.mock("@/lib/hub", () => ({ fmtDateTime: () => "" }));
afterEach(() => { cleanup(); vi.clearAllMocks(); });

describe("live notices", () => {
  it("refreshes the recipient's notices on incoming events and reconnect, then unsubscribes", async () => {
    const channel = { on: mocks.on, subscribe: mocks.subscribe };
    mocks.channel.mockReturnValue(channel);
    mocks.on.mockReturnValue(channel);
    mocks.subscribe.mockReturnValue(channel);
    mocks.select.mockResolvedValue({ data: [] });
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const invalidate = vi.spyOn(client, "invalidateQueries");
    const { unmount } = render(<QueryClientProvider client={client}><Notices userId="recipient-1" /></QueryClientProvider>);
    await waitFor(() => expect(mocks.select).toHaveBeenCalledOnce());
    expect(mocks.on).toHaveBeenCalledWith("postgres_changes", {
      event: "*", schema: "public", table: "notices", filter: "to_user=eq.recipient-1",
    }, expect.any(Function));
    const callback = mocks.on.mock.calls[0]?.[2];
    const statusCallback = mocks.subscribe.mock.calls[0]?.[0];
    expect(callback).toBeTypeOf("function");
    expect(statusCallback).toBeTypeOf("function");
    callback();
    expect(invalidate).toHaveBeenLastCalledWith({ queryKey: ["notices", "recipient-1"] });
    invalidate.mockClear();
    statusCallback("SUBSCRIBED");
    expect(invalidate).toHaveBeenCalledOnce();
    unmount();
    expect(mocks.removeChannel).toHaveBeenCalledWith(channel);
    client.clear();
  });
});