// @vitest-environment happy-dom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Quiet } from "../components/Optional";
import { fetchPages, lazyReady, page, PageSlot } from "./pageLoad";

const Hello = ({ name = "there" }: { name?: string }) => <h1>Hello {name}</h1>;
const soon = () => Promise.resolve({ default: Hello });
const loading = <p>Loading</p>;
afterEach(cleanup);

describe("a page that loads when it is opened", () => {
  it("shows the placeholder, then the page, without React's 300 ms wait", async () => {
    const Page = page(soon);
    render(
      <PageSlot loading={loading}>
        <Page name="you" />
      </PageSlot>,
    );
    expect(screen.getByText("Loading")).toBeTruthy();
    expect(await screen.findByText("Hello you", undefined, { timeout: 200 })).toBeTruthy();
    expect(screen.queryByText("Loading")).toBeNull();
  });
  it("draws at once when its code was asked for first", async () => {
    const load = vi.fn(soon);
    const Page = page(load);
    fetchPages([<Page key="p" />, null, <p key="q" />]);
    await vi.waitFor(() => expect(load).toHaveBeenCalledTimes(1));
    await Promise.resolve();
    render(
      <PageSlot loading={loading}>
        <Page />
      </PageSlot>,
    );
    expect(screen.queryByText("Loading")).toBeNull();
    expect(screen.getByText("Hello there")).toBeTruthy();
    expect(load).toHaveBeenCalledTimes(1);
  });
  it("hands a failure to the error screen, and one while fetching ahead is asked for again", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {}); // React reports what a boundary caught
    const lost = page(() => Promise.reject(new TypeError("Failed to fetch dynamically imported module")));
    const Lost = lost as typeof Hello;
    render(
      <Quiet instead={<p>Did not load</p>}>
        <PageSlot loading={loading}>
          <Lost />
        </PageSlot>
      </Quiet>,
    );
    expect(await screen.findByText("Did not load")).toBeTruthy();
    cleanup();

    let tries = 0;
    const Flaky = page(() => (++tries === 1 ? Promise.reject(new Error("offline")) : soon()));
    fetchPages([<Flaky key="f" />]);
    await vi.waitFor(() => expect(tries).toBe(1));
    render(
      <PageSlot loading={loading}>
        <Flaky />
      </PageSlot>,
    );
    expect(await screen.findByText("Hello there")).toBeTruthy();
    vi.restoreAllMocks();
  });
});

describe("a part fetched before it is used", () => {
  it("is drawn directly once it is here, and waited for when it is not", async () => {
    const [Menu, loadMenu] = lazyReady(soon);
    const { unmount } = render(
      <PageSlot loading={loading}>
        <Menu />
      </PageSlot>,
    );
    expect(screen.getByText("Loading")).toBeTruthy();
    expect(await screen.findByText("Hello there")).toBeTruthy();
    unmount();

    const [Search, loadSearch] = lazyReady(soon);
    loadSearch();
    loadMenu();
    await new Promise((r) => setTimeout(r));
    render(
      <PageSlot loading={loading}>
        <Search name="again" />
      </PageSlot>,
    );
    expect(screen.getByText("Hello again")).toBeTruthy();
  });
});
