// Public Add Item evidence: alcohol ID is checked at handover, after dispatch.
import { expect, test } from "@playwright/test";
for (const primitive of ["radix", "base"] as const)
  test(`Golf ${primitive} native delivery ID barn and hole management`, async ({ page }, info) => {
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("console", (m) => {
      if (["error", "warning"].includes(m.type())) errors.push(m.text());
    });
    await page.setViewportSize({
      width: primitive === "base" ? 390 : 1440,
      height: primitive === "base" ? 844 : 1000,
    });
    await page.goto(
      `${primitive === "base" ? "/base/" : "/"}?style=nova#/template-preview/golf-robot-fleet/dashboard`,
    );
    const root = page.locator(".golf-robot-fleet");
    const state = () =>
      page.evaluate(() => JSON.parse(localStorage.getItem("bricklane.golf-robot-fleet.v1")!));
    await expect(root.getByRole("region", { name: "Around the club", exact: true })).toBeVisible();
    const before = await state();
    await root.getByRole("button", { name: "Review JD-5201 for Rowan Hale", exact: true }).click();
    const request = page.getByRole("dialog", { name: "JD-5201", exact: true });
    await expect(request).toBeVisible();
    await request.getByRole("button", { name: "Accept request", exact: true }).click();
    await expect(
      request.getByRole("button", { name: "Dispatch ready robot", exact: true }),
    ).toBeVisible();
    await request.getByRole("button", { name: "Dispatch ready robot", exact: true }).click();
    await expect(
      request.getByRole("button", { name: "Mark delivered", exact: true }),
    ).toBeVisible();
    const dispatched = await state();
    expect(dispatched.requests[0]).toMatchObject({ status: "On the way", idChecked: false });
    await request.getByRole("button", { name: "Mark delivered", exact: true }).click();
    await expect(request.getByRole("status")).toContainText("Verify the member's ID");
    expect(await state()).toEqual(dispatched);
    await request.getByRole("button", { name: "Confirm ID checked", exact: true }).click();
    await expect(request).toContainText("ID checked");
    let data = await state();
    expect(data.requests[0]).toMatchObject({ status: "On the way", idChecked: true });
    const assigned = data.requests[0].robotId;
    expect(data.robots.find((robot: { id: string }) => robot.id === assigned).status).toBe(
      "Working",
    );
    await request.getByRole("button", { name: "Mark delivered", exact: true }).click();
    await expect(request).toContainText("Handed to the member");
    data = await state();
    expect(data.requests[0]).toMatchObject({
      status: "Delivered",
      handedOver: true,
      deliveredMinute: 920,
    });
    expect(data.robots.find((robot: { id: string }) => robot.id === assigned).status).toBe("Ready");
    await page.screenshot({ path: info.outputPath("01-verified-delivery.png") });
    await page.keyboard.press("Escape");
    await expect(request).toHaveCount(0);
    await expect(
      root.getByRole("button", { name: "Search members, tee times, robots", exact: true }),
    ).toBeFocused();
    for (const expected of ["On the way", "On the way", "Preparing", "New"]) {
      await root.getByRole("button", { name: "Undo club change", exact: true }).click();
      await expect.poll(async () => (await state()).requests[0].status).toBe(expected);
    }
    expect(await state()).toEqual(before);
    const search = root.getByRole("button", {
      name: "Search members, tee times, robots",
      exact: true,
    });
    await search.click();
    const command = page.getByRole("dialog", { name: "Search the club", exact: true });
    await command.getByRole("combobox").fill("Citrus");
    await command.getByRole("option", { name: /Citrus/ }).click();
    const robot = page.getByRole("dialog", { name: "Citrus", exact: true });
    await expect(robot).toBeVisible();
    const free = Array.from({ length: 6 }, (_, i) => i + 1).find(
      (bay) => !before.robots.some((r: { bay: number | null }) => r.bay === bay),
    );
    await robot.getByRole("button", { name: "Send to barn", exact: true }).click();
    await expect(robot).toContainText(`Robot barn, bay ${free}`);
    data = await state();
    expect(data.robots.find((r: { name: string }) => r.name === "Citrus")).toMatchObject({
      status: "Charging",
      bay: free,
    });
    await page.screenshot({ path: info.outputPath("02-first-free-bay.png") });
    await robot.getByRole("button", { name: "Release from barn", exact: true }).click();
    await expect(robot.getByRole("button", { name: "Send to barn", exact: true })).toBeVisible();
    expect((await state()).robots.find((r: { name: string }) => r.name === "Citrus")).toMatchObject(
      { status: "Ready", bay: null },
    );
    await page.keyboard.press("Escape");
    await expect(robot).toHaveCount(0);
    await root.getByRole("button", { name: "Undo club change", exact: true }).click();
    await root.getByRole("button", { name: "Undo club change", exact: true }).click();
    expect(await state()).toEqual(before);
    if (primitive === "base")
      await root.locator(".golf-dashboard-tabs").evaluate((el) => el.scrollTo(0, el.scrollHeight));
    const marker = root.getByRole("button", { name: "Hole 14, +14 min", exact: true });
    await marker.click();
    const hole = page.getByRole("dialog", { name: "Hole 14", exact: true });
    await expect(hole).toBeVisible();
    const condition = hole.getByRole("combobox", {
      name: "Course condition for hole 14",
      exact: true,
    });
    await condition.click();
    await page.getByRole("option", { name: "Closed", exact: true }).click();
    await expect(condition).toContainText("Closed");
    expect((await state()).holes[13].condition).toBe("Closed");
    await hole.getByRole("button", { name: "Send ranger to hole 14", exact: true }).click();
    await expect(hole.getByRole("button", { name: "Ranger assigned", exact: true })).toBeDisabled();
    expect((await state()).holes[13].ranger).toBe(true);
    await page.screenshot({ path: info.outputPath("03-course-ranger.png") });
    await page.keyboard.press("Escape");
    await expect(hole).toHaveCount(0);
    await expect(marker).toBeFocused();
    await root.getByRole("button", { name: "Undo club change", exact: true }).click();
    await root.getByRole("button", { name: "Undo club change", exact: true }).click();
    expect(await state()).toEqual(before);
    await root.getByRole("tab", { name: "Course", exact: true }).click();
    const tee = before.teeTimes.find((time: { status: string }) => time.status === "On the tee");
    const available = before.robots.filter(
      (robot: { group: string; status: string }) =>
        robot.group === "Caddies" && robot.status === "Ready",
    );
    await root.getByRole("button", { name: "Send caddies", exact: true }).click();
    const departed = await state();
    expect(departed.teeTimes.find((time: { id: string }) => time.id === tee.id).status).toBe(
      "On course",
    );
    const assignedCaddies = available.slice(0, tee.caddies);
    for (const caddie of assignedCaddies)
      expect(departed.robots.find((robot: { id: string }) => robot.id === caddie.id)).toMatchObject(
        { status: "Working", bay: null, hole: 1, task: `Following ${tee.member}` },
      );
    expect(
      departed.robots.filter(
        (robot: { group: string; status: string }) =>
          robot.group === "Caddies" && robot.status === "Ready",
      ),
    ).toHaveLength(available.length - tee.caddies);
    await page.screenshot({ path: info.outputPath("04-caddie-departure.png") });
    await root.getByRole("button", { name: "Undo club change", exact: true }).click();
    expect(await state()).toEqual(before);
    expect(errors).toEqual([]);
    await info.attach("management-proof", {
      body: JSON.stringify({ primitive, before, data, assigned, free, errors }),
      contentType: "application/json",
    });
  });
