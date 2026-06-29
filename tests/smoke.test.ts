import { describe, it, expect } from "vitest"

describe("smoke test", () => {
  it("should pass basic assertions", () => {
    expect(true).toBe(true)
  })

  it("should have correct project name", async () => {
    const pkg = await import("../package.json")
    expect(pkg.name).toBe("kitchenbinder")
  })
})
