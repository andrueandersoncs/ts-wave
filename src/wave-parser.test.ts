import { expect, test, describe } from "bun:test";
import { parseWave } from "./wave-parser";

describe("WAVE Parser - Primitive Types", () => {
  test("parses boolean values", () => {
    expect(parseWave("true")).toBe(true);
    expect(parseWave("false")).toBe(false);
  });

  test("parses unsigned integers", () => {
    expect(parseWave("0")).toBe(0);
    expect(parseWave("123")).toBe(123);
    expect(parseWave("255")).toBe(255); // u8 max
    expect(parseWave("65535")).toBe(65535); // u16 max
    expect(parseWave("4294967295")).toBe(4294967295); // u32 max
  });

  test("parses signed integers", () => {
    expect(parseWave("-128")).toBe(-128);
    expect(parseWave("127")).toBe(127);
    expect(parseWave("-32768")).toBe(-32768);
    expect(parseWave("32767")).toBe(32767);
    expect(parseWave("-2147483648")).toBe(-2147483648);
    expect(parseWave("2147483647")).toBe(2147483647);
  });

  test("parses 64-bit integers", () => {
    expect(parseWave("9223372036854775807")).toBe(9223372036854775807);
    expect(parseWave("-9223372036854775808")).toBe(-9223372036854775808);
  });

  test("parses floating point numbers", () => {
    expect(parseWave("3.14")).toBeCloseTo(3.14);
    expect(parseWave("-2.5")).toBeCloseTo(-2.5);
    expect(parseWave("0.0")).toBe(0.0);
    expect(parseWave("1.0e10")).toBe(1.0e10);
    expect(parseWave("-1.5e-3")).toBeCloseTo(-1.5e-3);
  });

  test("parses character values", () => {
    expect(parseWave("'a'")).toBe(97); // UTF-8 code point
    expect(parseWave("'Z'")).toBe(90);
    expect(parseWave("'\\n'")).toBe(10);
    expect(parseWave("'\\t'")).toBe(9);
    expect(parseWave("'\\''")).toBe(39);
    expect(parseWave("'\\\\'")).toBe(92);
  });

  test("parses string values", () => {
    expect(parseWave('"hello"')).toBe("hello");
    expect(parseWave('"world"')).toBe("world");
    expect(parseWave('""')).toBe("");
    expect(parseWave('"hello world"')).toBe("hello world");
    expect(parseWave('"with \\"quotes\\""')).toBe('with "quotes"');
    expect(parseWave('"with\\nnewline"')).toBe("with\nnewline");
  });
});

describe("WAVE Parser - Composite Types", () => {
  test("parses tuples", () => {
    expect(parseWave("(1234, \"hello world\", 'g')")).toEqual([1234, "hello world", 103]);
    expect(parseWave("(true, 42)")).toEqual([true, 42]);
    expect(parseWave("()")).toEqual([]);
    expect(parseWave("(1,)")).toEqual([1]); // Single element tuple
  });

  test("parses lists", () => {
    expect(parseWave('["one", "two", "three"]')).toEqual(["one", "two", "three"]);
    expect(parseWave("[1, 2, 3, 4, 5]")).toEqual([1, 2, 3, 4, 5]);
    expect(parseWave("[]")).toEqual([]);
    expect(parseWave("[true, false, true]")).toEqual([true, false, true]);
  });

  test("parses options", () => {
    expect(parseWave('"implicit some"')).toBe("implicit some");
    expect(parseWave('some("explicit some")')).toBe("explicit some");
    expect(parseWave("none")).toBe(null);
    expect(parseWave("some(42)")).toBe(42);
    expect(parseWave("some(true)")).toBe(true);
  });

  test("parses results", () => {
    // Implicit ok - just return the value directly
    expect(parseWave('"implicit ok"')).toBe("implicit ok");
    // Explicit ok/err - wrap in object
    expect(parseWave('ok("explicit ok")')).toEqual({ ok: "explicit ok" });
    expect(parseWave('err("explicit err")')).toEqual({ err: "explicit err" });
    expect(parseWave("ok(42)")).toEqual({ ok: 42 });
    expect(parseWave("err(404)")).toEqual({ err: 404 });
  });

  test("parses records", () => {
    expect(parseWave('{ a: "hello", b: 1234 }')).toEqual({ a: "hello", b: 1234 });
    expect(parseWave("{ x: 10, y: 20, z: 30 }")).toEqual({ x: 10, y: 20, z: 30 });
    expect(parseWave("{}")).toEqual({});
    expect(parseWave("{ flag: true }")).toEqual({ flag: true });
  });

  test("parses variants", () => {
    // Simple variants with function call syntax
    expect(parseWave('restricted(["one", "two", "three"])')).toEqual({
      restricted: ["one", "two", "three"],
    });
    expect(parseWave("success(42)")).toEqual({ success: 42 });
    expect(parseWave('error("not found")')).toEqual({ error: "not found" });

    // Standalone identifiers that are enum-like variants
    expect(parseWave("any")).toBe("any");
  });

  test("parses variants with nested structures", () => {
    // Variant containing a record
    expect(parseWave('user({ name: "Alice", age: 30, active: true })')).toEqual({
      user: { name: "Alice", age: 30, active: true },
    });

    // Variant containing a tuple
    expect(parseWave("coordinates((10.5, 20.3, 5.1))")).toEqual({
      coordinates: [10.5, 20.3, 5.1],
    });

    // Variant containing a list of records
    expect(parseWave('batch([{ id: 1, name: "item1" }, { id: 2, name: "item2" }])')).toEqual({
      batch: [
        { id: 1, name: "item1" },
        { id: 2, name: "item2" },
      ],
    });

    // Variant containing nested variants
    expect(parseWave('response(ok({ data: "success", code: 200 }))')).toEqual({
      response: { ok: { data: "success", code: 200 } },
    });

    // Variant containing options
    expect(parseWave("config({ timeout: some(5000), retries: none })")).toEqual({
      config: { timeout: 5000, retries: null },
    });

    // Variant containing flags
    expect(parseWave('permissions({ user: "admin", flags: {read, write, execute} })')).toEqual({
      permissions: { user: "admin", flags: ["read", "write", "execute"] },
    });

    // Complex nested structure within variant
    expect(
      parseWave(`task({
      id: 123,
      metadata: { 
        created: "2023-01-01",
        tags: ["urgent", "backend"]
      },
      status: ok("completed"),
      assignees: [
        { name: "Alice", role: "developer" },
        { name: "Bob", role: "reviewer" }
      ]
    })`)
    ).toEqual({
      task: {
        id: 123,
        metadata: {
          created: "2023-01-01",
          tags: ["urgent", "backend"],
        },
        status: { ok: "completed" },
        assignees: [
          { name: "Alice", role: "developer" },
          { name: "Bob", role: "reviewer" },
        ],
      },
    });
  });

  test("parses enums", () => {
    expect(parseWave("low")).toBe("low");
    expect(parseWave("medium")).toBe("medium");
    expect(parseWave("high")).toBe("high");
  });

  test("parses flags", () => {
    expect(parseWave("{get, put}")).toEqual(["get", "put"]);
    expect(parseWave("{post}")).toEqual(["post"]);
    expect(parseWave("{read, write, execute}")).toEqual(["read", "write", "execute"]);

    // Note: empty {} is ambiguous - could be empty record or empty flags
    // We'll handle this contextually in a real implementation
  });
});

