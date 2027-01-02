import { expect, test, vi } from "vitest";

import {
  DATA_BASE_URLS,
  fetchBuildsJson,
  fetchDataJsonWithFallback,
} from "./data";

test("fetchDataJsonWithFallback prefers primary jsDelivr mirror", async () => {
  const fetcher = vi.fn().mockResolvedValue({ ok: true });
  const progress = vi.fn();

  const res = await fetchDataJsonWithFallback(
    "data/latest/all.json",
    progress,
    {
      fetcher,
    },
  );

  expect(res).toEqual({ ok: true });
  expect(fetcher).toHaveBeenCalledTimes(1);
  expect(fetcher).toHaveBeenCalledWith(
    `${DATA_BASE_URLS[0]}/data/latest/all.json`,
    progress,
    20000,
  );
});

test("fetchDataJsonWithFallback falls back on error and 404, resetting progress", async () => {
  const notFound = Object.assign(new Error("HTTP 404"), { status: 404 });
  const fetcher = vi
    .fn()
    .mockRejectedValueOnce(notFound)
    .mockResolvedValueOnce({ from: "raw" });
  const progress = vi.fn();

  const res = await fetchDataJsonWithFallback(
    "data/latest/catalog_items.json",
    progress,
    { fetcher, timeoutMs: 12000 },
  );

  expect(res).toEqual({ from: "raw" });
  expect(progress).toHaveBeenCalledWith(0, 0);
  expect(fetcher).toHaveBeenNthCalledWith(
    1,
    `${DATA_BASE_URLS[0]}/data/latest/catalog_items.json`,
    progress,
    12000,
  );
  expect(fetcher).toHaveBeenNthCalledWith(
    2,
    `${DATA_BASE_URLS[1]}/data/latest/catalog_items.json`,
    progress,
    12000,
  );
});

test("fetchDataJsonWithFallback preserves 404 only when every mirror 404s", async () => {
  const notFound = Object.assign(new Error("HTTP 404"), { status: 404 });
  const fetcherAll404 = vi.fn().mockRejectedValue(notFound);

  await expect(
    fetchDataJsonWithFallback("data/old/catalog_items.json", () => {}, {
      fetcher: fetcherAll404,
    }),
  ).rejects.toMatchObject({ status: 404 });

  const serverErr = Object.assign(new Error("HTTP 500"), { status: 500 });
  const fetcherMixed = vi
    .fn()
    .mockRejectedValueOnce(serverErr)
    .mockRejectedValueOnce(notFound);

  await expect(
    fetchDataJsonWithFallback("data/latest/catalog_items.json", () => {}, {
      fetcher: fetcherMixed,
    }),
  ).rejects.toMatchObject({ status: 502 });
});

test("fetchBuildsJson falls back to secondary mirror on non-ok response", async () => {
  const fetchImpl = vi
    .fn()
    .mockResolvedValueOnce({
      ok: false,
      status: 503,
      statusText: "Service Unavailable",
    })
    .mockResolvedValueOnce({
      ok: true,
      json: async () => [{ build_number: "2027-01-02" }],
    });

  const builds = await fetchBuildsJson(DATA_BASE_URLS, fetchImpl as any);

  expect(builds).toEqual([{ build_number: "2027-01-02" }]);
  expect(fetchImpl).toHaveBeenCalledTimes(2);
  expect(fetchImpl).toHaveBeenNthCalledWith(
    1,
    `${DATA_BASE_URLS[0]}/builds.json`,
  );
  expect(fetchImpl).toHaveBeenNthCalledWith(
    2,
    `${DATA_BASE_URLS[1]}/builds.json`,
  );
});