describe("WAVE Parser - Nested Structures", () => {
  test("parses nested tuples", () => {
    expect(parseWave("((1, 2), (3, 4))")).toEqual([
      [1, 2],
      [3, 4],
    ]);
    expect(parseWave('(some("value"), none)')).toEqual(["value", null]);
  });

  test("parses nested records", () => {
    expect(parseWave('{ user: { name: "Alice", age: 30 }, active: true }')).toEqual({
      user: { name: "Alice", age: 30 },
      active: true,
    });
  });

  test("parses lists of records", () => {
    expect(parseWave('[{ name: "Alice", age: 30 }, { name: "Bob", age: 25 }]')).toEqual([
      { name: "Alice", age: 30 },
      { name: "Bob", age: 25 },
    ]);
  });

  test("parses complex nested structures", () => {
    const input = `{
      users: [
        { name: "Alice", permissions: {read, write} },
        { name: "Bob", permissions: {read} }
      ],
      status: ok("active"),
      metadata: some({ version: 1, created: "2023-01-01" })
    }`;

    expect(parseWave(input)).toEqual({
      users: [
        { name: "Alice", permissions: ["read", "write"] },
        { name: "Bob", permissions: ["read"] },
      ],
      status: { ok: "active" },
      metadata: { version: 1, created: "2023-01-01" },
    });
  });
});

describe("WAVE Parser - Edge Cases", () => {
  test("handles whitespace", () => {
    expect(parseWave("  true  ")).toBe(true);
    expect(parseWave("\n42\n")).toBe(42);
    expect(parseWave("  [  1  ,  2  ,  3  ]  ")).toEqual([1, 2, 3]);
  });

  test("handles empty values", () => {
    expect(parseWave("[]")).toEqual([]);
    expect(parseWave("{}")).toEqual({});
    expect(parseWave("()")).toEqual([]);
    expect(parseWave('""')).toBe("");
  });

  test("throws on invalid input", () => {
    expect(() => parseWave("")).toThrow();
    expect(() => parseWave("123invalid")).toThrow(); // Invalid mixed number/identifier
    expect(() => parseWave("[1, 2,")).toThrow(); // Incomplete list
    expect(() => parseWave("{ incomplete:")).toThrow(); // Incomplete record
    expect(() => parseWave("@invalid")).toThrow(); // Invalid character start
  });
});

describe("WAVE Parser - Special Values", () => {
  test("handles infinity and NaN", () => {
    expect(parseWave("inf")).toBe(Infinity);
    expect(parseWave("-inf")).toBe(-Infinity);
    expect(parseWave("nan")).toBe(NaN);
  });

  test("handles unicode characters", () => {
    expect(parseWave('"Hello 世界"')).toBe("Hello 世界");
    expect(parseWave("'🚀'")).toBe(128640); // Rocket emoji code point
  });
});
